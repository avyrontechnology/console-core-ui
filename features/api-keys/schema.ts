import { z } from "zod";

/** Products a central key can be limited to. Values match what Talko and the engine check. */
export const AUDIENCE_OPTIONS = [
  { value: "talko", label: "Talko" },
  { value: "obotaai", label: "OtobaAI" },
] as const;

/** OtobaAI's engine scopes are literal slugs (no "obotaai:" prefix) so they match the engine byte-for-byte. */
const OBOTAAI_LITERAL_SCOPES = [
  "platform:read",
  "platform:write",
  "calls:write",
  "agents:write",
  "*",
];

/** Whether a permission slug can be granted to a key that works on `audience`. */
export function scopeMatchesAudience(slug: string, audience: string): boolean {
  if (slug.startsWith(`${audience}:`)) return true;
  return audience === "obotaai" && OBOTAAI_LITERAL_SCOPES.includes(slug);
}

/** The catalog's everything scope: Talko treats it as every route, the engine as owner-level. */
export const FULL_ACCESS_SCOPE = "*";

/** Expiry presets; `null` = never expires. */
export const EXPIRY_OPTIONS = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
  { value: "never", label: "Never" },
] as const;

export const createKeySchema = z.object({
  description: z.string().trim().max(120, "Keep the name under 120 characters").optional(),
  audiences: z.array(z.string()).min(1, "Pick at least one product"),
  scopes: z.array(z.string()).min(1, "Pick at least one scope"),
  expiry: z.enum(["30", "90", "365", "never"]),
});

export type CreateKeyForm = z.infer<typeof createKeySchema>;

/** Epoch milliseconds for an expiry preset, or null for "never". */
export function expiryToEpochMs(
  expiry: CreateKeyForm["expiry"],
  now: number = Date.now(),
): number | null {
  if (expiry === "never") return null;
  return now + Number(expiry) * 24 * 60 * 60 * 1000;
}

/** What to show for a key in lists: never the raw value, only the non-secret prefix. */
export function displayKey(key: {
  key_prefix?: string | null;
  key: string;
  source?: string;
}): string {
  if (key.key_prefix) return `${key.key_prefix}…`;
  if (key.source === "engine") return "engine key";
  return `${key.key.slice(0, 4)}…`;
}
