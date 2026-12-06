import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { firstEmbed, type Embed } from "@/lib/supabase/embed";
import { ipSubject, isOverRateLimit } from "@/lib/limits/rateLimit";
import { logger } from "@/lib/logger";

export const SHARE_LINK_TTL_DAYS = 30;
export const SHARE_LINK_TTL_MS = SHARE_LINK_TTL_DAYS * 24 * 60 * 60 * 1000;

export const PUBLIC_REVIEW_RATE_LIMIT = {
  max: 30,
  windowSeconds: 15 * 60,
} as const;

const SHARE_TOKEN_REGEX = /^[A-Za-z0-9_-]{32,128}$/;

export type PublicCampaignStatus = "draft" | "in_review" | "approved";
export type PublicCampaignItemStatus = "draft" | "approved" | "changes_requested";

export interface PublicCampaignItem {
  id: string;
  day_number: number;
  channel: string;
  format: string;
  title: string;
  body: string;
  cta: string | null;
  visual_idea: string | null;
  status: PublicCampaignItemStatus;
  client_comment: string | null;
}

export interface PublicCampaignView {
  id: string;
  title: string;
  status: PublicCampaignStatus;
  days_count: number;
  client_name: string | null;
  items: PublicCampaignItem[];
}

export class PublicApprovalError extends Error {
  readonly code: string;
  readonly httpStatus: number;

  constructor(code: string, httpStatus: number, message: string) {
    super(message);
    this.name = "PublicApprovalError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export const PublicReviewRequestSchema = z
  .object({
    itemId: z.string().uuid(),
    action: z.enum(["approve", "request_changes"]),
    comment: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.action === "request_changes" &&
      (!data.comment || data.comment.length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["comment"],
        message: "Please add a short comment describing the requested changes.",
      });
    }
  });

export type PublicReviewRequest = z.infer<typeof PublicReviewRequestSchema>;

/** Generates a 48-character cryptographic hex share token (192 bits of entropy). */
export function generateShareToken(): string {
  return randomBytes(24).toString("hex");
}

export function isValidShareToken(token: unknown): token is string {
  return typeof token === "string" && SHARE_TOKEN_REGEX.test(token);
}

/**
 * Recomputes parent campaign status from its item statuses:
 * `approved` when every item is `approved` (and at least one item exists),
 * otherwise `in_review`.
 */
export function computeCampaignStatusFromItems(
  statuses: readonly string[],
): "approved" | "in_review" {
  if (statuses.length > 0 && statuses.every((status) => status === "approved")) {
    return "approved";
  }
  return "in_review";
}

export async function recomputeCampaignApprovalStatus(
  admin: SupabaseClient<Database>,
  campaignId: string,
  updatedItem?: { id: string; status: PublicCampaignItemStatus },
): Promise<"approved" | "in_review"> {
  const { data: rows, error } = await admin
    .from("campaign_items")
    .select("id, status")
    .eq("campaign_id", campaignId);

  if (error) {
    logger.error("approval: recomputeCampaignApprovalStatus select failed", { error });
  }

  const statuses = (rows ?? []).map((row) =>
    updatedItem && row.id === updatedItem.id ? updatedItem.status : row.status,
  );
  const nextStatus = computeCampaignStatusFromItems(statuses);

  const { error: updateError } = await admin
    .from("campaigns")
    .update({ status: nextStatus })
    .eq("id", campaignId);

  if (updateError) {
    logger.error("approval: recomputeCampaignApprovalStatus update failed", {
      error: updateError,
    });
  }

  return nextStatus;
}

/**
 * Resolves a public campaign view for `/approve/[token]`.
 *
 * Strictly validates token format, `share_enabled = true`, and
 * `share_expires_at > now()`, returning ONLY safe client-facing fields —
 * never `user_id`, `editor_notes`, `forbidden_words`, `example_posts`, or
 * token usage counters.
 */
export async function getPublicCampaignByToken(
  admin: SupabaseClient<Database>,
  token: string,
  now: Date = new Date(),
): Promise<PublicCampaignView | null> {
  if (!isValidShareToken(token)) return null;

  const { data: campaign, error } = await admin
    .from("campaigns")
    .select(
      "id, title, status, days_count, share_enabled, share_expires_at, company_profiles(name)",
    )
    .eq("share_token", token)
    .eq("share_enabled", true)
    .gt("share_expires_at", now.toISOString())
    .limit(1)
    .maybeSingle();

  if (error || !campaign) return null;
  if (!isShareLinkActive(campaign, now)) return null;

  const profileEmbed = firstEmbed(
    campaign.company_profiles as unknown as Embed<{
      name?: string | null;
      company_name?: string | null;
    }>,
  );
  const clientName =
    profileEmbed?.name?.trim() || profileEmbed?.company_name?.trim() || null;

  const { data: rawItems, error: itemsError } = await admin
    .from("campaign_items")
    .select(
      "id, day_number, channel, format, title, body, cta, visual_idea, status, client_comment, sort_order",
    )
    .eq("campaign_id", campaign.id)
    .order("day_number", { ascending: true })
    .order("sort_order", { ascending: true });

  if (itemsError) {
    logger.error("approval: getPublicCampaignByToken items read failed", {
      error: itemsError,
    });
    return null;
  }

  const sortedItems = [...(rawItems ?? [])].sort(
    (a, b) => a.day_number - b.day_number || (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );

  const items: PublicCampaignItem[] = sortedItems.map((row) => ({
    id: row.id,
    day_number: row.day_number,
    channel: row.channel,
    format: row.format,
    title: row.title,
    body: row.body,
    cta: row.cta ?? null,
    visual_idea: row.visual_idea ?? null,
    status: normalizeItemStatus(row.status),
    client_comment: row.client_comment ?? null,
  }));

  return {
    id: campaign.id,
    title: campaign.title,
    status: normalizeCampaignStatus(campaign.status),
    days_count: campaign.days_count,
    client_name: clientName,
    items,
  };
}

export async function submitPublicCampaignItemReview(params: {
  admin: SupabaseClient<Database>;
  token: string;
  ip: string;
  rawBody: unknown;
  now?: Date;
}): Promise<{
  ok: true;
  itemStatus: PublicCampaignItemStatus;
  campaignStatus: "approved" | "in_review";
}> {
  const now = params.now ?? new Date();
  const safeScopePrefix = String(params.token ?? "")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 16);

  if (
    await isOverRateLimit(
      params.admin,
      ipSubject(`approve:${safeScopePrefix || "invalid"}`, params.ip, now),
      PUBLIC_REVIEW_RATE_LIMIT,
    )
  ) {
    throw new PublicApprovalError(
      "rate_limited",
      429,
      "Too many review actions in a short time. Please wait a few minutes and try again.",
    );
  }

  const parsed = PublicReviewRequestSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new PublicApprovalError(
      "validation_error",
      400,
      parsed.error.issues[0]?.message ?? "Invalid review submission.",
    );
  }

  if (!isValidShareToken(params.token)) {
    throw new PublicApprovalError(
      "link_unavailable",
      404,
      "This approval link is unavailable or has expired.",
    );
  }

  const { data: campaign, error: campaignError } = await params.admin
    .from("campaigns")
    .select("id, share_enabled, share_expires_at")
    .eq("share_token", params.token)
    .eq("share_enabled", true)
    .gt("share_expires_at", now.toISOString())
    .limit(1)
    .maybeSingle();

  if (campaignError || !campaign || !isShareLinkActive(campaign, now)) {
    throw new PublicApprovalError(
      "link_unavailable",
      404,
      "This approval link is unavailable or has expired.",
    );
  }

  const { itemId, action, comment } = parsed.data;

  const { data: existingItem, error: itemLookupError } = await params.admin
    .from("campaign_items")
    .select("id, campaign_id")
    .eq("id", itemId)
    .eq("campaign_id", campaign.id)
    .limit(1)
    .maybeSingle();

  if (itemLookupError || !existingItem || existingItem.campaign_id !== campaign.id) {
    throw new PublicApprovalError(
      "item_not_found",
      404,
      "This campaign card could not be found for this approval link.",
    );
  }

  const itemStatus: PublicCampaignItemStatus =
    action === "approve" ? "approved" : "changes_requested";
  const nextComment =
    action === "approve" ? (comment && comment.length > 0 ? comment : null) : comment!;

  const { error: updateError } = await params.admin
    .from("campaign_items")
    .update({
      status: itemStatus,
      client_comment: nextComment,
    })
    .eq("id", itemId)
    .eq("campaign_id", campaign.id);

  if (updateError) {
    logger.error("approval: campaign_items review update failed", { error: updateError });
    throw new PublicApprovalError(
      "internal_error",
      500,
      "Couldn't save your feedback right now. Please try again.",
    );
  }

  const campaignStatus = await recomputeCampaignApprovalStatus(
    params.admin,
    campaign.id,
    { id: itemId, status: itemStatus },
  );

  return {
    ok: true,
    itemStatus,
    campaignStatus,
  };
}

function isShareLinkActive(
  row: { share_enabled?: boolean | null; share_expires_at?: string | null },
  now: Date,
): boolean {
  if (row.share_enabled !== true) return false;
  if (!row.share_expires_at) return false;
  const expiresMs = Date.parse(row.share_expires_at);
  return Number.isFinite(expiresMs) && expiresMs > now.getTime();
}

function normalizeCampaignStatus(value: string): PublicCampaignStatus {
  if (value === "approved" || value === "in_review") return value;
  return "draft";
}

function normalizeItemStatus(value: string): PublicCampaignItemStatus {
  if (value === "approved" || value === "changes_requested") return value;
  return "draft";
}
