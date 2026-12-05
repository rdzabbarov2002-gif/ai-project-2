import type { FieldConfig, ToolConfigSchema } from "./schema";

/**
 * Client-side convenience before calling `/api/generate`: avoids spending
 * a round trip on a form that is obviously incomplete. Authoritative
 * server-side validation against the tool/template schema runs in
 * `lib/generation/validate.ts` (`validateInputParams`).
 */
export function findMissingRequiredFields(
  schema: ToolConfigSchema,
  values: Record<string, unknown>,
): string[] {
  return schema.fields
    .filter((field) => field.required && isEmptyValue(values[field.name], field.type))
    .map((field) => field.name);
}

function isEmptyValue(value: unknown, type: FieldConfig["type"]): boolean {
  if (type === "checkbox") return value !== true;
  if (typeof value === "number") return Number.isNaN(value);
  return value === undefined || value === null || value === "";
}
