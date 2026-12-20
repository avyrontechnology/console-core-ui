"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { partnerConfigsApi } from "./api";
import { parseCallBilling } from "./schema";
import {
  PARTNER_CONFIG_KEYS,
  type CallBillingConfig,
  type PartnerConfig,
  type PartnerConfigFlags,
} from "@/types/partner-config";

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed";
}

/** Flattens the key/value rows into the boolean flags; a missing row is off. */
export function toFlags(configs: PartnerConfig[]): PartnerConfigFlags {
  const flags = Object.fromEntries(
    PARTNER_CONFIG_KEYS.map((k) => [k, false]),
  ) as PartnerConfigFlags;
  for (const config of configs) {
    if (config.key && (PARTNER_CONFIG_KEYS as readonly string[]).includes(config.key)) {
      flags[config.key as keyof PartnerConfigFlags] = config.value === true;
    }
  }
  return flags;
}

export function usePartnerConfigs(partnerId: string | null) {
  const [configs, setConfigs] = useState<PartnerConfig[] | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(partnerId));
  const [error, setError] = useState<string | null>(null);

  /** `silent` refetches without flipping `isLoading`, so forms stay mounted (no flash, no lost state). */
  const refresh = useCallback(
    async (silent = false) => {
      if (!partnerId) return;
      if (!silent) setIsLoading(true);
      setError(null);
      try {
        setConfigs(await partnerConfigsApi.list(partnerId));
      } catch (err) {
        setConfigs(null);
        setError(toMessage(err));
      } finally {
        setIsLoading(false);
      }
    },
    [partnerId],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const flags = useMemo<PartnerConfigFlags | null>(
    () => (configs ? toFlags(configs) : null),
    [configs],
  );
  /** `null` = call billing not configured (or stored value unusable). */
  const billing = useMemo<CallBillingConfig | null>(
    () => (configs ? parseCallBilling(configs) : null),
    [configs],
  );

  return { flags, billing, isLoading, error, refresh };
}

export function useSavePartnerConfigs() {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(async (partnerId: string, changes: Partial<PartnerConfigFlags>) => {
    setIsSaving(true);
    setError(null);
    try {
      return await partnerConfigsApi.upsert(partnerId, changes);
    } catch (err) {
      setError(toMessage(err));
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return { save, isSaving, error };
}

export function useSaveCallBilling() {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(async (partnerId: string, config: CallBillingConfig) => {
    setIsSaving(true);
    setError(null);
    try {
      return await partnerConfigsApi.setCallBilling(partnerId, config);
    } catch (err) {
      setError(toMessage(err));
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return { save, isSaving, error };
}
