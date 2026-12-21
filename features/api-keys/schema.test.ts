import { createKeySchema, displayKey, expiryToEpochMs } from "./schema";

describe("createKeySchema", () => {
  const valid = {
    description: "relay",
    audiences: ["talko"],
    scopes: ["talko:get_leads"],
    expiry: "90",
  };

  it("accepts a valid key request", () => {
    expect(createKeySchema.safeParse(valid).success).toBe(true);
  });

  it("requires at least one product and one scope", () => {
    const result = createKeySchema.safeParse({ ...valid, audiences: [], scopes: [] });
    expect(result.success).toBe(false);
    const fields = result.success ? [] : result.error.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["audiences", "scopes"]));
  });

  it("rejects an unknown expiry and an overlong name", () => {
    expect(createKeySchema.safeParse({ ...valid, expiry: "7" }).success).toBe(false);
    expect(createKeySchema.safeParse({ ...valid, description: "x".repeat(121) }).success).toBe(
      false,
    );
  });
});

describe("expiryToEpochMs", () => {
  it("adds the preset days to now and returns null for never", () => {
    expect(expiryToEpochMs("30", 0)).toBe(30 * 86_400_000);
    expect(expiryToEpochMs("never", 0)).toBeNull();
  });
});

describe("displayKey", () => {
  it("shows only the prefix, never the full secret", () => {
    expect(displayKey({ key: "supersecretvalue", key_prefix: "ck_live_ab12" })).toBe(
      "ck_live_ab12…",
    );
    expect(displayKey({ key: "supersecretvalue", source: "engine" })).toBe("engine key");
    expect(displayKey({ key: "supersecretvalue" })).toBe("supe…");
  });
});
