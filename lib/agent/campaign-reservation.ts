import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import { currentMonthPeriod } from "@/lib/generation/period";
import { GenerationError } from "@/lib/generation/errors";
import { track } from "@/lib/analytics";
import { logger } from "@/lib/logger";

/** The DB fences every cancel/save by attempt. Even a lost commit acknowledgement
 * can safely be cancelled: only a still-pending reservation can refund. */
export async function persistCampaignOperation(params: {
  admin: SupabaseClient<Database>;
  userId: string;
  requestId: string;
  input: { submissionId?: string };
  companyProfileId: string | null;
  limit: number | null;
  tool: string;
  properties?: Record<string, unknown>;
  produce: () => Promise<Json>;
}) {
  const { admin, userId, requestId, input, companyProfileId, limit, tool } = params;
  const attempt = { p_attempt_id: requestId };
  const period = currentMonthPeriod();
  const key = createHash("sha256")
    .update(
      JSON.stringify([tool, input.submissionId ?? requestId, input, companyProfileId]),
    )
    .digest("hex");

  let resultId: string;
  let remaining: number | "unlimited";
  try {
    const { data, error } = await admin.rpc("reserve_campaign_generation", {
      ...attempt,
      p_user_id: userId,
      p_request_key: key,
      p_period_start: period.start,
      p_period_end: period.end,
      ...(limit === null ? {} : { p_limit: limit }),
    });
    if (error || !data?.[0]) throw error ?? new Error("Missing reservation");
    const receipt = data[0];
    remaining = receipt.remaining ?? "unlimited";
    if (receipt.state === "limited") {
      await track("generation_blocked", userId, { reason: "usage_limit_reached", tool });
      throw new GenerationError(
        "usage_limit_reached",
        429,
        "You've reached your generation limit for this period.",
      );
    }
    if (receipt.state === "busy") {
      throw new GenerationError(
        "campaign_in_progress",
        409,
        "This request is still processing. Please try again shortly.",
      );
    }
    if (receipt.state === "saved") return { resultId: receipt.result_id, remaining };
    if (receipt.state !== "reserved") throw new Error("Unexpected reservation state");

    const payload = await params.produce();
    try {
      const saved = await admin.rpc("save_campaign_generation", {
        ...attempt,
        p_payload: payload,
      });
      if (saved.error || !saved.data) throw saved.error ?? new Error("Missing result ID");
      resultId = saved.data;
    } catch (error) {
      logger.error("weekly-campaign: save failed", { error, requestId, tool });
      throw new GenerationError(
        "campaign_save_failed",
        500,
        "We couldn't confirm the save. Please retry this request.",
      );
    }
  } catch (error) {
    // Also handles a lost reply to the initial reservation. Expiry is the
    // backstop if this worker dies or the cancel itself cannot reach Postgres.
    try {
      const cancellation = await admin.rpc("cancel_campaign_reservation", attempt);
      if (cancellation.error) throw cancellation.error;
    } catch (cancelError) {
      logger.error("weekly-campaign: cancel failed", { error: cancelError, requestId });
    }
    throw error;
  }

  try {
    await track("generation_completed", userId, {
      tool,
      guest: false,
      ...params.properties,
    });
  } catch (error) {
    logger.warn("weekly-campaign: analytics failed", { error, requestId });
  }
  return { resultId, remaining };
}
