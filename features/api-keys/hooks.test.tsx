import { act, renderHook, waitFor } from "@testing-library/react";

import { apiKeysApi } from "@/features/api-keys/api";
import {
  useApiKey,
  useApiKeys,
  useCreateApiKey,
  useInactivateKey,
  useRevokeApiKey,
  useRotateKey,
  useUpdateKey,
} from "@/features/api-keys/hooks";
import { ApiError } from "@/lib/api-client";

jest.mock("@/features/api-keys/api", () => ({
  apiKeysApi: {
    current: jest.fn(),
    rotate: jest.fn(),
    update: jest.fn(),
    inactivate: jest.fn(),
    list: jest.fn(),
    create: jest.fn(),
    revoke: jest.fn(),
  },
}));

const mocked = apiKeysApi as unknown as Record<string, jest.Mock>;

describe("api-keys hooks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("useApiKey loads and refreshes", async () => {
    mocked.current.mockResolvedValue({ id: "1" });
    const { result } = renderHook(() => useApiKey());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ id: "1" });
    mocked.current.mockResolvedValue({ id: "2" });
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toEqual({ id: "2" });
  });

  it("mutations round-trip", async () => {
    mocked.rotate.mockResolvedValue({ id: "2" });
    mocked.update.mockResolvedValue({ id: "2" });
    mocked.inactivate.mockResolvedValue({ id: "2" });

    const rotator = renderHook(() => useRotateKey());
    let rotated: unknown;
    await act(async () => {
      rotated = await rotator.result.current.rotate({ scopes: [] });
    });
    expect(rotated).toEqual({ id: "2" });

    const updater = renderHook(() => useUpdateKey());
    await act(async () => {
      await updater.result.current.update({ scopes: [] });
    });
    expect(mocked.update).toHaveBeenCalledWith({ scopes: [] }, undefined);

    const killer = renderHook(() => useInactivateKey());
    await act(async () => {
      await killer.result.current.inactivate();
    });
    expect(mocked.inactivate).toHaveBeenCalled();
  });

  it("surfaces errors", async () => {
    mocked.current.mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useApiKey());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("down");
    expect(result.current.notFound).toBe(false);
  });

  it("flags a 404 as notFound instead of a generic error", async () => {
    mocked.current.mockRejectedValue(new ApiError("not found", 404));
    const { result } = renderHook(() => useApiKey());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.notFound).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it("useApiKeys lists keys and surfaces failures", async () => {
    mocked.list.mockResolvedValue([{ id: "k1" }]);
    const { result } = renderHook(() => useApiKeys("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([{ id: "k1" }]);
    expect(mocked.list).toHaveBeenCalledWith("p1");

    mocked.list.mockRejectedValue(new Error("boom"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("boom");
    expect(result.current.data).toBeNull();
  });

  it("useCreateApiKey returns the created key and records errors", async () => {
    mocked.create.mockResolvedValue({ id: "k1", key: "ck_live_x" });
    const { result } = renderHook(() => useCreateApiKey("p1"));
    let created: unknown;
    await act(async () => {
      created = await result.current.create({ scopes: ["talko:a"], audiences: ["talko"] });
    });
    expect(created).toEqual({ id: "k1", key: "ck_live_x" });
    expect(mocked.create).toHaveBeenCalledWith({ scopes: ["talko:a"], audiences: ["talko"] }, "p1");

    mocked.create.mockRejectedValue(new Error("nope"));
    await act(async () => {
      await expect(result.current.create({ scopes: [], audiences: [] })).rejects.toThrow("nope");
    });
    expect(result.current.error).toBe("nope");
  });

  it("useRevokeApiKey revokes by id", async () => {
    mocked.revoke.mockResolvedValue({ id: "k1" });
    const { result } = renderHook(() => useRevokeApiKey("p1"));
    await act(async () => {
      await result.current.revoke("k1");
    });
    expect(mocked.revoke).toHaveBeenCalledWith("k1", "p1");
    expect(result.current.error).toBeNull();
  });
});
