"use server";

import { z } from "zod";
import { getMessages } from "@/lib/i18n/server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolvePlanLimits } from "@/lib/generation/plan";
import {
  clearActiveClientCookie,
  isValidUuid,
  readActiveClientCookie,
  setActiveClientCookie,
} from "@/lib/company-profiles/active";
import {
  MAX_PRIMARY_CHANNELS,
  normalizePrimaryChannels,
  PRIMARY_CHANNEL_SLUGS,
} from "@/lib/company-profiles/channels";
import { isOverRateLimit } from "@/lib/limits/rateLimit";
import {
  fetchWebsiteSummary,
  WebsiteFetchError,
} from "@/lib/profile-autofill/fetchWebsite";
import {
  extractProfile,
  type SuggestedProfile,
} from "@/lib/profile-autofill/extractProfile";
import { logger } from "@/lib/logger";

/**
 * Authoritative server-side validation for `company_profiles` writes,
 * matching migration 0026 & 0029 database constraints.
 */
const CompanyProfileSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Company name is required.").max(200),
  niche: z.string().trim().max(200).optional(),
  toneOfVoice: z.string().trim().max(200).optional(),
  targetAudience: z.string().trim().max(500).optional(),
  usp: z.string().trim().max(500).optional(),
  websiteUrl: z.string().trim().max(300).optional(),
  forbiddenWords: z.string().trim().max(1000).optional(),
  examplePosts: z.string().trim().max(3000).optional(),
  primaryChannels: z.array(z.enum(PRIMARY_CHANNEL_SLUGS)).max(MAX_PRIMARY_CHANNELS),
});

export interface CompanyProfileFormState {
  error: string | null;
  success: boolean;
  profileId?: string;
}

export interface SwitchOrDeleteProfileResult {
  error: string | null;
  activeId?: string | null;
}

function emptyToUndefined(value: FormDataEntryValue | null): string | undefined {
  const str = typeof value === "string" ? value.trim() : "";
  return str === "" ? undefined : str;
}

function parseProfileFormData(formData: FormData) {
  return CompanyProfileSchema.safeParse({
    id: emptyToUndefined(formData.get("id")),
    name: emptyToUndefined(formData.get("name")) ?? "",
    niche: emptyToUndefined(formData.get("niche")),
    toneOfVoice: emptyToUndefined(formData.get("toneOfVoice")),
    targetAudience: emptyToUndefined(formData.get("targetAudience")),
    usp: emptyToUndefined(formData.get("usp")),
    websiteUrl: emptyToUndefined(formData.get("websiteUrl")),
    forbiddenWords: emptyToUndefined(formData.get("forbiddenWords")),
    examplePosts: emptyToUndefined(formData.get("examplePosts")),
    primaryChannels: normalizePrimaryChannels(formData.getAll("primaryChannels")),
  });
}

function toDbRow(
  userId: string,
  fields: Omit<z.infer<typeof CompanyProfileSchema>, "id">,
) {
  return {
    user_id: userId,
    name: fields.name,
    niche: fields.niche ?? null,
    tone_of_voice: fields.toneOfVoice ?? null,
    target_audience: fields.targetAudience ?? null,
    usp: fields.usp ?? null,
    website_url: fields.websiteUrl ?? null,
    forbidden_words: fields.forbiddenWords ?? null,
    example_posts: fields.examplePosts ?? null,
    primary_channels: fields.primaryChannels,
  };
}

function revalidateClientViews() {
  revalidatePath("/", "layout");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
}

/**
 * Switches the signed-in user's active client (`active_client_id` cookie)
 * after verifying that `profileId` belongs to `user.id`.
 */
export async function setActiveCompanyProfile(
  profileId: string,
): Promise<SwitchOrDeleteProfileResult> {
  const user = await requireUser();
  const t = await getMessages();

  if (!isValidUuid(profileId)) {
    return { error: t.profile.notFound };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("company_profiles")
    .select("id")
    .eq("id", profileId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data) {
    return { error: t.profile.notFound };
  }

  await setActiveClientCookie(data.id);
  revalidateClientViews();
  return { error: null, activeId: data.id };
}

/**
 * Creates a new client profile while enforcing `plan_limits.max_company_profiles`
 * (`null` = unlimited). Sets the newly created profile as the active client.
 */
export async function createCompanyProfile(
  _prevState: CompanyProfileFormState,
  formData: FormData,
): Promise<CompanyProfileFormState> {
  const user = await requireUser();
  const t = await getMessages();

  const parsed = parseProfileFormData(formData);
  if (!parsed.success) {
    const nameMissing = parsed.error.issues.some((issue) => issue.path[0] === "name");
    return {
      error: nameMissing ? t.profile.nameRequired : t.common.invalidInput,
      success: false,
    };
  }

  const supabase = await createClient();
  const [planLimits, { count: existingCount }] = await Promise.all([
    resolvePlanLimits(supabase, { type: "user", userId: user.id }),
    supabase
      .from("company_profiles")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  if (
    planLimits.maxCompanyProfiles !== null &&
    (existingCount ?? 0) >= planLimits.maxCompanyProfiles
  ) {
    return {
      error: t.profile.limitReached(planLimits.maxCompanyProfiles),
      success: false,
    };
  }

  const { id: _ignored, ...fields } = parsed.data;
  const { data: created, error } = await supabase
    .from("company_profiles")
    .insert(toDbRow(user.id, fields))
    .select("id")
    .single();

  if (error || !created) {
    logger.error("profile: create failed", { error });
    return { error: t.profile.saveFailed, success: false };
  }

  await setActiveClientCookie(created.id);
  revalidateClientViews();
  return { error: null, success: true, profileId: created.id };
}

/** Updates an existing client profile owned by the signed-in user. */
export async function updateCompanyProfile(
  _prevState: CompanyProfileFormState,
  formData: FormData,
): Promise<CompanyProfileFormState> {
  const user = await requireUser();
  const t = await getMessages();

  const parsed = parseProfileFormData(formData);
  if (!parsed.success) {
    const nameMissing = parsed.error.issues.some((issue) => issue.path[0] === "name");
    return {
      error: nameMissing ? t.profile.nameRequired : t.common.invalidInput,
      success: false,
    };
  }
  if (!parsed.data.id) {
    return { error: t.profile.notFound, success: false };
  }

  const supabase = await createClient();
  const { id, ...fields } = parsed.data;
  const { data: updated, error } = await supabase
    .from("company_profiles")
    .update(toDbRow(user.id, fields))
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    logger.error("profile: update failed", { error });
    return { error: t.profile.saveFailed, success: false };
  }
  if (!updated) {
    return { error: t.profile.notFound, success: false };
  }

  await setActiveClientCookie(updated.id);
  revalidateClientViews();
  return { error: null, success: true, profileId: updated.id };
}

/**
 * Create-or-update dispatcher used by both `/profile` and `OnboardingWizard`:
 * updates when `id` is present, otherwise creates (enforcing `max_company_profiles`).
 */
export async function saveCompanyProfile(
  prevState: CompanyProfileFormState,
  formData: FormData,
): Promise<CompanyProfileFormState> {
  const id = emptyToUndefined(formData.get("id"));
  return id
    ? updateCompanyProfile(prevState, formData)
    : createCompanyProfile(prevState, formData);
}

/**
 * Deletes a client profile owned by the signed-in user. If it was the
 * active client, reassigns the cookie to the most recently updated remaining
 * profile — or clears it when none remain.
 */
export async function deleteCompanyProfile(
  profileId: string,
): Promise<SwitchOrDeleteProfileResult> {
  const user = await requireUser();
  const t = await getMessages();

  if (!isValidUuid(profileId)) {
    return { error: t.profile.notFound };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("company_profiles")
    .delete()
    .eq("id", profileId)
    .eq("user_id", user.id);

  if (error) {
    logger.error("profile: delete failed", { error });
    return { error: t.profile.deleteFailed };
  }

  const currentCookie = await readActiveClientCookie();
  let nextActiveId: string | null = currentCookie;
  if (!currentCookie || currentCookie === profileId) {
    const { data: nextProfile } = await supabase
      .from("company_profiles")
      .select("id")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (nextProfile) {
      await setActiveClientCookie(nextProfile.id);
      nextActiveId = nextProfile.id;
    } else {
      await clearActiveClientCookie();
      nextActiveId = null;
    }
  }

  revalidateClientViews();
  return { error: null, activeId: nextActiveId };
}

/** Per person: plenty to try a few addresses, not a way to run up AI costs. */
const AUTOFILL_LIMIT = { max: 10, windowSeconds: 60 * 60 };

export interface AutofillResult {
  error: string | null;
  profile: SuggestedProfile | null;
  /** "metadata" = the AI step failed and only the page's own title and
   *  description could be used — the form says so. */
  source?: "ai" | "metadata";
}

export async function autofillCompanyProfile(url: string): Promise<AutofillResult> {
  const user = await requireUser();
  const t = await getMessages();

  if (typeof url !== "string" || url.trim().length === 0 || url.length > 300) {
    return { error: t.profile.enterWebsite, profile: null };
  }

  if (
    await isOverRateLimit(createAdminClient(), `autofill:user:${user.id}`, AUTOFILL_LIMIT)
  ) {
    return { error: t.profile.autofillTooMany, profile: null };
  }

  try {
    const site = await fetchWebsiteSummary(url);
    const { profile, source } = await extractProfile(site);
    return { error: null, profile, source };
  } catch (error) {
    if (error instanceof WebsiteFetchError) {
      return {
        error: t.profile.websiteErrors[error.message] ?? error.message,
        profile: null,
      };
    }
    logger.error("profile: autofill failed", { error });
    return { error: t.profile.readFailed, profile: null };
  }
}
