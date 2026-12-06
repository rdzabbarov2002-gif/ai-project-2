/**
 * Canonical social/marketing channel slugs selectable in a client's Brand
 * Brain (`company_profiles.primary_channels`, migration 0029). Shared by
 * client forms, server validation, and AI prompt formatting.
 */
export const PRIMARY_CHANNEL_SLUGS = [
  "instagram",
  "reels_tiktok",
  "telegram",
  "whatsapp",
  "facebook",
  "linkedin",
  "youtube",
  "x",
] as const;

export type PrimaryChannelSlug = (typeof PRIMARY_CHANNEL_SLUGS)[number];

export const MAX_PRIMARY_CHANNELS = 10;

const ALLOWED_SET = new Set<string>(PRIMARY_CHANNEL_SLUGS);

/** Deduplicates and keeps only recognized channel slugs (bounded to max 10). */
export function normalizePrimaryChannels(values: unknown[]): PrimaryChannelSlug[] {
  const seen = new Set<PrimaryChannelSlug>();
  for (const raw of values) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (ALLOWED_SET.has(trimmed)) {
      seen.add(trimmed as PrimaryChannelSlug);
      if (seen.size >= MAX_PRIMARY_CHANNELS) break;
    }
  }
  return [...seen];
}
