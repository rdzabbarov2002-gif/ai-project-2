import { NextResponse } from "next/server";
import { regenerateCampaignItem } from "@/lib/agent/weekly-campaign";
import { parseJsonBody, toAgentErrorResponse } from "@/lib/agent/http";
import { localeFromCookieHeader } from "@/lib/i18n/config";

export const maxDuration = 60;

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const body = await parseJsonBody(request);
    const result = await regenerateCampaignItem(body, requestId);
    return NextResponse.json(
      {
        item: result.item,
        remaining: result.remaining,
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toAgentErrorResponse(
      error,
      localeFromCookieHeader(request.headers.get("cookie")),
      "api/agent/campaign/regenerate-item",
      requestId,
    );
  }
}
