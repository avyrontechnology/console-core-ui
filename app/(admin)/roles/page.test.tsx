import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import RolesPage from "@/app/(admin)/roles/page";
import { useDeleteRole, useRoles } from "@/features/rbac/hooks";
import type { Role } from "@/types/rbac";

jest.mock("@/features/rbac/hooks", () => ({
  useRoles: jest.fn(),
  useDeleteRole: jest.fn(),
}));

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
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

const mockedUseRoles = useRoles as jest.Mock;
const mockedUseDeleteRole = useDeleteRole as jest.Mock;

const sampleRoles: Role[] = [
  {
    id: "r-maintainer",
    name: "Maintainer",
    slug: "maintainer",
    hierarchy: 3,
    description: "Maintains partners",
    is_active: true,
    is_internal: false,
  },
  {
    id: "r-system",
    name: "System Admin",
    slug: "system_admin",
    hierarchy: -1,
    description: "Internal system root",
    is_active: true,
    is_internal: true,
  },
  {
    id: "r-legacy",
    name: "Legacy Viewer",
    slug: "legacy_viewer",
    hierarchy: 9,
    description: "Archived viewer",
    is_active: false,
    is_internal: false,
  },
];

function makeManyRoles(count: number): Role[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `r-${idx + 1}`,
    name: `Role ${idx + 1}`,
    slug: `role_${idx + 1}`,
    hierarchy: idx + 1,
    description: `Role ${idx + 1} description`,
    is_active: idx % 2 === 0,
    is_internal: idx % 3 === 0,
  }));
}

describe("RolesPage", () => {
  const refresh = jest.fn().mockResolvedValue(undefined);
  const remove = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseDeleteRole.mockReturnValue({ remove, isSaving: false, error: null });
  });

  it("renders KPI summary, hierarchy-sorted table, and bounded pagination", () => {
    mockedUseRoles.mockReturnValue({
      data: sampleRoles,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<RolesPage />);

    expect(screen.getByText("3 roles in this workspace")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–3 of 3 roles")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();

    const rows = screen.getAllByRole("row");
    expect(rows[1]).toHaveTextContent("System Admin");
    expect(rows[2]).toHaveTextContent("Maintainer");
    expect(rows[3]).toHaveTextContent("Legacy Viewer");
  });

  it("renders loading and error states with retry", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseRoles.mockReturnValue({
      data: [],
      isLoading: true,
      error: null,
      refresh,
    });
    const { unmount } = render(<RolesPage />);
    expect(screen.getByText(/loading roles/i)).toBeInTheDocument();
    unmount();

    mockedUseRoles.mockReturnValue({
      data: [],
      isLoading: false,
      error: "RBAC service unavailable",
      refresh,
    });
    render(<RolesPage />);
    expect(screen.getByText("RBAC service unavailable")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(refresh).toHaveBeenCalled();
  });

  it("filters by status and scope", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseRoles.mockReturnValue({
      data: sampleRoles,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<RolesPage />);

    await user.click(screen.getByRole("button", { name: "Inactive" }));
    expect(screen.getByText("Legacy Viewer")).toBeInTheDocument();
    expect(screen.queryByText("System Admin")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(screen.getByText("System Admin")).toBeInTheDocument();
    expect(screen.queryByText("Legacy Viewer")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter by scope/i), "internal");
    expect(screen.getByText("System Admin")).toBeInTheDocument();
    expect(screen.queryByText("Maintainer")).not.toBeInTheDocument();
  });

  it("searches roles, clears filters, and shows empty CTA when zero roles exist", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseRoles.mockReturnValue({
      data: sampleRoles,
      isLoading: false,
      error: null,
      refresh,
    });
    const { unmount } = render(<RolesPage />);

    await user.type(screen.getByLabelText(/search roles/i), "maint");
    expect(screen.getByText("Maintainer")).toBeInTheDocument();
    expect(screen.queryByText("System Admin")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear search/i }));
    expect(screen.getByText("System Admin")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search roles/i), "nope");
    expect(screen.getByText("No matching roles")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByText("System Admin")).toBeInTheDocument();
    unmount();

    mockedUseRoles.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refresh,
    });
    render(<RolesPage />);
    expect(screen.getByText("No roles found")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /new role/i })).toHaveLength(2);
  });

  it("supports pagination and rows-per-page selection", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseRoles.mockReturnValue({
      data: makeManyRoles(11),
      isLoading: false,
      error: null,
      refresh,
    });
    render(<RolesPage />);

    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/rows per page/i), "10");
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–10 of 11 roles")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByText("Role 11")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /previous/i }));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("handles refresh and view navigation", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseRoles.mockReturnValue({
      data: [sampleRoles[0]],
      isLoading: false,
      error: null,
      refresh,
    });
    render(<RolesPage />);

    await user.click(screen.getByRole("button", { name: /refresh/i }));
    expect(refresh).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /view/i }));
    expect(mockPush).toHaveBeenCalledWith("/roles/r-maintainer");
  });

  it("handles AlertDialog delete confirmation and error feedback", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseRoles.mockReturnValue({
      data: [sampleRoles[0]],
      isLoading: false,
      error: null,
      refresh,
    });
    render(<RolesPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Maintainer" }));
    await user.click(screen.getByRole("menuitem", { name: /delete role/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(/this action cannot be undone/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /^delete$/i }));
    expect(remove).toHaveBeenCalledWith("r-maintainer");

    remove.mockRejectedValueOnce(new Error("Role assigned to users"));
    await user.click(screen.getByRole("button", { name: "Actions for Maintainer" }));
    await user.click(screen.getByRole("menuitem", { name: /delete role/i }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: /^delete$/i }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Role assigned to users");
  });
});
