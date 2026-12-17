import { consoleApi } from "@/lib/console";
import { ENDPOINTS } from "@/lib/endpoints";
import type { ApiKey, RotateKeyInput, UpdateKeyInput } from "@/types/api-key";

/** All API-key HTTP calls, in one place. Scoped to a partner -- the
 * caller's own by default, or another partner when partnerId is given
 * (Super Admins only; enforced server-side). */
export const apiKeysApi = {
  current(partnerId?: string): Promise<ApiKey> {
    return consoleApi.get<ApiKey>(ENDPOINTS.API_KEY_GET(partnerId));
  },

  rotate(input?: RotateKeyInput, partnerId?: string): Promise<ApiKey> {
    return consoleApi.post<ApiKey>(ENDPOINTS.API_KEY_ROTATE(partnerId), input ?? {});
  },

  update(input: UpdateKeyInput, partnerId?: string): Promise<ApiKey> {
    return consoleApi.patch<ApiKey>(ENDPOINTS.API_KEY_UPDATE(partnerId), input);
  },

  /** Always acts on the caller's own partner -- the backend has no
   * partner_id override for this call. */
  inactivate(): Promise<ApiKey> {
    return consoleApi.put<ApiKey>(ENDPOINTS.API_KEY_INACTIVATE());
  },
};
