import { consoleApi } from "@/lib/console";
import { ENDPOINTS } from "@/lib/endpoints";
import { partnerConfigsApi } from "./api";

jest.mock("@/lib/console", () => ({
  consoleApi: { get: jest.fn(), patch: jest.fn(), put: jest.fn() },
}));

beforeEach(() => jest.clearAllMocks());

describe("partnerConfigsApi", () => {
  it("lists a partner's configs", async () => {
    (consoleApi.get as jest.Mock).mockResolvedValue([{ key: "is_talko_enabled", value: true }]);
    await expect(partnerConfigsApi.list("p1")).resolves.toHaveLength(1);
    expect(consoleApi.get).toHaveBeenCalledWith(ENDPOINTS.PARTNER_CONFIGS("p1"));
  });

  it("patches only the given flags", async () => {
    await partnerConfigsApi.upsert("p1", { is_obotaai_enabled: true });
    expect(consoleApi.patch).toHaveBeenCalledWith(ENDPOINTS.PARTNER_CONFIG_UPSERT("p1"), {
      is_obotaai_enabled: true,
    });
  });

  it("PUTs the call billing config to the dedicated billing endpoint", async () => {
    const config = {
      voice_rate: "1.25",
      voice_billing_mode: "MINUTE_BASED",
      currency: "INR",
    } as const;
    await partnerConfigsApi.setCallBilling("p1", config);
    expect(consoleApi.put).toHaveBeenCalledWith(ENDPOINTS.PARTNER_CONFIG_BILLING("p1"), config);
    expect(ENDPOINTS.PARTNER_CONFIG_BILLING("p1")).toMatch(/\/partner-configs\/p1\/billing$/);
  });
});
