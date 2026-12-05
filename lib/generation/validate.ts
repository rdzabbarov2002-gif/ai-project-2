import "server-only";
import { z } from "zod";
import type { ToolConfigSchema } from "@/lib/tool-config/schema";
import { GenerationError } from "./errors";

/**
 * First request body in the project complex enough to earn a real schema
 * library rather than hand-rolled `if` checks (config JSON files and the
 * merge endpoint's one-field body didn't need this) — zod gives runtime
 * validation and the TypeScript type from the same declaration, so the
 * two can't drift apart the way a hand-written validator + a hand-written
 * interface could.
 */
const MAX_INPUT_PARAMS_JSON_LENGTH = 20_000;
export const MAX_SHORT_FIELD_LENGTH = 500;
export const MAX_TEXTAREA_FIELD_LENGTH = 2000;

export const GenerateRequestSchema = z
  .object({
    toolSlug: z.string().trim().min(1).max(100),
    templateSlug: z.string().trim().min(1).max(100).optional(),
    companyProfileId: z.string().uuid().optional(),
    guestSessionToken: z.string().trim().min(10).max(200).optional(),
    inputParams: z.record(z.string(), z.unknown()).default({}),
  })
  .refine(
    (body) => JSON.stringify(body.inputParams).length <= MAX_INPUT_PARAMS_JSON_LENGTH,
    {
      message: `inputParams is too large (max ${MAX_INPUT_PARAMS_JSON_LENGTH} JSON characters).`,
      path: ["inputParams"],
    },
  );

export type GenerateRequestBody = z.infer<typeof GenerateRequestSchema>;

export async function parseGenerateRequest(
  request: Request,
): Promise<GenerateRequestBody> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw new GenerationError("invalid_json", 400, "Request body must be valid JSON.");
  }

  const result = GenerateRequestSchema.safeParse(json);
  if (!result.success) {
    // .issues is safe to summarize back to the client — these are our own
    // field names and constraints, not internal error detail (contrast
    // with AI provider / DB errors, which never get echoed as-is).
    const firstIssue = result.error.issues[0];
    throw new GenerationError(
      "validation_error",
      400,
      firstIssue
        ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
        : "Invalid request body.",
    );
  }

  return result.data;
}

/**
 * Validates `inputParams` against the active tool/template `config_schema`
 * server-side and returns a clean object containing only declared schema
 * fields. Unknown keys are stripped (instead of rejected) so repeating an
 * older generation via `?from=` keeps working if fields were removed.
 */
export function validateInputParams(
  rawParams: Record<string, unknown>,
  schema: ToolConfigSchema,
  templateRequiredFields: readonly string[] = [],
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const field of schema.fields) {
    const raw = rawParams[field.name];
    const isRequired =
      Boolean(field.required) || templateRequiredFields.includes(field.name);

    switch (field.type) {
      case "checkbox": {
        if (raw !== undefined && raw !== null && typeof raw !== "boolean") {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be a boolean.`,
          );
        }
        if (isRequired && raw !== true) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: is required.`,
          );
        }
        if (typeof raw === "boolean") {
          sanitized[field.name] = raw;
        }
        break;
      }

      case "number": {
        if (raw === undefined || raw === null) {
          if (isRequired) {
            throw new GenerationError(
              "validation_error",
              400,
              `inputParams.${field.name}: is required.`,
            );
          }
          break;
        }
        if (typeof raw !== "number" || !Number.isFinite(raw)) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be a finite number.`,
          );
        }
        if (field.min !== undefined && raw < field.min) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be at least ${field.min}.`,
          );
        }
        if (field.max !== undefined && raw > field.max) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be at most ${field.max}.`,
          );
        }
        sanitized[field.name] = raw;
        break;
      }

      case "select":
      case "radio": {
        if (raw !== undefined && raw !== null && typeof raw !== "string") {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be a string.`,
          );
        }
        if (raw === undefined || raw === null || raw === "") {
          if (isRequired) {
            throw new GenerationError(
              "validation_error",
              400,
              `inputParams.${field.name}: is required.`,
            );
          }
          break;
        }
        if (!field.options.some((opt) => opt.value === raw)) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be one of the allowed options.`,
          );
        }
        sanitized[field.name] = raw;
        break;
      }

      case "email": {
        if (raw !== undefined && raw !== null && typeof raw !== "string") {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be a string.`,
          );
        }
        const trimmed = typeof raw === "string" ? raw.trim() : "";
        if (trimmed.length === 0) {
          if (isRequired) {
            throw new GenerationError(
              "validation_error",
              400,
              `inputParams.${field.name}: is required.`,
            );
          }
          break;
        }
        if (
          trimmed.length > MAX_SHORT_FIELD_LENGTH ||
          !z.string().email().safeParse(trimmed).success
        ) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be a valid email address.`,
          );
        }
        sanitized[field.name] = trimmed;
        break;
      }

      case "text":
      case "textarea": {
        if (raw !== undefined && raw !== null && typeof raw !== "string") {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be a string.`,
          );
        }
        const str = typeof raw === "string" ? raw : "";
        if (str.trim().length === 0) {
          if (isRequired) {
            throw new GenerationError(
              "validation_error",
              400,
              `inputParams.${field.name}: is required.`,
            );
          }
          break;
        }
        const ceiling =
          field.type === "textarea" ? MAX_TEXTAREA_FIELD_LENGTH : MAX_SHORT_FIELD_LENGTH;
        const maxLen = Math.min(field.maxLength ?? ceiling, ceiling);
        if (str.length > maxLen) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be at most ${maxLen} characters.`,
          );
        }
        if (
          field.type === "text" &&
          field.minLength !== undefined &&
          str.trim().length < field.minLength
        ) {
          throw new GenerationError(
            "validation_error",
            400,
            `inputParams.${field.name}: must be at least ${field.minLength} characters.`,
          );
        }
        sanitized[field.name] = str;
        break;
      }
    }
  }

  return sanitized;
}
