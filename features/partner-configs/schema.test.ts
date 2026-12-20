import { CALL_BILLING_CONFIG_KEY } from "@/types/partner-config";
import { callBillingSchema, parseCallBilling, previewCharge, toRateUnits } from "./schema";

describe("toRateUnits", () => {
  it.each([
    ["1", 10000],
    ["1.25", 12500],
    ["0.0001", 1],
    ["0", 0],
    ["1000", 10_000_000],
    ["1000.0000", 10_000_000],
    ["0.1", 1000],
  ])("%s -> %d (exact, no float noise)", (rate, units) => {
    expect(toRateUnits(rate)).toBe(units);
  });
});

describe("callBillingSchema", () => {
  const base = { voice_billing_mode: "MINUTE_BASED", currency: "INR" } as const;

  it.each(["0", "0.5", "1", "1.25", "999.9999", "1000", "1000.0000", "0001", " 2 "])(
    "accepts rate %j",
    (voice_rate) => {
      expect(callBillingSchema.safeParse({ ...base, voice_rate }).success).toBe(true);
    },
  );

  it.each([
    "",
    " ",
    "abc",
    "-1",
    "1000.0001",
    "1001",
    "1.00001",
    "1e3",
    ".5",
    "5.",
    "1,5",
    "NaN",
    "10000",
  ])("rejects rate %j", (voice_rate) => {
    expect(callBillingSchema.safeParse({ ...base, voice_rate }).success).toBe(false);
  });

  it("trims the rate", () => {
    const parsed = callBillingSchema.parse({ ...base, voice_rate: "  2.5 " });
    expect(parsed.voice_rate).toBe("2.5");
  });

  it("rejects unknown modes and currencies", () => {
    expect(
      callBillingSchema.safeParse({
        voice_rate: "1",
        voice_billing_mode: "HOURLY",
        currency: "INR",
      }).success,
    ).toBe(false);
    expect(
      callBillingSchema.safeParse({
        voice_rate: "1",
        voice_billing_mode: "MINUTE_BASED",
        currency: "USD",
      }).success,
    ).toBe(false);
  });
});

describe("previewCharge (must match console-core pricing exactly)", () => {
  it.each([
    ["1.00", "MINUTE_BASED", 1, "1.00"],
    ["1.00", "MINUTE_BASED", 60, "1.00"],
    ["1.00", "MINUTE_BASED", 61, "2.00"],
    ["1.25", "MINUTE_BASED", 61, "2.50"],
    ["1.00", "SECOND_BASED", 90, "1.50"],
    ["2.4", "SECOND_BASED", 45, "1.80"],
    ["0.01", "SECOND_BASED", 30, "0.01"], // 0.005 rounds half up
    ["0.0049", "SECOND_BASED", 60, "0.00"],
    ["0.35", "SECOND_BASED", 86400, "504.00"],
    ["1.1", "MINUTE_BASED", 181, "4.40"], // 4 started minutes, no float noise
    ["1000", "MINUTE_BASED", 86400, "1440000.00"],
  ] as const)("rate %s %s %ds -> %s", (rate, mode, seconds, expected) => {
    expect(previewCharge(rate, mode, seconds)).toBe(expected);
  });

  it("never bills a call that did not connect", () => {
    expect(previewCharge("5", "MINUTE_BASED", 0)).toBe("0.00");
    expect(previewCharge("5", "SECOND_BASED", 0)).toBe("0.00");
  });

  it("returns null for an invalid rate", () => {
    expect(previewCharge("", "MINUTE_BASED", 61)).toBeNull();
    expect(previewCharge("abc", "MINUTE_BASED", 61)).toBeNull();
    expect(previewCharge("1001", "MINUTE_BASED", 61)).toBeNull();
  });
});

describe("parseCallBilling", () => {
  const row = (value: unknown) => [{ key: CALL_BILLING_CONFIG_KEY, value }] as never;

  it("reads a stored config", () => {
    expect(
      parseCallBilling(
        row({ voice_rate: "1.25", voice_billing_mode: "SECOND_BASED", currency: "INR" }),
      ),
    ).toEqual({ voice_rate: "1.25", voice_billing_mode: "SECOND_BASED", currency: "INR" });
  });

  it("accepts a numeric rate and a lowercase currency", () => {
    expect(
      parseCallBilling(
        row({ voice_rate: 2.5, voice_billing_mode: "MINUTE_BASED", currency: "inr" }),
      )?.voice_rate,
    ).toBe("2.5");
  });

  it.each([
    ["no row", []],
    ["other keys only", [{ key: "is_obotaai_enabled", value: true }]],
    ["null value", row(null)],
    ["string value", row("1.25")],
    ["array value", row([1])],
    ["missing mode", row({ voice_rate: "1", currency: "INR" })],
    ["bad mode", row({ voice_rate: "1", voice_billing_mode: "x", currency: "INR" })],
    [
      "negative rate",
      row({ voice_rate: "-1", voice_billing_mode: "MINUTE_BASED", currency: "INR" }),
    ],
    [
      "too many decimals",
      row({ voice_rate: "1.00001", voice_billing_mode: "MINUTE_BASED", currency: "INR" }),
    ],
    ["over max", row({ voice_rate: "1001", voice_billing_mode: "MINUTE_BASED", currency: "INR" })],
    [
      "wrong currency",
      row({ voice_rate: "1", voice_billing_mode: "MINUTE_BASED", currency: "USD" }),
    ],
  ])("treats %s as not configured (never as 0)", (_name, configs) => {
    expect(parseCallBilling(configs as never)).toBeNull();
  });
});
