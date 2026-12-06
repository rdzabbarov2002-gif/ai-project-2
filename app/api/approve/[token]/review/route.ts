import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  PublicApprovalError,
  submitPublicCampaignItemReview,
} from "@/lib/campaigns/approval";
import { clientIp } from "@/lib/visitor";
import { localeFromCookieHeader } from "@/lib/i18n/config";
import { MESSAGES } from "@/lib/i18n/messages";
import { logger } from "@/lib/logger";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const locale = localeFromCookieHeader(request.headers.get("cookie"));
  const translated = MESSAGES[locale].campaigns.publicReviewErrors;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "invalid_json",
          message: translated.invalid_json,
        },
      },
      { status: 400 },
    );
  }

  try {
    const { token } = await context.params;
    const admin = createAdminClient();
    const result = await submitPublicCampaignItemReview({
      admin,
      token,
      ip: clientIp(request.headers),
      rawBody,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof PublicApprovalError) {
      const localized =
        (translated as Record<string, string | undefined>)[error.code] ?? error.message;
      return NextResponse.json(
        { error: { code: error.code, message: localized } },
        { status: error.httpStatus },
      );
    }

    logger.error("api/approve/review: unhandled error", { error });
    return NextResponse.json(
      {
        error: {
          code: "internal_error",
          message: translated.internal_error,
        },
      },
      { status: 500 },
    );
  }
}
