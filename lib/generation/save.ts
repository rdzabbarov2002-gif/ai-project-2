import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, TablesInsert } from "@/lib/supabase/database.types";
import type { Identity } from "./identity";
import type { UsagePeriod } from "./period";
import type { AIGenerateResult } from "@/lib/ai-provider";
import type { ResolvedTool, ResolvedTemplate } from "./catalog";
import { GenerationError } from "./errors";
import { logger } from "@/lib/logger";

export interface SaveGenerationParams {
  /** Service-role client (see lib/supabase/admin.ts). */
  adminClient: SupabaseClient<Database>;
  identity: Identity;
  tool: ResolvedTool;
  template: ResolvedTemplate | null;
  companyProfileId: string | null;
  inputParams: Record<string, unknown>;
  result: AIGenerateResult;
  /** How long the AI call took — with the token counts, what pricing is set from. */
  durationMs: number;
}

export interface SaveGenerationOutcome {
  id: string | null;
  saved: boolean;
}

export interface ClaimSlotResult {
  allowed: boolean;
  remaining: number | "unlimited";
}

/**
 * Atomically reserves one monthly generation slot in `usage_counters`
 * BEFORE calling the AI provider (migration 0028). Returns `{ allowed: false }`
 * when the period's `generations_count` has already reached `limit`.
 */
export async function claimGenerationSlot(
  adminClient: SupabaseClient<Database>,
  userId: string,
  period: UsagePeriod,
  limit: number | null,
): Promise<ClaimSlotResult> {
  const { data: newCount, error } = await adminClient.rpc("claim_generation_slot", {
    p_user_id: userId,
    p_period_start: period.start,
    p_period_end: period.end,
    ...(limit !== null ? { p_limit: limit } : {}),
  });

  if (error) {
    logger.error("usage_counters: claim_generation_slot failed", { error });
    throw new GenerationError(
      "internal_error",
      500,
      "Could not verify generation quota.",
    );
  }

  if (newCount === null || newCount === undefined) {
    return { allowed: false, remaining: 0 };
  }

  return {
    allowed: true,
    remaining: limit === null ? "unlimited" : Math.max(limit - Number(newCount), 0),
  };
}

/**
 * Releases a previously claimed generation slot (floored at 0 in Postgres)
 * when the AI provider call fails before producing a result. Never throws
 * so the original provider error propagates unchanged.
 */
export async function releaseGenerationSlot(
  adminClient: SupabaseClient<Database>,
  userId: string,
  period: UsagePeriod,
): Promise<void> {
  const { error } = await adminClient.rpc("release_generation_slot", {
    p_user_id: userId,
    p_period_start: period.start,
  });

  if (error) {
    logger.error("usage_counters: release_generation_slot failed", { error });
  }
}

/**
 * Admin client for every row, a signed-in user's included: only the
 * server saves generations — clients hold no INSERT privilege on the
 * table (migration 0026), since one through the public API would skip
 * the limits. The owner comes from the identity the pipeline resolved
 * from the session, never from the request body.
 *
 * Never throws: a failed save doesn't mean the AI call failed too — the
 * text the person is looking at already exists. Swallowing the DB error
 * here and reporting `saved: false` instead means the route can still
 * hand back the generated output (so they can copy it) rather than
 * discarding a paid-for AI response because of an unrelated storage
 * hiccup.
 */
export async function saveGeneration(
  params: SaveGenerationParams,
): Promise<SaveGenerationOutcome> {
  const row = {
    user_id: params.identity.type === "user" ? params.identity.userId : null,
    guest_session_id:
      params.identity.type === "guest" ? params.identity.guestSessionId : null,
    company_profile_id: params.companyProfileId,
    tool_id: params.tool.id,
    template_id: params.template?.id ?? null,
    ai_provider: params.result.provider,
    ai_model: params.result.model,
    input_params: params.inputParams as TablesInsert<"generations">["input_params"],
    output: params.result.text,
    input_tokens: params.result.usage.inputTokens,
    output_tokens: params.result.usage.outputTokens,
    duration_ms: params.durationMs,
  };

  const { data, error } = await params.adminClient
    .from("generations")
    .insert(row)
    .select("id")
    .single();

  if (error || !data) {
    logger.error("generations: save failed", { error: error ?? "no row returned" });
    return { id: null, saved: false };
  }

  return { id: data.id, saved: true };
}

/**
 * Unconditional atomic increment helper (migration 0011). Note: the
 * generation pipeline now claims slots up front via `claimGenerationSlot`
 * instead of incrementing after save.
 */
export async function incrementUsage(
  adminClient: SupabaseClient<Database>,
  identity: Identity,
  period: UsagePeriod,
): Promise<void> {
  if (identity.type !== "user") return;

  const { error } = await adminClient.rpc("increment_usage_counter", {
    p_user_id: identity.userId,
    p_period_start: period.start,
    p_period_end: period.end,
  });

  if (error) {
    logger.error("usage_counters: increment failed", { error });
  }
}
