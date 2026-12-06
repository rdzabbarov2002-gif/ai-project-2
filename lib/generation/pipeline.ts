import "server-only";
import { createClient as createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProvider, AIProviderError, type AIProviderName } from "@/lib/ai-provider";
import { AI_MODEL_BY_PROVIDER, appSettings } from "@/config/settings";
import { resolveGuestIdentity, signedInUserId, type Identity } from "./identity";
import { resolveTool, resolveTemplate, resolveDefaultTemplate } from "./catalog";
import { resolvePlanLimits } from "./plan";
import {
  checkPlanEntitlements,
  checkUsage,
  type UsageCheckResult,
} from "@/lib/limits/checkUsage";
import { ipSubject, isOverRateLimit } from "@/lib/limits/rateLimit";
import { resolveCompanyContext } from "./company-context";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import { claimGenerationSlot, releaseGenerationSlot, saveGeneration } from "./save";
import { currentMonthPeriod } from "./period";
import { GenerationError } from "./errors";
import { track } from "@/lib/analytics";
import { parseToolConfigSchema } from "@/lib/tool-config/validate";
import { validateInputParams, type GenerateRequestBody } from "./validate";

export interface GenerateResult {
  id: string | null;
  saved: boolean;
  toolSlug: string;
  templateSlug: string | null;
  output: string;
  provider: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number };
  remaining: number | "unlimited";
  /** Echoed back so a first-time guest (no token existed client-side yet
   *  is impossible today — Stage 2 always creates one before this route
   *  can be called — but this keeps the response self-describing if that
   *  ever changes). */
  guestSessionToken?: string;
}

/**
 * The Core Generate Pipeline. One linear sequence, one reason to fail at
 * each step, one place (the route handler) that turns a failure into an
 * HTTP response. Every step after this stage's Stage 8-10 tools get built
 * runs unchanged — a new tool is a new `tools`/`templates` row, not a
 * branch in this function. Steps are numbered in comments to match the
 * Stage 5 requirements list one-to-one, so it's checkable at a glance.
 */
export async function runGeneration(
  body: GenerateRequestBody,
  /** The caller's IP address (lib/visitor.ts clientIp) — limits guests. */
  ip: string,
): Promise<GenerateResult> {
  const userClient = await createUserClient();

  // 1. Identify the caller — signed-in user, or guest session (only when
  // GUEST_GENERATION_ENABLED=true). Checked before creating the admin
  // client or touching the database/AI provider.
  const userId = await signedInUserId(userClient);
  if (!userId && process.env.GUEST_GENERATION_ENABLED !== "true") {
    throw new GenerationError(
      "auth_required",
      401,
      "Sign in or create a free account to generate content.",
    );
  }

  const adminClient = createAdminClient();
  let identity: Identity;
  if (userId) {
    identity = { type: "user", userId };
  } else if (body.guestSessionToken) {
    // 1a. A guest is whoever sends a new session token, so guests are
    // also limited per IP address — checked before the session is looked
    // up or created, so requests past the limit don't create sessions
    // either. Past it, the guest is asked to sign up, as when their own
    // free generations run out.
    if (
      await isOverRateLimit(adminClient, ipSubject("generate", ip), {
        max: appSettings.guestGenerationsPerIpPerDay,
        windowSeconds: 24 * 60 * 60,
      })
    ) {
      throw new GenerationError(
        GUEST_LIMIT_REJECTION.code,
        GUEST_LIMIT_REJECTION.status,
        GUEST_LIMIT_REJECTION.message,
      );
    }
    identity = await resolveGuestIdentity(adminClient, body.guestSessionToken);
  } else {
    throw new GenerationError(
      "unauthorized",
      401,
      "Sign in or include a guest session token.",
    );
  }

  // 1b. Burst protection (Stage 15, architecture doc §17) — before any
  // lookup or AI call is spent on a caller who's going too fast.
  if (
    await isOverRateLimit(
      adminClient,
      `generate:${identity.type}:${distinctId(identity)}`,
      {
        max: appSettings.maxGenerationsPerMinute,
        windowSeconds: 60,
      },
    )
  ) {
    throw new GenerationError(
      "rate_limited",
      429,
      "You're generating very quickly — please wait a moment and try again.",
    );
  }

  // 2. Tool must exist and be active. Inactive and nonexistent look
  // identical here by design (see catalog.ts) — nothing to branch on.
  const tool = await resolveTool(userClient, body.toolSlug);
  if (!tool) {
    throw new GenerationError("tool_unavailable", 404, "This tool is not available.");
  }

  // 3. Template is mandatory: if omitted, fall back to the tool's default
  // template; if none is configured, fail closed instead of sending raw
  // unformatted JSON to the AI provider.
  const template = body.templateSlug
    ? await resolveTemplate(userClient, body.templateSlug, tool.id)
    : await resolveDefaultTemplate(userClient, tool.id);
  if (body.templateSlug && !template) {
    throw new GenerationError(
      "template_unavailable",
      404,
      "This template is not available.",
    );
  }
  if (!template) {
    throw new GenerationError(
      "template_required",
      400,
      "No template is configured for this tool.",
    );
  }

  // 3a. Server-side schema validation of inputParams (unknown keys stripped).
  const schema = parseToolConfigSchema(template.configSchema ?? tool.configSchema);
  const inputParams = validateInputParams(
    body.inputParams,
    schema,
    template.requiredFields,
  );

  // 4. Resolve the caller's plan limits (free plan for every guest).
  const planLimits = await resolvePlanLimits(userClient, identity);

  // 5. Entitlements, provider availability, and atomic quota reservation.
  const entitlementDenial = checkPlanEntitlements({
    toolSlug: tool.slug,
    templateIsPremium: template.isPremium,
    planLimits,
  });
  if (entitlementDenial) {
    const rejection = USAGE_REJECTIONS[entitlementDenial];
    await track("generation_blocked", distinctId(identity), {
      reason: rejection.code,
      tool: tool.slug,
    });
    throw new GenerationError(rejection.code, rejection.status, rejection.message);
  }

  // Verify an AI provider is available for the plan before reserving a slot.
  const { providerName, model } = selectProviderAndModel(planLimits);

  const period = currentMonthPeriod();
  let remaining: number | "unlimited";
  let slotClaimed = false;

  if (identity.type === "user") {
    const claimed = await claimGenerationSlot(
      adminClient,
      identity.userId,
      period,
      planLimits.maxGenerationsPerMonth,
    );
    if (!claimed.allowed) {
      const rejection = USAGE_REJECTIONS.monthly_limit_reached;
      await track("generation_blocked", distinctId(identity), {
        reason: rejection.code,
        tool: tool.slug,
      });
      throw new GenerationError(rejection.code, rejection.status, rejection.message);
    }
    remaining = claimed.remaining;
    slotClaimed = true;
  } else {
    const usage = await checkUsage({
      guestSessionId: identity.guestSessionId,
      toolSlug: tool.slug,
      templateIsPremium: template.isPremium,
      planLimits,
      period,
      admin: adminClient,
    });
    if (!usage.allowed) {
      const reason = usage.reason ?? "monthly_limit_reached";
      const rejection =
        reason === "monthly_limit_reached"
          ? GUEST_LIMIT_REJECTION
          : USAGE_REJECTIONS[reason];
      await track("generation_blocked", distinctId(identity), {
        reason: rejection.code,
        tool: tool.slug,
      });
      throw new GenerationError(rejection.code, rejection.status, rejection.message);
    }
    remaining = usage.remaining;
  }

  // 6–8. Resolve company context, build prompt, and call the AI Provider
  // Gateway. If anything fails before we receive a generation result, the
  // reserved user quota slot is released back to `usage_counters`.
  let companyProfileId: string | null = null;
  let aiResult;
  const startedAt = Date.now();
  try {
    const resolvedContext = await resolveCompanyContext({
      userClient,
      identity,
      requestedCompanyProfileId: body.companyProfileId,
    });
    companyProfileId = resolvedContext.companyProfileId;

    const systemPrompt = buildSystemPrompt(tool);
    const userPrompt = buildUserPrompt({
      tool,
      template,
      context: resolvedContext.context,
      inputParams,
    });

    aiResult = await getProvider(providerName).generate({
      systemPrompt,
      userPrompt,
      model,
      maxTokens: appSettings.maxOutputTokens,
    });
  } catch (error) {
    if (slotClaimed && identity.type === "user") {
      await releaseGenerationSlot(adminClient, identity.userId, period);
    }
    // 9. AIProviderError carries a `kind`/`retryable` the route maps to a
    // safe HTTP response (see route.ts) — nothing provider-specific
    // leaks past this catch. Anything that *isn't* an AIProviderError
    // (a bug in the gateway itself) is wrapped so the route only ever
    // has one error shape to branch on from this step onward.
    if (error instanceof AIProviderError) throw error;
    throw new GenerationError(
      "generation_failed",
      500,
      "Something went wrong generating your content.",
    );
  }

  // 10. Persist. Never throws — a storage hiccup doesn't discard an
  // already-generated (already-paid-for) result; see save.ts. Note: user
  // usage was already atomically claimed in step 5 above (no second
  // increment here).
  const outcome = await saveGeneration({
    adminClient,
    identity,
    tool,
    template,
    companyProfileId,
    inputParams,
    result: aiResult,
    durationMs: Date.now() - startedAt,
  });

  await track("generation_completed", distinctId(identity), {
    tool: tool.slug,
    template: template.slug,
    guest: identity.type === "guest",
  });

  // 11. Unified response shape regardless of guest vs. authenticated.
  return {
    id: outcome.id,
    saved: outcome.saved,
    toolSlug: tool.slug,
    templateSlug: template.slug,
    output: aiResult.text,
    provider: aiResult.provider,
    model: aiResult.model,
    usage: aiResult.usage,
    remaining,
    guestSessionToken: identity.type === "guest" ? body.guestSessionToken : undefined,
  };
}

/** Who an analytics event belongs to: the user, or the guest session. */
function distinctId(identity: Identity): string {
  return identity.type === "user" ? identity.userId : identity.guestSessionId;
}

/** checkUsage's rejection reasons → the error the route returns. */
const USAGE_REJECTIONS: Record<
  NonNullable<UsageCheckResult["reason"]>,
  { code: string; status: number; message: string }
> = {
  tool_not_in_plan: {
    code: "tool_not_in_plan",
    status: 403,
    message: "This tool isn't included in your current plan.",
  },
  template_not_in_plan: {
    code: "template_not_in_plan",
    status: 403,
    message: "This template is part of the Pro plan.",
  },
  monthly_limit_reached: {
    code: "usage_limit_reached",
    status: 429,
    message: "You've reached your generation limit for this period.",
  },
};

const GUEST_LIMIT_REJECTION = {
  code: "guest_limit_reached",
  status: 429,
  message:
    "You've used all your free guest generations. Create a free account to keep going.",
};

/**
 * Two providers are actually implemented: OpenAI (GPT, the default) and
 * Claude; the other three are typed stubs. The choice still goes through
 * the plan's `allowedAiModels` rather than being hardcoded, so turning on
 * another provider is extending this list and the map below — not
 * touching the pipeline that calls it.
 *
 * `DEFAULT_AI_PROVIDER` (config/settings.ts) decides which implemented
 * provider is tried first when a plan allows several, and
 * `DEFAULT_AI_MODEL` replaces that provider's model.
 */
const IMPLEMENTED_PROVIDERS: AIProviderName[] = ["openai", "claude"];

const MODEL_BY_PROVIDER: Partial<Record<AIProviderName, string>> = {
  ...AI_MODEL_BY_PROVIDER,
  [appSettings.defaultAIProvider]: appSettings.defaultAIModel,
};

export function selectProviderAndModel(planLimits: {
  allowedAiModels: "all" | AIProviderName[];
}): { providerName: AIProviderName; model: string } {
  const allowed =
    planLimits.allowedAiModels === "all"
      ? IMPLEMENTED_PROVIDERS
      : planLimits.allowedAiModels;

  const preferred = appSettings.defaultAIProvider as AIProviderName;
  const candidates = IMPLEMENTED_PROVIDERS.includes(preferred)
    ? [preferred, ...IMPLEMENTED_PROVIDERS.filter((p) => p !== preferred)]
    : IMPLEMENTED_PROVIDERS;
  const providerName = candidates.find((p) => allowed.includes(p));
  const model = providerName ? MODEL_BY_PROVIDER[providerName] : undefined;

  if (!providerName || !model) {
    throw new GenerationError(
      "no_provider_available",
      500,
      "No AI provider is currently available for your plan.",
    );
  }

  return { providerName, model };
}
