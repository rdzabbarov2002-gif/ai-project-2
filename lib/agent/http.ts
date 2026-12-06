import "server-only";
import { NextResponse } from "next/server";
import { GenerationError } from "@/lib/generation/errors";
import { AIProviderError, type AIProviderErrorKind } from "@/lib/ai-provider";
import { logger } from "@/lib/logger";
import { MESSAGES } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new GenerationError("invalid_json", 400, "Request body must be valid JSON.");
  }
}

export function toAgentErrorResponse(
  error: unknown,
  locale: Locale,
  routeTag: string,
): NextResponse {
  const translated = MESSAGES[locale].generateErrors;

  if (error instanceof GenerationError) {
    return NextResponse.json(
      { error: { code: error.code, message: translated[error.code] ?? error.message } },
      { status: error.httpStatus },
    );
  }

  if (error instanceof AIProviderError) {
    const { status, message } = mapProviderError(error.kind);
    logger.error(`${routeTag}: AI provider error`, {
      error,
      provider: error.provider,
      kind: error.kind,
    });
    return NextResponse.json(
      {
        error: {
          code: "ai_provider_error",
          message: translated[`ai:${publicKind(error.kind)}`] ?? message,
        },
      },
      { status },
    );
  }

  logger.error(`${routeTag}: unhandled error`, { error });
  return NextResponse.json(
    {
      error: {
        code: "internal_error",
        message: translated.internal_error ?? "Something went wrong. Please try again.",
      },
    },
    { status: 500 },
  );
}

function publicKind(kind: AIProviderErrorKind): string {
  return ["rate_limited", "overloaded", "network", "timeout"].includes(kind)
    ? kind
    : "other";
}

function mapProviderError(kind: AIProviderErrorKind): {
  status: number;
  message: string;
} {
  switch (kind) {
    case "rate_limited":
      return {
        status: 503,
        message: "The AI provider is busy right now. Please try again shortly.",
      };
    case "overloaded":
      return {
        status: 503,
        message: "The AI provider is temporarily unavailable. Please try again shortly.",
      };
    case "network":
      return {
        status: 503,
        message: "Couldn't reach the AI provider. Please try again shortly.",
      };
    case "timeout":
      return { status: 504, message: "The request took too long. Please try again." };
    default:
      return {
        status: 500,
        message: "Something went wrong generating your content. Please try again.",
      };
  }
}
