import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PermissionMatrix } from "@/features/rbac/components/PermissionMatrix";
import { RoleForm } from "@/features/rbac/components/RoleForm";
import { RoleTable } from "@/features/rbac/components/RoleTable";
import type { PermissionMatrix as Matrix, Role } from "@/types/rbac";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const roles: Role[] = [
  {
    id: "1",
    name: "System Admin",
    slug: "system_admin",
    hierarchy: -1,
    description: "Platform root administrator",
    is_active: true,
    is_internal: true,
  },
  {
    id: "2",
    name: "Super Admin",
    slug: "superadmin",
    hierarchy: 0,
    description: "Organization owner",
    is_active: true,
    is_internal: false,
  },
  {
    id: "3",
    name: "Viewer",
    slug: "viewer",
    hierarchy: null,
    description: null,
    is_active: false,
    is_internal: null,
  },
];

const matrix: Matrix = {
  Admin: {
    User: {
      "console:get_all_users": {
        id: "p1",
        display_text: "Get All Users (User)",
        description: "List workspace users",
        is_default: true,
      },
      "console:delete_user": {
        id: "p2",
        display_text: "Delete User (User)",
        is_default: false,
      },
    },
  },
};

describe("RoleTable", () => {
  it("renders rows with avatars, hierarchy hints, scope badges, and empty/loading states", () => {
    const { unmount } = render(<RoleTable roles={roles} />);
    expect(screen.getByText("System Admin")).toBeInTheDocument();
    expect(screen.getAllByText("SA")).toHaveLength(2);
    expect(screen.getByText("system_admin")).toBeInTheDocument();
    expect(screen.getByText("-1")).toBeInTheDocument();
    expect(screen.getByText("System")).toBeInTheDocument();
    expect(screen.getByText("Root")).toBeInTheDocument();
    expect(screen.getByText("Standard")).toBeInTheDocument();
    expect(screen.getAllByText("Internal").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Active")).toHaveLength(2);
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    unmount();

    render(<RoleTable roles={[]} isLoading />);
    expect(screen.getByRole("status", { name: /loading table data/i })).toBeInTheDocument();
    unmount();

    render(
      <RoleTable roles={[]} emptyText="No roles found" emptyDescription="Create a role to start" />,
    );
    expect(screen.getByText(/no roles found/i)).toBeInTheDocument();
    expect(screen.getByText("Create a role to start")).toBeInTheDocument();
  });

  it("handles row click and View button", async () => {
    const user = userEvent.setup({ delay: null });
    const onSelect = jest.fn();

    render(<RoleTable roles={[roles[0]]} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: /view/i }));
    expect(onSelect).toHaveBeenCalledWith(roles[0]);

    await user.click(screen.getByText("System Admin"));
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("handles clipboard copies and Delete menu item", async () => {
    const user = userEvent.setup({ delay: null });
    const onDelete = jest.fn();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<RoleTable roles={[roles[0]]} onDelete={onDelete} />);

    await user.click(screen.getByRole("button", { name: "Actions for System Admin" }));
    await user.click(screen.getByRole("menuitem", { name: /copy role id/i }));
    expect(writeText).toHaveBeenCalledWith("1");

    await user.click(screen.getByRole("button", { name: "Actions for System Admin" }));
    await user.click(screen.getByRole("menuitem", { name: /copy slug/i }));
    expect(writeText).toHaveBeenCalledWith("system_admin");

    await user.click(screen.getByRole("button", { name: "Actions for System Admin" }));
    await user.click(screen.getByRole("menuitem", { name: /delete role/i }));
    expect(onDelete).toHaveBeenCalledWith(roles[0]);
  });
});

describe("RoleForm", () => {
  it("validates required fields including blank hierarchy before submit", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn();
    render(<RoleForm onSubmit={onSubmit} isSaving={false} serverError={null} />);

    await user.click(screen.getByRole("button", { name: /create role/i }));
    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(screen.getByText("Slug is required")).toBeInTheDocument();
    expect(screen.getByText("Hierarchy is required")).toBeInTheDocument();
    expect(screen.getByText("Description is required")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits valid create values with is_internal toggle and cancel link", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <RoleForm onSubmit={onSubmit} isSaving={false} serverError={null} cancelHref="/roles" />,
    );
    expect(screen.getByRole("link", { name: /cancel/i })).toHaveAttribute("href", "/roles");

    await user.type(screen.getByLabelText(/^name/i), "Manager");
    await user.type(screen.getByLabelText(/slug/i), "manager");
    await user.type(screen.getByLabelText(/hierarchy/i), "4");
    await user.type(screen.getByLabelText(/description/i), "Manages things");
    await user.click(screen.getByRole("switch", { name: /internal role/i }));
    await user.click(screen.getByRole("button", { name: /create role/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Manager",
      slug: "manager",
      hierarchy: 4,
      description: "Manages things",
      is_internal: true,
    });
  });

  it("supports edit mode, success alert, server error, and saving state", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <RoleForm
        mode="edit"
        initialRole={roles[0]}
        onSubmit={onSubmit}
        isSaving={false}
        serverError={null}
        successMessage="Role details saved."
      />,
    );

    expect(screen.queryByRole("switch", { name: /internal role/i })).not.toBeInTheDocument();
    expect(screen.getByText("Role details saved.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^name/i));
    await user.type(screen.getByLabelText(/^name/i), "System Owner");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "System Owner",
      slug: "system_admin",
      hierarchy: -1,
      description: "Platform root administrator",
    });

    rerender(
      <RoleForm
        mode="edit"
        initialRole={roles[0]}
        onSubmit={onSubmit}
        isSaving
        serverError="Update rejected"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Update rejected");
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});

describe("PermissionMatrix", () => {
  it("renders roles, categories, descriptions, counts, and default Checkbox states", () => {
    render(<PermissionMatrix matrix={matrix} grants={{}} onToggle={jest.fn()} />);
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("User")).toBeInTheDocument();
    expect(screen.getByText("List workspace users")).toBeInTheDocument();
    expect(screen.getAllByText("1 / 2").length).toBeGreaterThanOrEqual(1);

    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
  });

  it("prefers explicit grants, shows Modified badge, and supports bulk category toggles", async () => {
    const user = userEvent.setup({ delay: null });
    const onToggle = jest.fn();
    const onBulkToggle = jest.fn();
    render(
      <PermissionMatrix
        matrix={matrix}
        grants={{ "console:delete_user": true }}
        onToggle={onToggle}
        onBulkToggle={onBulkToggle}
      />,
    );
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes[1]).toBeChecked();
    expect(screen.getByText("Modified")).toBeInTheDocument();

    await user.click(boxes[0]);
    expect(onToggle).toHaveBeenCalledWith("console:get_all_users", false);

    await user.click(screen.getByRole("button", { name: /disable all/i }));
    expect(onBulkToggle).toHaveBeenCalledWith({
      "console:get_all_users": false,
      "console:delete_user": false,
    });
  });

  it("shows empty state for empty matrix or role with no categories", () => {
    const { unmount } = render(<PermissionMatrix matrix={{}} grants={{}} onToggle={jest.fn()} />);
    expect(screen.getByText(/no permissions found/i)).toBeInTheDocument();
    unmount();

    render(<PermissionMatrix matrix={{ EmptyRole: {} }} grants={{}} onToggle={jest.fn()} />);
    expect(screen.getByText(/no permissions found/i)).toBeInTheDocument();
  });
});
