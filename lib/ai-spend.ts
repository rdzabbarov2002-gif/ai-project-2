import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * What generations cost at the AI provider, from the token counts and
 * `ai_model` every generation stores (Phase 4). Prices are in USD per
 * million tokens — update with each provider's pricing page. Unknown or
 * custom models fall back to the conservative upper-tier rate ($2 / $10)
 * so budget alerts trigger early rather than late.
 */
export interface ModelPricePerMillion {
  input: number;
  output: number;
}

export const AI_PRICE_PER_MILLION_BY_MODEL: Record<string, ModelPricePerMillion> = {
  "gpt-6.1-terra": { input: 1, output: 5 },
  "gpt-6-luna": { input: 0.1, output: 0.5 },
  "gpt-6.2-sol": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
};

export const FALLBACK_AI_PRICE_PER_MILLION: ModelPricePerMillion = {
  input: 2,
  output: 10,
};

/** The alert threshold when AI_DAILY_BUDGET_USD isn't set. */
export const DEFAULT_DAILY_BUDGET_USD = 10;

const PAGE = 1000;

export interface AiSpend {
  generations: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export function priceForModel(model?: string | null): ModelPricePerMillion {
  if (!model) return FALLBACK_AI_PRICE_PER_MILLION;
  return AI_PRICE_PER_MILLION_BY_MODEL[model] ?? FALLBACK_AI_PRICE_PER_MILLION;
}

export function costUsd(
  inputTokens: number,
  outputTokens: number,
  model?: string | null,
): number {
  const price = priceForModel(model);
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

/** Tokens and cost of every generation (guests' too) since `since`. */
export async function aiSpendSince(
  admin: SupabaseClient<Database>,
  since: Date,
): Promise<AiSpend> {
  let generations = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let rawCostUsd = 0;

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("generations")
      .select("ai_model, input_tokens, output_tokens")
      .gte("created_at", since.toISOString())
      .order("created_at")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Generations not read: ${error.message}`);
    for (const row of data ?? []) {
      const rowInput = row.input_tokens ?? 0;
      const rowOutput = row.output_tokens ?? 0;
      generations += 1;
      inputTokens += rowInput;
      outputTokens += rowOutput;
      rawCostUsd += costUsd(rowInput, rowOutput, row.ai_model);
    }
    if (!data || data.length < PAGE) break;
  }

  return {
    generations,
    inputTokens,
    outputTokens,
    costUsd: Math.round(rawCostUsd * 100) / 100,
  };
}
