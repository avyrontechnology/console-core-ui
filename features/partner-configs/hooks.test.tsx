import { renderHook, waitFor } from "@testing-library/react";

import { toFlags, usePartnerConfigs } from "./hooks";
import { partnerConfigsApi } from "./api";
import { PARTNER_CONFIG_KEYS } from "@/types/partner-config";

jest.mock("./api", () => ({ partnerConfigsApi: { list: jest.fn(), upsert: jest.fn() } }));

describe("toFlags", () => {
  it("defaults every curated key to off when rows are missing", () => {
    const flags = toFlags([]);
    expect(Object.keys(flags)).toHaveLength(PARTNER_CONFIG_KEYS.length);
    expect(Object.values(flags).every((v) => v === false)).toBe(true);
  });

  it("reads boolean rows and ignores unknown or non-true values", () => {
    const flags = toFlags([
      { key: "is_obotaai_enabled", value: true },
      { key: "is_talko_enabled", value: "true" },
      { key: "subscription_mode", value: "self_served" },
    ]);
    expect(flags.is_obotaai_enabled).toBe(true);
    expect(flags.is_talko_enabled).toBe(false);
    expect("subscription_mode" in flags).toBe(false);
  });
});

describe("usePartnerConfigs", () => {
  it("loads flags for the partner", async () => {
    (partnerConfigsApi.list as jest.Mock).mockResolvedValue([
      { key: "is_obotaai_enabled", value: true },
    ]);
    const { result } = renderHook(() => usePartnerConfigs("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(partnerConfigsApi.list).toHaveBeenCalledWith("p1");
    expect(result.current.flags?.is_obotaai_enabled).toBe(true);
  });

  it("exposes the error when loading fails", async () => {
    (partnerConfigsApi.list as jest.Mock).mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => usePartnerConfigs("p1"));
    await waitFor(() => expect(result.current.error).toBe("boom"));
    expect(result.current.flags).toBeNull();
  });
});
