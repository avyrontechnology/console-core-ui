/** Partner-config domain contracts (mirror of console-core partner_config schemas).
 *
 * Deliberately a distinct, parallel type from UserConfig even though several
 * keys (is_talko_enabled, is_obotaai_enabled, ...) share the same string name
 * at both levels -- they're separate backend tables (PartnerConfig vs
 * UserConfig) and separate API routes; the login/token path ANDs the two.
 */

export type PartnerConfigValue = string | number | boolean | Record<string, unknown> | unknown[];

export interface PartnerConfig {
  id?: string | null;
  key?: string | null;
  value?: PartnerConfigValue | null;
  partner_id?: string | null;
  created_at?: number | null;
}

/** Every boolean toggle accepted by PATCH /partner-configs/{partner_id}
 *  (a curated subset of the backend's full PartnerConfigData -- same subset
 *  as USER_CONFIG_KEYS, minus is_super_admin which has no partner analog). */
export const PARTNER_CONFIG_KEYS = [
  "is_talko_enabled",
  "is_gsm_calling_enabled",
  "is_meeting_log_enabled",
  "can_view_contact",
  "can_view_organization",
  "is_obotaai_enabled",
  "enable_dialer",
  "can_view_products",
  "can_view_inventory",
  "can_view_payment_history",
  "can_view_report_management",
] as const;

export type PartnerConfigKey = (typeof PARTNER_CONFIG_KEYS)[number];

export type PartnerConfigFlags = Record<PartnerConfigKey, boolean>;
