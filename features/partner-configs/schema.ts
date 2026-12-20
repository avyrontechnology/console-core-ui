import { z } from "zod";

import {
  CALL_BILLING_CONFIG_KEY,
  type CallBillingConfig,
  type PartnerConfig,
  type VoiceBillingMode,
} from "@/types/partner-config";

/** Mirrors console-core `CallBillingConfig`: 0..1000 per minute, at most 4 decimals. */
export const RATE_PATTERN = /^\d{1,4}(\.\d{1,4})?$/;
export const MAX_RATE_UNITS = 1000 * 10_000; // 1000.0000 in 1e-4 units
export const VOICE_BILLING_MODES = ["MINUTE_BASED", "SECOND_BASED"] as const;

/** "1.25" -> 12500 (1e-4 units). Exact: parses the string, never goes through a float. */
export function toRateUnits(rate: string): number {
  const [whole, fraction = ""] = rate.split(".");
  return Number(whole) * 10_000 + Number(fraction.padEnd(4, "0"));
}

export const callBillingSchema = z.object({
  voice_rate: z
    .string()
    .trim()
    .regex(RATE_PATTERN, "Enter a number with up to 4 decimals, e.g. 1.25")
    .refine((value) => toRateUnits(value) <= MAX_RATE_UNITS, "Rate cannot exceed 1000 per minute"),
  voice_billing_mode: z.enum(VOICE_BILLING_MODES),
  currency: z.literal("INR"),
});

export type CallBillingInput = z.infer<typeof callBillingSchema>;

/**
 * Cost of a call, formatted with 2 decimals, using integer maths and round-half-up so it
 * matches the backend exactly. 0 seconds is never billed. Returns null for an invalid rate.
 */
export function previewCharge(
  rate: string,
  mode: VoiceBillingMode,
  seconds: number,
): string | null {
  const trimmed = rate.trim();
  if (!RATE_PATTERN.test(trimmed)) return null;
  const rateUnits = toRateUnits(trimmed);
  if (rateUnits > MAX_RATE_UNITS) return null;

  let cents = 0;
  if (seconds > 0) {
    if (mode === "MINUTE_BASED") {
      const units = Math.ceil(seconds / 60) * rateUnits;
      cents = Math.floor((units + 50) / 100);
    } else {
      // seconds * rate / 60 in cents = seconds * rateUnits / 6000, rounded half up.
      cents = Math.floor((2 * seconds * rateUnits + 6000) / 12000);
    }
  }
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

/**
 * Reads the stored billing row defensively. Anything missing, malformed or out of range is
 * "not configured" (null) -- exactly how the backend treats it -- never silently shown as 0.
 */
export function parseCallBilling(configs: PartnerConfig[]): CallBillingConfig | null {
  const row = configs.find((config) => config.key === CALL_BILLING_CONFIG_KEY);
  const value = row?.value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const raw = value as Record<string, unknown>;
  const rate = typeof raw.voice_rate === "number" ? String(raw.voice_rate) : raw.voice_rate;
  const parsed = callBillingSchema.safeParse({
    voice_rate: rate,
    voice_billing_mode: raw.voice_billing_mode,
    currency: typeof raw.currency === "string" ? raw.currency.toUpperCase() : raw.currency,
  });
  return parsed.success ? parsed.data : null;
}
