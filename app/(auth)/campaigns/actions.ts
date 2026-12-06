"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";
import type { CampaignItemRow } from "@/lib/agent/weekly-campaign";
import {
  SHARE_LINK_TTL_MS,
  generateShareToken,
  isValidShareToken,
} from "@/lib/campaigns/approval";

const CampaignIdSchema = z.string().uuid();

const UpdateItemSchema = z.object({
  itemId: z.string().uuid(),
  campaignId: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(6000),
  cta: z.string().trim().max(500).optional(),
  visualIdea: z.string().trim().max(1000).optional(),
});

const ToggleStatusSchema = z.object({
  itemId: z.string().uuid(),
  campaignId: z.string().uuid(),
  status: z.enum(["draft", "approved"]),
});

export type UpdateCampaignItemActionResult =
  { ok: true; item: CampaignItemRow } | { ok: false; error: string };

export type ToggleCampaignItemStatusResult =
  { ok: true; status: "draft" | "approved" } | { ok: false; error: string };

export type EnableCampaignShareLinkResult =
  | {
      ok: true;
      token: string;
      expiresAt: string;
      status: "draft" | "in_review" | "approved";
    }
  | { ok: false; error: string };

export type RevokeCampaignShareLinkResult = { ok: true } | { ok: false; error: string };

export async function updateCampaignItemAction(input: {
  itemId: string;
  campaignId: string;
  title: string;
  body: string;
  cta?: string;
  visualIdea?: string;
}): Promise<UpdateCampaignItemActionResult> {
  const user = await requireUser();
  const parsed = UpdateItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("campaign_items")
    .update({
      title: parsed.data.title,
      body: parsed.data.body,
      cta: parsed.data.cta ? parsed.data.cta : null,
      visual_idea: parsed.data.visualIdea ? parsed.data.visualIdea : null,
    })
    .eq("id", parsed.data.itemId)
    .eq("campaign_id", parsed.data.campaignId)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    logger.error("campaigns: updateCampaignItemAction failed", {
      error: error ?? "no row returned",
    });
    return { ok: false, error: "save_failed" };
  }

  revalidatePath(`/campaigns/${parsed.data.campaignId}`);
  revalidatePath("/campaigns");
  return { ok: true, item: data };
}

export async function toggleCampaignItemStatusAction(input: {
  itemId: string;
  campaignId: string;
  status: "draft" | "approved";
}): Promise<ToggleCampaignItemStatusResult> {
  const user = await requireUser();
  const parsed = ToggleStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("campaign_items")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.itemId)
    .eq("campaign_id", parsed.data.campaignId)
    .eq("user_id", user.id);

  if (error) {
    logger.error("campaigns: toggleCampaignItemStatusAction failed", { error });
    return { ok: false, error: "save_failed" };
  }

  // Keep parent campaign status aligned when all cards are approved.
  const [{ data: siblingStatuses }, { data: parentCampaign }] = await Promise.all([
    supabase
      .from("campaign_items")
      .select("status")
      .eq("campaign_id", parsed.data.campaignId)
      .eq("user_id", user.id),
    supabase
      .from("campaigns")
      .select("share_enabled")
      .eq("id", parsed.data.campaignId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (siblingStatuses && siblingStatuses.length > 0) {
    const allApproved = siblingStatuses.every((row) => row.status === "approved");
    const fallbackStatus = parentCampaign?.share_enabled ? "in_review" : "draft";
    await supabase
      .from("campaigns")
      .update({ status: allApproved ? "approved" : fallbackStatus })
      .eq("id", parsed.data.campaignId)
      .eq("user_id", user.id);
  }

  revalidatePath(`/campaigns/${parsed.data.campaignId}`);
  revalidatePath("/campaigns");
  return { ok: true, status: parsed.data.status };
}

export async function enableCampaignShareLink(
  campaignId: string,
): Promise<EnableCampaignShareLinkResult> {
  const user = await requireUser();
  const parsedId = CampaignIdSchema.safeParse(campaignId);
  if (!parsedId.success) {
    return { ok: false, error: "invalid_input" };
  }

  const supabase = await createClient();
  const { data: campaign, error: fetchError } = await supabase
    .from("campaigns")
    .select("id, status, share_token, share_enabled")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !campaign) {
    return { ok: false, error: "not_found" };
  }

  const token =
    campaign.share_enabled && isValidShareToken(campaign.share_token)
      ? campaign.share_token
      : generateShareToken();
  const expiresAt = new Date(Date.now() + SHARE_LINK_TTL_MS).toISOString();
  const nextStatus =
    campaign.status === "draft"
      ? "in_review"
      : campaign.status === "approved"
        ? "approved"
        : "in_review";

  const admin = createAdminClient();
  const { error: updateError } = await admin
    .from("campaigns")
    .update({
      share_token: token,
      share_enabled: true,
      share_expires_at: expiresAt,
      status: nextStatus,
    })
    .eq("id", campaign.id)
    .eq("user_id", user.id);

  if (updateError) {
    logger.error("campaigns: enableCampaignShareLink failed", { error: updateError });
    return { ok: false, error: "save_failed" };
  }

  revalidatePath(`/campaigns/${campaign.id}`);
  revalidatePath("/campaigns");
  return { ok: true, token, expiresAt, status: nextStatus };
}

export async function revokeCampaignShareLink(
  campaignId: string,
): Promise<RevokeCampaignShareLinkResult> {
  const user = await requireUser();
  const parsedId = CampaignIdSchema.safeParse(campaignId);
  if (!parsedId.success) {
    return { ok: false, error: "invalid_input" };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("campaigns")
    .update({
      share_enabled: false,
      share_token: null,
      share_expires_at: null,
    })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    if (error) {
      logger.error("campaigns: revokeCampaignShareLink failed", { error });
    }
    return { ok: false, error: "save_failed" };
  }

  revalidatePath(`/campaigns/${parsedId.data}`);
  revalidatePath("/campaigns");
  return { ok: true };
}
