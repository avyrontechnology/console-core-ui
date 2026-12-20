import { consoleApi } from "@/lib/console";
import { ENDPOINTS } from "@/lib/endpoints";
import type { CallBillingConfig, PartnerConfig, PartnerConfigFlags } from "@/types/partner-config";

/** All partner-config HTTP calls, in one place. */
export const partnerConfigsApi = {
  list(partnerId: string): Promise<PartnerConfig[]> {
    return consoleApi.get<PartnerConfig[]>(ENDPOINTS.PARTNER_CONFIGS(partnerId));
  },

  upsert(partnerId: string, flags: Partial<PartnerConfigFlags>) {
    return consoleApi.patch<PartnerConfig[], Partial<PartnerConfigFlags>>(
      ENDPOINTS.PARTNER_CONFIG_UPSERT(partnerId),
      flags,
    );
  },

  /** Platform (internal) users only -- the backend answers 401 to anyone else. */
  setCallBilling(partnerId: string, config: CallBillingConfig) {
    return consoleApi.put<PartnerConfig, CallBillingConfig>(
      ENDPOINTS.PARTNER_CONFIG_BILLING(partnerId),
      config,
    );
  },
};
