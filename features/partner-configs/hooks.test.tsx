import { act, renderHook, waitFor } from "@testing-library/react";

import { toFlags, usePartnerConfigs, useSaveCallBilling } from "./hooks";
import { partnerConfigsApi } from "./api";
import { PARTNER_CONFIG_KEYS } from "@/types/partner-config";

jest.mock("./api", () => ({
  partnerConfigsApi: { list: jest.fn(), upsert: jest.fn(), setCallBilling: jest.fn() },
}));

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

describe("usePartnerConfigs billing", () => {
  const stored = {
    key: "obotaai_billing_config",
    value: { voice_rate: "1.25", voice_billing_mode: "MINUTE_BASED", currency: "INR" },
  };

  it("exposes the parsed billing config next to the flags", async () => {
    (partnerConfigsApi.list as jest.Mock).mockResolvedValue([
      { key: "is_obotaai_enabled", value: true },
      stored,
    ]);
    const { result } = renderHook(() => usePartnerConfigs("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.billing).toEqual(stored.value);
    expect(result.current.flags?.is_obotaai_enabled).toBe(true);
    expect("obotaai_billing_config" in (result.current.flags ?? {})).toBe(false);
  });

  it("billing is null when not configured", async () => {
    (partnerConfigsApi.list as jest.Mock).mockResolvedValue([]);
    const { result } = renderHook(() => usePartnerConfigs("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.billing).toBeNull();
    expect(result.current.flags).not.toBeNull();
  });

  it("silent refresh refetches without flipping isLoading", async () => {
    (partnerConfigsApi.list as jest.Mock).mockResolvedValueOnce([]).mockResolvedValueOnce([stored]);
    const { result } = renderHook(() => usePartnerConfigs("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const seen: boolean[] = [];
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.refresh(true);
      seen.push(result.current.isLoading);
    });
    await act(async () => {
      await pending;
    });
    expect(seen).toEqual([false]);
    expect(result.current.billing).toEqual(stored.value);
  });
});

describe("useSaveCallBilling", () => {
  const config = { voice_rate: "1", voice_billing_mode: "SECOND_BASED", currency: "INR" } as const;

  it("saves and tracks the saving flag", async () => {
    (partnerConfigsApi.setCallBilling as jest.Mock).mockResolvedValue({ key: "k" });
    const { result } = renderHook(() => useSaveCallBilling());
    await act(async () => {
      await result.current.save("p1", config);
    });
    expect(partnerConfigsApi.setCallBilling).toHaveBeenCalledWith("p1", config);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("surfaces the backend message and rethrows", async () => {
    (partnerConfigsApi.setCallBilling as jest.Mock).mockRejectedValue(
      new Error("Only platform users can change call billing configuration."),
    );
    const { result } = renderHook(() => useSaveCallBilling());
    await act(async () => {
      await expect(result.current.save("p1", config)).rejects.toThrow("platform users");
    });
    expect(result.current.error).toMatch(/platform users/);
    expect(result.current.isSaving).toBe(false);
  });
});
