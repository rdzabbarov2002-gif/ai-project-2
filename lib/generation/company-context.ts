import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { GuestCompanyProfileDraft } from "@/lib/guest-session/types";
import {
  COMPANY_PROFILE_SELECT,
  getActiveCompanyProfile,
  type CompanyProfileRecord,
} from "@/lib/company-profiles/active";
import type { Identity } from "./identity";

/**
 * Provider-agnostic shape every tool's prompt gets built from — same base
 * shape whether it came from a real `company_profiles` row or a guest's
 * localStorage-backed draft, extended with the SMM Brand Brain fields
 * (migration 0029) when resolved from an authenticated client profile.
 */
export interface CompanyContext extends GuestCompanyProfileDraft {
  forbiddenWords?: string;
  examplePosts?: string;
  primaryChannels?: string[];
}

export interface CompanyContextResult {
  companyProfileId: string | null;
  context: CompanyContext | null;
}

/**
 * No profile is a valid, expected state — not an error. A user might
 * generate before ever completing onboarding (guest-first means "use a
 * tool" comes before "profile exists" by design, project architecture doc
 * §8), and a guest may not have filled in a draft yet either. The prompt
 * builder (Stage 5, lib/generation/prompt.ts) degrades gracefully to a
 * generic prompt when `context` is null — this function's only job is to
 * fetch what exists, not to require it.
 */
export async function resolveCompanyContext(params: {
  userClient: SupabaseClient<Database>;
  identity: Identity;
  requestedCompanyProfileId?: string;
}): Promise<CompanyContextResult> {
  if (params.identity.type === "guest") {
    return { companyProfileId: null, context: params.identity.companyProfileDraft };
  }

  let data: CompanyProfileRecord | null = null;
  if (params.requestedCompanyProfileId) {
    // RLS (migration 0004) scopes every row to auth.uid() = user_id
    // regardless of which id is requested — passing another user's id
    // simply yields null.
    const { data: explicit } = await params.userClient
      .from("company_profiles")
      .select(COMPANY_PROFILE_SELECT)
      .eq("user_id", params.identity.userId)
      .eq("id", params.requestedCompanyProfileId)
      .limit(1)
      .maybeSingle();
    data = explicit
      ? {
          ...explicit,
          primary_channels: Array.isArray(explicit.primary_channels)
            ? explicit.primary_channels
            : [],
        }
      : null;
  } else {
    data = await getActiveCompanyProfile(params.userClient, params.identity.userId);
  }

  if (!data) return { companyProfileId: null, context: null };

  return {
    companyProfileId: data.id,
    context: {
      name: data.name ?? undefined,
      niche: data.niche ?? undefined,
      toneOfVoice: data.tone_of_voice ?? undefined,
      targetAudience: data.target_audience ?? undefined,
      usp: data.usp ?? undefined,
      websiteUrl: data.website_url ?? undefined,
      forbiddenWords: data.forbidden_words ?? undefined,
      examplePosts: data.example_posts ?? undefined,
      primaryChannels:
        data.primary_channels.length > 0 ? data.primary_channels : undefined,
    },
  };
}
