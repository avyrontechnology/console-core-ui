import { consoleApi } from "@/lib/console";
import { ENDPOINTS } from "@/lib/endpoints";
import type { PartnerConfig, PartnerConfigFlags } from "@/types/partner-config";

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
};
