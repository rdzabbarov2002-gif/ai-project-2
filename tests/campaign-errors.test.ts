import { describe, expect, it } from "vitest";
import { toAgentErrorResponse } from "@/lib/agent/http";
import { AIProviderError } from "@/lib/ai-provider";
import { GenerationError } from "@/lib/generation/errors";

describe.each(["ru", "en"] as const)("campaign API errors (%s)", (locale) => {
  it("distinguishes an ambiguous save from a temporary provider error", async () => {
    const id = crypto.randomUUID();
    const save = toAgentErrorResponse(
      new GenerationError(
        "campaign_save_failed",
        500,
        "We couldn't confirm the save. Please retry this request.",
      ),
      locale,
      "campaign",
      id,
    );
    const ai = toAgentErrorResponse(
      new AIProviderError("openai", "overloaded", "private provider diagnostic"),
      locale,
      "campaign",
      id,
    );
    expect(save.headers.get("x-request-id")).toBe(id);
    expect(await save.json()).toEqual({
      requestId: id,
      error: {
        code: "campaign_save_failed",
        message: expect.stringContaining(locale === "ru" ? "сохранение" : "the save"),
      },
    });
    const body = await ai.json();
    expect(ai.status).toBe(503);
    expect(body).toMatchObject({
      requestId: id,
      error: {
        code: "ai_temporarily_unavailable",
        message: expect.stringContaining(locale === "ru" ? "ИИ" : "AI provider"),
      },
    });
    expect(JSON.stringify(body)).not.toContain("private provider diagnostic");
  });
});
