"use client";

import { useCallback, useEffect, useState } from "react";

import { apiKeysApi } from "./api";
import { ApiError } from "@/lib/api-client";
import type { ApiKey, RotateKeyInput, UpdateKeyInput } from "@/types/api-key";

interface AsyncState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  notFound: boolean;
}

const idle = <T>(data: T | null = null): AsyncState<T> => ({
  data,
  isLoading: false,
  error: null,
  notFound: false,
});

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed";
}

interface MutationState {
  isSaving: boolean;
  error: string | null;
}

const idleMutation: MutationState = { isSaving: false, error: null };

export function useApiKey(partnerId?: string) {
  const [state, setState] = useState<AsyncState<ApiKey>>(idle());

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, isLoading: true, error: null, notFound: false }));
    try {
      const data = await apiKeysApi.current(partnerId);
      setState({ data, isLoading: false, error: null, notFound: false });
    } catch (error) {
      const notFound = error instanceof ApiError && error.status === 404;
      setState({
        data: null,
        isLoading: false,
        error: notFound ? null : toMessage(error),
        notFound,
      });
    }
  }, [partnerId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...state, refresh };
}

export function useRotateKey(partnerId?: string) {
  const [state, setState] = useState<MutationState>(idleMutation);

  const rotate = useCallback(
    async (input?: RotateKeyInput): Promise<ApiKey> => {
      setState({ isSaving: true, error: null });
      try {
        const key = await apiKeysApi.rotate(input, partnerId);
        setState({ isSaving: false, error: null });
        return key;
      } catch (error) {
        setState({ isSaving: false, error: toMessage(error) });
        throw error;
      }
    },
    [partnerId],
  );

  return { ...state, rotate };
}

export function useUpdateKey(partnerId?: string) {
  const [state, setState] = useState<MutationState>(idleMutation);

  const update = useCallback(
    async (input: UpdateKeyInput): Promise<ApiKey> => {
      setState({ isSaving: true, error: null });
      try {
        const key = await apiKeysApi.update(input, partnerId);
        setState({ isSaving: false, error: null });
        return key;
      } catch (error) {
        setState({ isSaving: false, error: toMessage(error) });
        throw error;
      }
    },
    [partnerId],
  );

  return { ...state, update };
}

export function useInactivateKey() {
  const [state, setState] = useState<MutationState>(idleMutation);

  const inactivate = useCallback(async (): Promise<ApiKey> => {
    setState({ isSaving: true, error: null });
    try {
      const key = await apiKeysApi.inactivate();
      setState({ isSaving: false, error: null });
      return key;
    } catch (error) {
      setState({ isSaving: false, error: toMessage(error) });
      throw error;
    }
  }, []);

  return { ...state, inactivate };
}
