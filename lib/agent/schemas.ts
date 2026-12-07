import { z } from "zod";

/**
 * Strict Zod schemas for the multi-step Weekly Campaign Agent:
 *  - Request validation (`WeeklyCampaignInputSchema`, `RegenerateCampaignItemInputSchema`)
 *  - Step 1 Producer output (`CampaignDraftSchema`)
 *  - Step 2 Anti-AI Brand Editor reflection output (`CampaignEditorOutputSchema`)
 *  - Single-card regeneration output (`RegeneratedCampaignItemOutputSchema`)
 *
 * Every max-length and range matches `0030_campaigns_and_agent.sql` CHECK
 * constraints one-for-one so validated AI outputs always satisfy Postgres.
 */

export const CampaignLanguageSchema = z.enum(["ru", "en"]);
export type CampaignLanguage = z.infer<typeof CampaignLanguageSchema>;

export const CampaignDaysCountSchema = z.union([z.literal(5), z.literal(7)]);
export type CampaignDaysCount = z.infer<typeof CampaignDaysCountSchema>;

export const WeeklyCampaignInputSchema = z.object({
  submissionId: z.string().uuid().optional(),
  goal: z.string().trim().min(1).max(1500),
  daysCount: CampaignDaysCountSchema,
  channels: z.array(z.string().trim().min(1).max(50)).max(10).optional(),
  language: CampaignLanguageSchema,
});
export type WeeklyCampaignInput = z.infer<typeof WeeklyCampaignInputSchema>;

export const CampaignItemDraftSchema = z.object({
  dayNumber: z.number().int().min(1).max(7),
  channel: z.string().trim().min(1).max(50),
  format: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(6000),
  cta: z.string().trim().max(500),
  visualIdea: z.string().trim().max(1000),
});
export type CampaignItemDraft = z.infer<typeof CampaignItemDraftSchema>;

export const CampaignDraftSchema = z.object({
  campaignTitle: z.string().trim().min(1).max(200),
  items: z.array(CampaignItemDraftSchema).min(1).max(7),
});
export type CampaignDraft = z.infer<typeof CampaignDraftSchema>;

export const CampaignEditorOutputSchema = z.object({
  editorNotes: z.string().trim().min(1).max(2000),
  campaignTitle: z.string().trim().min(1).max(200).optional(),
  items: z.array(CampaignItemDraftSchema).min(1).max(7),
});
export type CampaignEditorOutput = z.infer<typeof CampaignEditorOutputSchema>;

export const RegenerateCampaignItemInputSchema = z.object({
  submissionId: z.string().uuid().optional(),
  itemId: z.string().uuid(),
  instruction: z.string().trim().max(2000).optional(),
  language: CampaignLanguageSchema.optional(),
});
export type RegenerateCampaignItemInput = z.infer<
  typeof RegenerateCampaignItemInputSchema
>;

export const RegeneratedCampaignItemOutputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(6000),
  cta: z.string().trim().max(500),
  visualIdea: z.string().trim().max(1000),
  format: z.string().trim().min(1).max(80).optional(),
});
export type RegeneratedCampaignItemOutput = z.infer<
  typeof RegeneratedCampaignItemOutputSchema
>;

/** Strips optional ```json ... ``` or ``` ... ``` fences around an AI JSON payload. */
export function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match ? match[1]!.trim() : trimmed;
}

/**
 * Strips markdown code fences if present, parses JSON, and validates against
 * `schema` — throwing a `z.ZodError` on malformed JSON or schema violations.
 */
export function parseAgentJson<T>(raw: string, schema: z.ZodType<T>): T {
  const pipeline = z
    .string()
    .transform((value, ctx) => {
      const cleaned = stripJsonCodeFences(value);
      try {
        return JSON.parse(cleaned) as unknown;
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Malformed JSON returned by AI provider.",
        });
        return z.NEVER;
      }
    })
    .pipe(schema);

  return pipeline.parse(raw);
}
