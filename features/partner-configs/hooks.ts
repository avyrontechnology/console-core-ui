"use client";

import { useCallback, useEffect, useState } from "react";

import { partnerConfigsApi } from "./api";
import {
  PARTNER_CONFIG_KEYS,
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
  const [flags, setFlags] = useState<PartnerConfigFlags | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(partnerId));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!partnerId) return;
    setIsLoading(true);
    setError(null);
    try {
      setFlags(toFlags(await partnerConfigsApi.list(partnerId)));
    } catch (err) {
      setFlags(null);
      setError(toMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [partnerId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { flags, isLoading, error, refresh };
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
