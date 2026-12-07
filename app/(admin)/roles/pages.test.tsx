import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import NewRolePage from "@/app/(admin)/roles/new/page";
import RoleDetailPage from "@/app/(admin)/roles/[id]/page";
import RolesPage from "@/app/(admin)/roles/page";
import MatrixPage from "@/app/(admin)/roles/matrix/page";
import {
  useCreateRole,
  useDeleteRole,
  usePermissionMatrix,
  useRole,
  useRoles,
  useSetRoleActionPermissions,
  useUpdateRole,
} from "@/features/rbac/hooks";

jest.mock("@/features/rbac/hooks", () => ({
  useCreateRole: jest.fn(),
  useDeleteRole: jest.fn(),
  usePermissionMatrix: jest.fn(),
  useRole: jest.fn(),
  useRoles: jest.fn(),
  useSetRoleActionPermissions: jest.fn(),
  useUpdateRole: jest.fn(),
}));

jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useParams: () => ({ id: "1" }),
}));

let mockPartnerId: string | null = "11111111-1111-1111-1111-111111111111";
jest.mock("next-auth/react", () => ({
  useSession: () => ({
    data: {
      partnerInfo: mockPartnerId
        ? { partner_id: mockPartnerId, partner_name: "Console Default" }
        : null,
    },
    status: "authenticated",
  }),
}));

const role = {
  id: "1",
  name: "Admin",
  slug: "admin",
  hierarchy: 1,
  description: "Workspace administrator",
  is_active: true,
  is_internal: true,
};

const sampleMatrix = {
  default_role_permission: {
    Admin: {
      User: {
        "console:get_all_users": {
          id: "p1",
          display_text: "Get All Users",
          is_default: true,
        },
        "console:delete_user": {
          id: "p2",
          display_text: "Delete User",
          is_default: false,
        },
      },
      Partner: {
        "console:get_all_partners": {
          id: "p3",
          display_text: "Get All Partners",
          is_default: true,
        },
      },
    },
    Viewer: {
      User: {
        "console:get_all_users": {
          id: "p1",
          display_text: "Get All Users",
          is_default: false,
        },
      },
    },
  },
};

describe("role pages", () => {
  const refreshRole = jest.fn().mockResolvedValue(undefined);
  const refreshMatrix = jest.fn().mockResolvedValue(undefined);
  const updateRole = jest.fn().mockResolvedValue(role);
  const removeRole = jest.fn().mockResolvedValue(undefined);
  const savePermissions = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    mockPartnerId = "11111111-1111-1111-1111-111111111111";
    (useRole as jest.Mock).mockReturnValue({
      data: role,
      isLoading: false,
      error: null,
      refresh: refreshRole,
    });
    (usePermissionMatrix as jest.Mock).mockReturnValue({
      data: sampleMatrix,
      isLoading: false,
      error: null,
      refresh: refreshMatrix,
    });
    (useUpdateRole as jest.Mock).mockReturnValue({
      update: updateRole,
      isSaving: false,
      error: null,
    });
    (useDeleteRole as jest.Mock).mockReturnValue({
      remove: removeRole,
      isSaving: false,
      error: null,
    });
    (useSetRoleActionPermissions as jest.Mock).mockReturnValue({
      save: savePermissions,
      isSaving: false,
      error: null,
    });
  });

  it("list renders rows", () => {
    (useRoles as jest.Mock).mockReturnValue({
      data: [role],
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });
    render(<RolesPage />);
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("new renders hierarchy guide and submits form", async () => {
    const u = userEvent.setup({ delay: null });
    const create = jest.fn().mockResolvedValue({ id: "9" });
    (useCreateRole as jest.Mock).mockReturnValue({
      create,
      isSaving: false,
      error: null,
    });
    render(<NewRolePage />);

    expect(screen.getByText(/role & hierarchy guide/i)).toBeInTheDocument();
    await u.type(screen.getByLabelText(/^name$/i), "Manager");
    await u.type(screen.getByLabelText(/slug/i), "manager");
    await u.type(screen.getByLabelText(/hierarchy/i), "4");
    await u.type(screen.getByLabelText(/description/i), "Manages");
    await u.click(screen.getByRole("button", { name: /create role/i }));

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ slug: "manager", hierarchy: 4 }));
    expect(mockPush).toHaveBeenCalledWith("/roles");
  });

  it("detail renders loading skeleton and error alert", () => {
    (useRole as jest.Mock).mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refresh: refreshRole,
    });
    const { unmount } = render(<RoleDetailPage />);
    expect(screen.getByRole("status", { name: /loading role details/i })).toBeInTheDocument();
    unmount();

    (useRole as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      error: "Role unavailable",
      refresh: refreshRole,
    });
    render(<RoleDetailPage />);
    expect(screen.getByText("Role unavailable")).toBeInTheDocument();
  });

  it("detail edits role metadata in place and refreshes", async () => {
    const u = userEvent.setup({ delay: null });
    render(<RoleDetailPage />);

    await u.clear(screen.getByLabelText(/^name$/i));
    await u.type(screen.getByLabelText(/^name$/i), "Admin Plus");
    await u.click(screen.getByRole("button", { name: /save changes/i }));

    expect(updateRole).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ name: "Admin Plus", slug: "admin", hierarchy: 1 }),
    );
    expect(refreshRole).toHaveBeenCalled();
    expect(screen.getByText("Role details saved.")).toBeInTheDocument();
  });

  it("detail discards and resets pending permission changes", async () => {
    const u = userEvent.setup({ delay: null });
    render(<RoleDetailPage />);

    const boxes = screen.getAllByRole("checkbox");
    expect(boxes[0]).toBeChecked();
    expect(screen.getByRole("button", { name: /save permissions/i })).toBeDisabled();

    await u.click(boxes[0]);
    expect(screen.getByText("1 unsaved change")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /discard/i }));
    expect(screen.queryByText("1 unsaved change")).not.toBeInTheDocument();

    await u.click(screen.getAllByRole("button", { name: /enable all/i })[0]);
    expect(screen.getByText("1 unsaved change")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /reset/i }));
    expect(screen.queryByText("1 unsaved change")).not.toBeInTheDocument();
  });

  it("detail toggles and saves permissions with matrix refresh", async () => {
    const u = userEvent.setup({ delay: null });
    render(<RoleDetailPage />);

    const boxes = screen.getAllByRole("checkbox");
    await u.click(boxes[0]);
    await u.click(screen.getByRole("button", { name: /save permissions/i }));
    expect(savePermissions).toHaveBeenCalledWith("1", "11111111-1111-1111-1111-111111111111", {
      "console:get_all_users": false,
    });
    expect(refreshMatrix).toHaveBeenCalled();
    expect(screen.getByText("Permissions updated.")).toBeInTheDocument();
  });

  it("detail filters permissions by search and category", async () => {
    const u = userEvent.setup({ delay: null });
    render(<RoleDetailPage />);

    await u.type(screen.getByLabelText(/filter permissions/i), "partners");
    expect(screen.getByText("console:get_all_partners")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /clear permission search/i }));

    await u.selectOptions(screen.getByLabelText(/filter by category/i), "Partner");
    expect(screen.getByText("console:get_all_partners")).toBeInTheDocument();
    expect(screen.queryByText("console:get_all_users")).not.toBeInTheDocument();
  });

  it("detail shows missing partner warning and deletes after AlertDialog confirmation", async () => {
    const u = userEvent.setup({ delay: null });
    mockPartnerId = null;
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<RoleDetailPage />);
    expect(screen.getByText(/partner context missing/i)).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: /copy role id/i }));
    expect(writeText).toHaveBeenCalledWith("1");

    await u.click(screen.getByRole("button", { name: /^delete$/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(/this action cannot be undone/i)).toBeInTheDocument();
    await u.click(within(dialog).getByRole("button", { name: /^delete$/i }));
    expect(removeRole).toHaveBeenCalledWith("1");
    expect(mockPush).toHaveBeenCalledWith("/roles");
  });

  it("matrix page renders Comparison Grid and filters by search, category, and role", async () => {
    const u = userEvent.setup({ delay: null });
    render(<MatrixPage />);

    expect(screen.getByText("Permission matrix")).toBeInTheDocument();
    expect(screen.getByText("Roles in Matrix")).toBeInTheDocument();
    expect(screen.getByText("console:get_all_users")).toBeInTheDocument();
    expect(screen.getAllByText("Granted").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Denied").length).toBeGreaterThanOrEqual(1);

    await u.type(screen.getByLabelText(/search permissions/i), "partners");
    expect(screen.getByText("console:get_all_partners")).toBeInTheDocument();
    expect(screen.queryByText("console:delete_user")).not.toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: /clear search/i }));
    await u.selectOptions(screen.getByLabelText(/filter by category/i), "Partner");
    expect(screen.getByText("console:get_all_partners")).toBeInTheDocument();
    await u.selectOptions(screen.getByLabelText(/filter by category/i), "");

    await u.selectOptions(screen.getByLabelText(/filter by role/i), "Viewer");
    expect(screen.getByText("console:get_all_users")).toBeInTheDocument();
  });

  it("matrix page handles empty filter state, By Role tab, and refresh", async () => {
    const u = userEvent.setup({ delay: null });
    render(<MatrixPage />);

    await u.type(screen.getByLabelText(/search permissions/i), "nope");
    expect(screen.getByText("No matching permissions")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /clear filters/i }));

    await u.click(screen.getByRole("tab", { name: /by role/i }));
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThanOrEqual(3);

    await u.click(screen.getByRole("button", { name: /refresh/i }));
    expect(refreshMatrix).toHaveBeenCalled();
  });

  it("matrix page renders loading state and error alert with retry", async () => {
    const u = userEvent.setup({ delay: null });
    (usePermissionMatrix as jest.Mock).mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refresh: refreshMatrix,
    });
    const { unmount } = render(<MatrixPage />);
    expect(screen.getByRole("status", { name: /loading matrix/i })).toBeInTheDocument();
    unmount();

    (usePermissionMatrix as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      error: "Matrix failed",
      refresh: refreshMatrix,
    });
    render(<MatrixPage />);

    expect(screen.getByText("Matrix failed")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect(refreshMatrix).toHaveBeenCalled();
  });
});
