import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import UsersPage from "@/app/(admin)/users/page";
import {
  useDeleteUser,
  usePartnerUsers,
  useRoles,
  useUpdateUser,
  useUsers,
} from "@/features/users/hooks";
import { usePartners } from "@/features/partners/hooks";

jest.mock("@/features/users/hooks", () => ({
  useUsers: jest.fn(),
  useRoles: jest.fn(),
  useUpdateUser: jest.fn(),
  useDeleteUser: jest.fn(),
  usePartnerUsers: jest.fn(() => ({ users: [], isLoading: false, error: null })),
}));

jest.mock("@/features/partners/hooks", () => ({
  usePartners: jest.fn(() => ({ partners: [], isLoading: false, error: null })),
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

const mockedUseUsers = useUsers as jest.Mock;
const mockedUseRoles = useRoles as jest.Mock;
const mockedUseUpdateUser = useUpdateUser as jest.Mock;
const mockedUseDeleteUser = useDeleteUser as jest.Mock;

const sampleUsers = [
  {
    id: "1",
    name: "Alice",
    email: "a@x.com",
    phone_number: "+911",
    designation: "Founder",
    partner_id: null,
    role_id: "r1",
    is_active: true,
    is_admin: true,
  },
  {
    id: "2",
    name: "Bob",
    email: "b@x.com",
    phone_number: null,
    partner_id: null,
    role_id: "r2",
    is_active: false,
    is_staff: true,
  },
  {
    id: "3",
    name: "Cara",
    email: "c@x.com",
    phone_number: "+913",
    partner_id: null,
    role_id: "r1",
    is_active: false,
    is_suspended: true,
  },
];

describe("UsersPage", () => {
  const refresh = jest.fn().mockResolvedValue(undefined);
  const update = jest.fn().mockResolvedValue({});
  const remove = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseRoles.mockReturnValue({
      data: [
        { id: "r1", name: "Admin", slug: "admin", is_active: true },
        { id: "r2", name: "Viewer", slug: "viewer", is_active: true },
      ],
      isLoading: false,
      error: null,
    });
    mockedUseUpdateUser.mockReturnValue({ update, isSaving: false, error: null });
    mockedUseDeleteUser.mockReturnValue({ remove, isSaving: false, error: null });
  });

  it("renders list state with KPI summary, table, and bounded pagination", () => {
    mockedUseUsers.mockReturnValue({
      users: [sampleUsers[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–1 of 1 user")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  it("renders loading and error states with retry", async () => {
    const user = userEvent.setup();
    mockedUseUsers.mockReturnValue({
      users: [],
      totalCount: 0,
      isLoading: true,
      error: null,
      refresh,
    });
    const { unmount } = render(<UsersPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
    unmount();

    mockedUseUsers.mockReturnValue({
      users: [],
      totalCount: 0,
      isLoading: false,
      error: "down",
      refresh,
    });
    render(<UsersPage />);
    expect(screen.getByText("down")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(refresh).toHaveBeenCalled();
  });

  it("supports status filters", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: sampleUsers,
      totalCount: 3,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);

    await user.click(screen.getByRole("button", { name: "Suspended" }));
    expect(screen.getByText("Cara")).toBeInTheDocument();
    expect(screen.queryByText("Alice")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Inactive" }));
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.queryByText("Cara")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.queryByText("Bob")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("supports role filter, search, and clear filters", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: sampleUsers,
      totalCount: 3,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);

    await user.selectOptions(screen.getByLabelText(/filter by role/i), "r2");
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.queryByText("Alice")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/search users/i), "nope");
    expect(screen.getByText("No matching users")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("supports pagination and rows-per-page changes", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: sampleUsers,
      totalCount: 25,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);

    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    const nextBtn = screen.getByRole("button", { name: /next/i });
    expect(nextBtn).toBeEnabled();
    await user.click(nextBtn);
    expect(mockedUseUsers).toHaveBeenLastCalledWith({ offset: 21, limit: 20 });

    await user.click(screen.getByRole("button", { name: /previous/i }));
    expect(mockedUseUsers).toHaveBeenLastCalledWith({ offset: 1, limit: 20 });

    await user.selectOptions(screen.getByLabelText(/rows per page/i), "10");
    expect(mockedUseUsers).toHaveBeenLastCalledWith({ offset: 1, limit: 10 });
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
  });

  it("handles refresh and row view", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: [sampleUsers[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);

    await user.click(screen.getByRole("button", { name: /refresh/i }));
    expect(refresh).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /view/i }));
    expect(mockPush).toHaveBeenCalledWith("/users/1");
  });

  it("handles status toggle from row menu", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: [sampleUsers[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Alice" }));
    await user.click(screen.getByRole("menuitem", { name: /deactivate user/i }));
    expect(update).toHaveBeenCalledWith("1", { is_active: false });
  });

  it("handles alert-dialog delete confirmation", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: [sampleUsers[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<UsersPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Alice" }));
    await user.click(screen.getByRole("menuitem", { name: /delete user/i }));
    expect(screen.getByText(/this action cannot be undone/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(remove).toHaveBeenCalledWith("1");
  });

  it("navigates to a user from the cross-partner roster", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUseUsers.mockReturnValue({
      users: [],
      totalCount: 0,
      isLoading: false,
      error: null,
      refresh,
    });
    (usePartners as jest.Mock).mockReturnValue({
      partners: [{ id: "p1", name: "Furious Bear" }],
      isLoading: false,
      error: null,
    });
    (usePartnerUsers as jest.Mock).mockReturnValue({
      users: [
        {
          id: "7",
          name: "Vikram",
          email: "vikram@gmail.com",
          phone_number: "",
          role: "Super Admin",
          role_hierarchy: 0,
        },
      ],
      isLoading: false,
      error: null,
    });
    render(<UsersPage />);

    await user.click(screen.getByRole("button", { name: /view/i }));
    expect(mockPush).toHaveBeenCalledWith("/users/7");
  });
});
