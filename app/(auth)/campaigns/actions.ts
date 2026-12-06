"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import type { CampaignItemRow } from "@/lib/agent/weekly-campaign";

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
  const { data: siblingStatuses } = await supabase
    .from("campaign_items")
    .select("status")
    .eq("campaign_id", parsed.data.campaignId)
    .eq("user_id", user.id);

  if (siblingStatuses && siblingStatuses.length > 0) {
    const allApproved = siblingStatuses.every((row) => row.status === "approved");
    await supabase
      .from("campaigns")
      .update({ status: allApproved ? "approved" : "draft" })
      .eq("id", parsed.data.campaignId)
      .eq("user_id", user.id);
  }

  revalidatePath(`/campaigns/${parsed.data.campaignId}`);
  revalidatePath("/campaigns");
  return { ok: true, status: parsed.data.status };
}
