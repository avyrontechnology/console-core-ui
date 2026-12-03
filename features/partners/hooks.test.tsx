import { act, renderHook, waitFor } from "@testing-library/react";

import { partnersApi } from "@/features/partners/api";
import {
  useCreatePartner,
  useDeletePartner,
  usePartner,
  usePartners,
  useTogglePartnerActivation,
  useUpdatePartner,
} from "@/features/partners/hooks";

jest.mock("@/features/partners/api", () => ({
  partnersApi: {
    list: jest.fn(),
    getById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    toggleActivation: jest.fn(),
  },
}));

const mocked = partnersApi as unknown as Record<string, jest.Mock>;

describe("partners hooks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("usePartners loads list and forwards optional filter params", async () => {
    mocked.list.mockResolvedValue({
      total_count: 1,
      limit: 20,
      offset: 0,
      partners_data: [{ id: "1", name: "Acme", company_legal_name: "Acme Corp" }],
    });
    const { result } = renderHook(() => usePartners());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mocked.list).toHaveBeenCalledWith(undefined);
    expect(result.current.partners).toHaveLength(1);
    expect(result.current.totalCount).toBe(1);

    const filtered = renderHook(() => usePartners({ limit: 10, offset: 0, is_active: true }));
    await waitFor(() => expect(filtered.result.current.isLoading).toBe(false));
    expect(mocked.list).toHaveBeenCalledWith({ limit: 10, offset: 0, is_active: true });
  });

  it("usePartners surfaces errors", async () => {
    mocked.list.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => usePartners());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("boom");
    expect(result.current.partners).toEqual([]);
  });

  it("usePartner skips null id, fetches by id, supports refresh, and surfaces errors", async () => {
    const nullHook = renderHook(() => usePartner(null));
    expect(nullHook.result.current.data).toBeNull();
    expect(mocked.getById).not.toHaveBeenCalled();

    await act(async () => {
      await nullHook.result.current.refresh();
    });
    expect(mocked.getById).not.toHaveBeenCalled();

    mocked.getById.mockResolvedValue({ id: "p1", name: "Acme" });
    const { result } = renderHook(() => usePartner("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ id: "p1", name: "Acme" });

    mocked.getById.mockResolvedValue({ id: "p1", name: "Acme v2" });
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toEqual({ id: "p1", name: "Acme v2" });

    mocked.getById.mockRejectedValue(new Error("Missing"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("Missing");
  });

  it("mutations round-trip and propagate errors", async () => {
    mocked.create.mockResolvedValue({ id: "9" });
    mocked.update.mockResolvedValue({ id: "9", name: "B" });
    mocked.remove.mockResolvedValue(undefined);
    mocked.toggleActivation.mockResolvedValue({ id: "9", is_active: false });

    const creator = renderHook(() => useCreatePartner());
    let created: unknown;
    await act(async () => {
      created = await creator.result.current.create({
        name: "Acme",
        company_legal_name: "Acme Corp",
      });
    });
    expect(created).toEqual({ id: "9" });

    const updater = renderHook(() => useUpdatePartner());
    let updated: unknown;
    await act(async () => {
      updated = await updater.result.current.update("9", { name: "B" });
    });
    expect(updated).toEqual({ id: "9", name: "B" });

    const remover = renderHook(() => useDeletePartner());
    await act(async () => {
      await remover.result.current.remove("9");
    });
    expect(mocked.remove).toHaveBeenCalledWith("9");

    const toggler = renderHook(() => useTogglePartnerActivation());
    let toggled: unknown;
    await act(async () => {
      toggled = await toggler.result.current.toggle("9", false);
    });
    expect(toggled).toEqual({ id: "9", is_active: false });

    mocked.update.mockRejectedValue(new Error("Update failed"));
    await act(async () => {
      await expect(updater.result.current.update("9", { name: "Bad" })).rejects.toThrow(
        "Update failed",
      );
    });
    expect(updater.result.current.error).toBe("Update failed");
  });
});
