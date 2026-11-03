import { z } from "zod";

type JsonSchema = Record<string, unknown>;

// Keywords structured outputs enforce (see the Claude API docs, "JSON Schema limitations").
const KEPT = new Set(["type", "description", "enum", "const", "properties", "required", "items", "anyOf", "allOf"]);

/**
 * Converts a Zod schema into the JSON schema accepted by structured outputs
 * (`output_config.format`).
 *
 * The SDK's `betaZodOutputFormat` helper moves `enum` into the description, so the API
 * would not enforce our enums; this keeps them. Constraints the API does not support
 * (minimum/maximum, minLength, maxItems, minItems > 1) are written into the description
 * as hints, and Zod checks them after the answer arrives. Every object gets
 * `additionalProperties: false`, which the API requires.
 */
export function toStructuredOutputSchema(schema: z.ZodType): JsonSchema {
  const raw = z.toJSONSchema(schema, { reused: "inline", io: "output", unrepresentable: "throw" }) as JsonSchema;
  delete raw.$schema;
  return strict(raw);
}

function strict(node: JsonSchema): JsonSchema {
  const out: JsonSchema = {};
  const hints: string[] = [];

  for (const [key, value] of Object.entries(node)) {
    if (key === "properties" && isRecord(value)) {
      out.properties = Object.fromEntries(Object.entries(value).map(([name, child]) => [name, strict(child as JsonSchema)]));
    } else if (key === "items" && isRecord(value)) {
      out.items = strict(value);
    } else if ((key === "anyOf" || key === "allOf") && Array.isArray(value)) {
      out[key] = value.map((child) => strict(child as JsonSchema));
    } else if (key === "minItems" && (value === 0 || value === 1)) {
      out.minItems = value;
    } else if (KEPT.has(key)) {
      out[key] = value;
    } else if (key !== "additionalProperties" && !isSafeIntegerBound(key, value)) {
      hints.push(`${key}: ${JSON.stringify(value)}`);
    }
  }

  if (out.type === "object") out.additionalProperties = false;
  if (hints.length > 0) {
    const description = typeof out.description === "string" ? `${out.description} ` : "";
    out.description = `${description}{${hints.join(", ")}}`;
  }
  return out;
}

function isRecord(value: unknown): value is JsonSchema {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// z.int() adds ±(2^53 - 1) bounds; they carry no information for the model.
function isSafeIntegerBound(key: string, value: unknown): boolean {
  return (key === "minimum" || key === "maximum") && Math.abs(Number(value)) === Number.MAX_SAFE_INTEGER;
}
