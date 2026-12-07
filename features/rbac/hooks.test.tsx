import { act, renderHook, waitFor } from "@testing-library/react";

import { rbacApi } from "@/features/rbac/api";
import {
  useCreateRole,
  useDeleteRole,
  usePermissionList,
  usePermissionMatrix,
  useRole,
  useRoles,
  useSetRoleActionPermissions,
  useUpdateRole,
} from "@/features/rbac/hooks";

jest.mock("@/features/rbac/api", () => ({
  rbacApi: {
    roles: jest.fn(),
    roleById: jest.fn(),
    createRole: jest.fn(),
    updateRole: jest.fn(),
    deleteRole: jest.fn(),
    permissions: jest.fn(),
    matrix: jest.fn(),
    setRoleActionPermissions: jest.fn(),
  },
}));

const mocked = rbacApi as unknown as Record<string, jest.Mock>;

describe("rbac hooks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("useRoles loads list and captures errors", async () => {
    mocked.roles.mockResolvedValue([{ id: "1" }]);
    const { result } = renderHook(() => useRoles());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([{ id: "1" }]);

    mocked.roles.mockRejectedValueOnce(new Error("Roles unavailable"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("Roles unavailable");
    expect(result.current.data).toEqual([]);
  });

  it("useRole skips null id, refreshes, and captures errors", async () => {
    const nullHook = renderHook(() => useRole(null));
    expect(nullHook.result.current.data).toBeNull();
    expect(mocked.roleById).not.toHaveBeenCalled();
    await act(async () => {
      await nullHook.result.current.refresh();
    });
    expect(mocked.roleById).not.toHaveBeenCalled();

    mocked.roleById.mockResolvedValue({ id: "1", name: "Admin" });
    const { result, rerender } = renderHook(({ id }: { id: string | null }) => useRole(id), {
      initialProps: { id: "1" as string | null },
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ id: "1", name: "Admin" });

    mocked.roleById.mockResolvedValueOnce({ id: "1", name: "Admin Updated" });
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toEqual({ id: "1", name: "Admin Updated" });

    mocked.roleById.mockRejectedValueOnce("raw error");
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("Request failed");

    rerender({ id: null });
    expect(result.current.data).toBeNull();
  });

  it("usePermissionList loads, refreshes, and captures errors", async () => {
    mocked.permissions.mockResolvedValue([{ id: "p1", slug: "console:get_roles" }]);
    const { result } = renderHook(() => usePermissionList());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([{ id: "p1", slug: "console:get_roles" }]);

    mocked.permissions.mockRejectedValueOnce(new Error("Forbidden"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("Forbidden");
    expect(result.current.data).toEqual([]);
  });

  it("mutations round-trip and propagate errors", async () => {
    mocked.createRole.mockResolvedValue({ id: "9" });
    mocked.updateRole.mockResolvedValue({ id: "9" });
    mocked.deleteRole.mockResolvedValue(undefined);
    mocked.setRoleActionPermissions.mockResolvedValue({});

    const creator = renderHook(() => useCreateRole());
    let created: unknown;
    await act(async () => {
      created = await creator.result.current.create({
        name: "R",
        slug: "r",
        hierarchy: 4,
        description: "d",
      });
    });
    expect(created).toEqual({ id: "9" });

    mocked.createRole.mockRejectedValueOnce(new Error("Duplicate slug"));
    await act(async () => {
      await expect(
        creator.result.current.create({
          name: "R",
          slug: "r",
          hierarchy: 4,
          description: "d",
        }),
      ).rejects.toThrow("Duplicate slug");
    });
    expect(creator.result.current.error).toBe("Duplicate slug");

    const updater = renderHook(() => useUpdateRole());
    await act(async () => {
      await updater.result.current.update("9", { name: "R2" });
    });
    expect(mocked.updateRole).toHaveBeenCalledWith("9", { name: "R2" });

    mocked.updateRole.mockRejectedValueOnce(new Error("Update failed"));
    await act(async () => {
      await expect(updater.result.current.update("9", { name: "R2" })).rejects.toThrow(
        "Update failed",
      );
    });
    expect(updater.result.current.error).toBe("Update failed");

    const remover = renderHook(() => useDeleteRole());
    await act(async () => {
      await remover.result.current.remove("9");
    });
    expect(mocked.deleteRole).toHaveBeenCalledWith("9");

    mocked.deleteRole.mockRejectedValueOnce(new Error("In use"));
    await act(async () => {
      await expect(remover.result.current.remove("9")).rejects.toThrow("In use");
    });
    expect(remover.result.current.error).toBe("In use");

    const saver = renderHook(() => useSetRoleActionPermissions());
    await act(async () => {
      await saver.result.current.save("9", "p1", { "a:b": true });
    });
    expect(mocked.setRoleActionPermissions).toHaveBeenCalledWith("9", "p1", {
      "a:b": true,
    });

    mocked.setRoleActionPermissions.mockRejectedValueOnce(new Error("Matrix denied"));
    await act(async () => {
      await expect(saver.result.current.save("9", "p1", { "a:b": true })).rejects.toThrow(
        "Matrix denied",
      );
    });
    expect(saver.result.current.error).toBe("Matrix denied");
  });

  it("usePermissionMatrix refreshes and captures errors", async () => {
    mocked.matrix.mockResolvedValue({ default_role_permission: {} });
    const { result } = renderHook(() => usePermissionMatrix());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ default_role_permission: {} });

    mocked.matrix.mockResolvedValueOnce({ default_role_permission: { A: {} } });
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toEqual({ default_role_permission: { A: {} } });

    mocked.matrix.mockRejectedValueOnce(new Error("Matrix error"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("Matrix error");
    expect(result.current.data).toBeNull();
  });
});
