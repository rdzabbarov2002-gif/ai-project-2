import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const ACTIVE_CLIENT_COOKIE = "active_client_id";
const ACTIVE_CLIENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const COMPANY_PROFILE_SELECT =
  "id, name, niche, tone_of_voice, target_audience, usp, website_url, forbidden_words, example_posts, primary_channels, updated_at" as const;

export interface CompanyProfileRecord {
  id: string;
  name: string;
  niche: string | null;
  tone_of_voice: string | null;
  target_audience: string | null;
  usp: string | null;
  website_url: string | null;
  forbidden_words: string | null;
  example_posts: string | null;
  primary_channels: string[];
  updated_at?: string;
}

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

/**
 * Reads `active_client_id` from request cookies. Returns `null` when unset,
 * malformed, or called outside a Next.js request context (e.g. direct
 * pipeline unit tests).
 */
export async function readActiveClientCookie(): Promise<string | null> {
  try {
    const store = await cookies();
    const raw = store.get(ACTIVE_CLIENT_COOKIE)?.value ?? null;
    return isValidUuid(raw) ? raw : null;
  } catch {
    return null;
  }
}

export async function setActiveClientCookie(profileId: string): Promise<void> {
  const store = await cookies();
  store.set(ACTIVE_CLIENT_COOKIE, profileId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: ACTIVE_CLIENT_COOKIE_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearActiveClientCookie(): Promise<void> {
  const store = await cookies();
  store.delete(ACTIVE_CLIENT_COOKIE);
}

/**
 * Picks the active profile from an already-fetched `updated_at desc` list:
 * returns the cookie-selected row if present, else the most recently updated
 * row (index 0), or `null` when the user has no profiles.
 */
export function resolveActiveProfileFromList<T extends { id: string }>(
  profiles: T[],
  activeCookieId: string | null,
): T | null {
  if (profiles.length === 0) return null;
  if (activeCookieId) {
    const matched = profiles.find((profile) => profile.id === activeCookieId);
    if (matched) return matched;
  }
  return profiles[0] ?? null;
}

/** Lists all profiles owned by `userId`, newest-updated first. */
export async function listUserCompanyProfiles(
  userClient: SupabaseClient<Database>,
  userId: string,
): Promise<CompanyProfileRecord[]> {
  const { data } = await userClient
    .from("company_profiles")
    .select(COMPANY_PROFILE_SELECT)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  return (data ?? []).map(normalizeProfileRecord);
}

/**
 * Resolves the active `company_profiles` row for `userId`:
 *  1. If `active_client_id` cookie (or explicit `cookieProfileId`) matches a
 *     row owned by `userId`, returns it.
 *  2. Otherwise falls back to the user's most recently updated profile, or
 *     `null` when none exist.
 */
export async function getActiveCompanyProfile(
  userClient: SupabaseClient<Database>,
  userId: string,
  cookieProfileId?: string | null,
  throwOnReadError = false,
): Promise<CompanyProfileRecord | null> {
  const activeId =
    cookieProfileId !== undefined
      ? isValidUuid(cookieProfileId)
        ? cookieProfileId
        : null
      : await readActiveClientCookie();

  if (activeId) {
    const { data: matched, error } = await userClient
      .from("company_profiles")
      .select(COMPANY_PROFILE_SELECT)
      .eq("user_id", userId)
      .eq("id", activeId)
      .limit(1)
      .maybeSingle();

    if (throwOnReadError && error) throw error;
    if (matched) return normalizeProfileRecord(matched);
  }

  const { data: fallback, error } = await userClient
    .from("company_profiles")
    .select(COMPANY_PROFILE_SELECT)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (throwOnReadError && error) throw error;
  return fallback ? normalizeProfileRecord(fallback) : null;
}

function normalizeProfileRecord(
  row: Partial<CompanyProfileRecord> & { id: string; name: string },
): CompanyProfileRecord {
  return {
    id: row.id,
    name: row.name,
    niche: row.niche ?? null,
    tone_of_voice: row.tone_of_voice ?? null,
    target_audience: row.target_audience ?? null,
    usp: row.usp ?? null,
    website_url: row.website_url ?? null,
    forbidden_words: row.forbidden_words ?? null,
    example_posts: row.example_posts ?? null,
    primary_channels: Array.isArray(row.primary_channels) ? row.primary_channels : [],
    updated_at: row.updated_at,
  };
}
