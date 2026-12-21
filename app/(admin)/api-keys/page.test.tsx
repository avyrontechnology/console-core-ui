import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ApiKeysPage from "@/app/(admin)/api-keys/page";
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from "@/features/api-keys/hooks";
import { usePartners } from "@/features/partners/hooks";
import { usePermissionList } from "@/features/rbac/hooks";
import { usePermissions } from "@/hooks/usePermissions";

jest.mock("@/features/api-keys/hooks", () => ({
  useApiKeys: jest.fn(),
  useCreateApiKey: jest.fn(),
  useRevokeApiKey: jest.fn(),
}));
jest.mock("@/features/partners/hooks", () => ({ usePartners: jest.fn() }));
jest.mock("@/features/rbac/hooks", () => ({ usePermissionList: jest.fn() }));
jest.mock("@/hooks/usePermissions", () => ({ usePermissions: jest.fn() }));
jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const key = {
  id: "k1",
  key: "h:x",
  key_prefix: "ck_live_ab12",
  description: "Talko relay",
  is_active: true,
  partner_id: "p1",
  audiences: ["talko"],
  scopes: ["talko:get_leads"],
  source: "console" as const,
};

function setup(
  opts: {
    keys?: unknown[] | null;
    loading?: boolean;
    error?: string | null;
    perms?: string[];
  } = {},
) {
  const refresh = jest.fn().mockResolvedValue(undefined);
  const create = jest.fn().mockResolvedValue({ ...key, key: "ck_live_secretvalue" });
  const revoke = jest.fn().mockResolvedValue(key);
  (usePartners as jest.Mock).mockReturnValue({ partners: [{ id: "p1", name: "Acme" }] });
  (usePermissions as jest.Mock).mockReturnValue({
    permissions: opts.perms ?? ["console:create_api_key", "console:revoke_api_key"],
  });
  (usePermissionList as jest.Mock).mockReturnValue({
    data: [{ id: "1", title: "t", slug: "talko:get_leads", is_active: true }],
  });
  (useApiKeys as jest.Mock).mockReturnValue({
    data: opts.keys === undefined ? [key] : opts.keys,
    isLoading: opts.loading ?? false,
    error: opts.error ?? null,
    refresh,
  });
  (useCreateApiKey as jest.Mock).mockReturnValue({ create, isSaving: false, error: null });
  (useRevokeApiKey as jest.Mock).mockReturnValue({ revoke, isSaving: false, error: null });
  render(<ApiKeysPage />);
  return { refresh, create, revoke };
}

describe("API keys page", () => {
  it("renders the key list", () => {
    setup();
    expect(screen.getByText("Talko relay")).toBeInTheDocument();
    expect(screen.getByText("ck_live_ab12…")).toBeInTheDocument();
  });

  it("shows an empty state and a loading state", () => {
    setup({ keys: [] });
    expect(screen.getByText("No API keys yet")).toBeInTheDocument();
  });

  it("shows skeletons while loading", () => {
    setup({ loading: true, keys: null });
    expect(screen.getByLabelText("Loading keys")).toBeInTheDocument();
  });

  it("shows a load error", () => {
    setup({ error: "Request failed", keys: null });
    expect(screen.getByText("Request failed")).toBeInTheDocument();
  });

  it("disables New key and Revoke without permission", () => {
    setup({ perms: [] });
    expect(screen.getByRole("button", { name: /New key/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Revoke" })).toBeDisabled();
  });

  it("creates a key, shows the secret once, and refreshes the list", async () => {
    const { create, refresh } = setup();
    await userEvent.click(screen.getByRole("button", { name: /New key/ }));
    await userEvent.click(screen.getByLabelText("Talko"));
    await userEvent.click(screen.getByLabelText("talko:get_leads"));
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(await screen.findByLabelText("New API key")).toHaveValue("ck_live_secretvalue");
    expect(refresh).toHaveBeenCalled();
  });

  it("revokes only after confirmation", async () => {
    const { revoke, refresh } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Revoke" }));
    expect(revoke).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("button", { name: "Revoke key" }));
    await waitFor(() => expect(revoke).toHaveBeenCalledWith("k1"));
    expect(refresh).toHaveBeenCalled();
  });
});
