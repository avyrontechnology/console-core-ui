import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { UserTable } from "@/features/users/components/UserTable";
import type { Role, User } from "@/types/user";

const rolesById: Record<string, Role> = {
  "role-admin": {
    id: "role-admin",
    name: "Super Admin",
    slug: "super_admin",
    is_active: true,
  },
};

const users: User[] = [
  {
    id: "1",
    name: "Alice Johnson",
    email: "a@x.com",
    phone_number: "+911",
    designation: "Platform Lead",
    partner_id: null,
    role_id: "role-admin",
    is_active: true,
    is_admin: true,
  },
  {
    id: "2",
    name: "Bob",
    email: "b@x.com",
    phone_number: null,
    partner_id: null,
    role_id: "12345678-90ab-cdef-1234-567890abcdef",
    is_active: false,
    is_staff: true,
  },
  {
    id: "3",
    name: "Charlie",
    email: "c@x.com",
    phone_number: "+913",
    partner_id: null,
    role_id: null,
    is_active: false,
    is_suspended: true,
  },
];

describe("UserTable", () => {
  it("renders rows with avatars, role names, privilege badges, and semantic status", () => {
    render(<UserTable users={users} rolesById={rolesById} />);
    expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
    expect(screen.getByText("AJ")).toBeInTheDocument();
    expect(screen.getByText("Platform Lead")).toBeInTheDocument();
    expect(screen.getByText("Super Admin")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Staff")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.getByText("Suspended")).toBeInTheDocument();
    expect(screen.getByText("12345678…")).toBeInTheDocument();
  });

  it("shows empty state with optional description and action", () => {
    render(
      <UserTable
        users={[]}
        emptyText="No users found"
        emptyDescription="Add a member to get started"
        emptyAction={<button type="button">Add user</button>}
      />,
    );
    expect(screen.getByText(/no users found/i)).toBeInTheDocument();
    expect(screen.getByText("Add a member to get started")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add user" })).toBeInTheDocument();
  });

  it("renders loading skeleton state inside fixed-height table", () => {
    render(<UserTable users={[]} isLoading />);
    expect(screen.getByRole("status", { name: /loading table data/i })).toBeInTheDocument();
  });

  it("calls onSelect from row button and row click", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(<UserTable users={users} onSelect={onSelect} />);
    await user.click(screen.getAllByRole("button", { name: /view/i })[0]);
    expect(onSelect).toHaveBeenCalledWith(users[0]);

    await user.click(screen.getByText("Bob"));
    expect(onSelect).toHaveBeenCalledWith(users[1]);
  });

  it("supports copy email and view & edit from overflow dropdown", async () => {
    const user = userEvent.setup({ delay: null });
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const onSelect = jest.fn();

    render(<UserTable users={users} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: "Actions for Alice Johnson" }));
    await user.click(screen.getByRole("menuitem", { name: /copy email/i }));
    expect(writeText).toHaveBeenCalledWith("a@x.com");

    await user.click(screen.getByRole("button", { name: "Actions for Bob" }));
    await user.click(screen.getByRole("menuitem", { name: /view & edit/i }));
    expect(onSelect).toHaveBeenCalledWith(users[1]);
  });

  it("supports toggle status and delete from overflow dropdown", async () => {
    const user = userEvent.setup({ delay: null });
    const onToggleStatus = jest.fn();
    const onDelete = jest.fn();

    render(<UserTable users={users} onToggleStatus={onToggleStatus} onDelete={onDelete} />);

    await user.click(screen.getByRole("button", { name: "Actions for Alice Johnson" }));
    await user.click(screen.getByRole("menuitem", { name: /deactivate user/i }));
    expect(onToggleStatus).toHaveBeenCalledWith(users[0]);

    await user.click(screen.getByRole("button", { name: "Actions for Alice Johnson" }));
    await user.click(screen.getByRole("menuitem", { name: /delete user/i }));
    expect(onDelete).toHaveBeenCalledWith(users[0]);

    await user.click(screen.getByRole("button", { name: "Actions for Bob" }));
    expect(screen.getByRole("menuitem", { name: /activate user/i })).toBeInTheDocument();
  });
});
