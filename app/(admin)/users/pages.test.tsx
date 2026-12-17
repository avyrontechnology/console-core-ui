import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import NewUserPage from "@/app/(admin)/users/new/page";
import UserDetailPage from "@/app/(admin)/users/[id]/page";
import {
  useCreateUser,
  useDeleteUser,
  useRoles,
  useUpdateUser,
  useUser,
} from "@/features/users/hooks";
import { usePartners } from "@/features/partners/hooks";

jest.mock("@/features/users/hooks", () => ({
  useCreateUser: jest.fn(),
  useDeleteUser: jest.fn(),
  useUpdateUser: jest.fn(),
  useRoles: jest.fn(),
  useUser: jest.fn(),
}));

jest.mock("@/features/partners/hooks", () => ({
  usePartners: jest.fn(() => ({ partners: [], isLoading: false, error: null })),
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

describe("user pages", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRoles as jest.Mock).mockReturnValue({
      data: [
        {
          id: "22222222-2222-2222-2222-222222222222",
          name: "Admin",
          slug: "admin",
          is_active: true,
        },
      ],
    });
  });

  it("new page renders form and guide", () => {
    (useCreateUser as jest.Mock).mockReturnValue({
      create: jest.fn(),
      isSaving: false,
      error: null,
    });
    render(<NewUserPage />);
    expect(screen.getByRole("heading", { name: /new user/i })).toBeInTheDocument();
    expect(screen.getByText(/provisioning guide/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create user/i })).toBeInTheDocument();
  });

  it("detail page renders loading and error states", () => {
    (useUser as jest.Mock).mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });
    (useUpdateUser as jest.Mock).mockReturnValue({
      update: jest.fn(),
      isSaving: false,
      error: null,
    });
    (useDeleteUser as jest.Mock).mockReturnValue({
      remove: jest.fn(),
      isSaving: false,
      error: null,
    });
    const { unmount } = render(<UserDetailPage />);
    expect(screen.getByRole("status", { name: /loading user details/i })).toBeInTheDocument();
    unmount();

    (useUser as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      error: "User unavailable",
    });
    render(<UserDetailPage />);
    expect(screen.getByText("User unavailable")).toBeInTheDocument();
  });

  it("detail page renders user, metadata, and actions", () => {
    (useUser as jest.Mock).mockReturnValue({
      data: {
        id: "1",
        name: "Alice",
        email: "a@x.com",
        phone_number: "+911",
        alternate_phone_number: "+919",
        designation: "Director",
        partner_id: "p1",
        role_id: "22222222-2222-2222-2222-222222222222",
        is_active: true,
        is_admin: true,
        is_staff: true,
        current_status: "VERIFIED",
      },
      isLoading: false,
      error: null,
    });
    (useUpdateUser as jest.Mock).mockReturnValue({
      update: jest.fn(),
      isSaving: false,
      error: null,
    });
    (useDeleteUser as jest.Mock).mockReturnValue({
      remove: jest.fn(),
      isSaving: false,
      error: null,
    });
    render(<UserDetailPage />);
    expect(screen.getByRole("heading", { name: "Alice" })).toBeInTheDocument();
    expect(screen.getByText("VERIFIED")).toBeInTheDocument();
    expect(screen.getByText("+919")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^save$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^delete$/i })).toBeInTheDocument();
  });
});

describe("user detail flows", () => {
  const user = {
    id: "1",
    name: "Alice",
    email: "a@x.com",
    phone_number: "+911",
    partner_id: null,
    role_id: null,
    is_active: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useRoles as jest.Mock).mockReturnValue({
      data: [
        {
          id: "22222222-2222-2222-2222-222222222222",
          name: "Admin",
          slug: "admin",
          is_active: true,
        },
      ],
    });
    (useUser as jest.Mock).mockReturnValue({
      data: user,
      isLoading: false,
      error: null,
    });
  });

  it("saves profile, role, and active status edits", async () => {
    const u = userEvent.setup({ delay: null });
    const update = jest.fn().mockResolvedValue({ ...user, name: "A2" });
    (useUpdateUser as jest.Mock).mockReturnValue({
      update,
      isSaving: false,
      error: null,
    });
    (useDeleteUser as jest.Mock).mockReturnValue({
      remove: jest.fn(),
      isSaving: false,
      error: null,
    });
    render(<UserDetailPage />);
    await u.clear(screen.getByLabelText(/^name$/i));
    await u.type(screen.getByLabelText(/^name$/i), "A2");
    await u.type(screen.getByLabelText(/designation/i), "Lead");
    await u.clear(screen.getByLabelText(/phone number/i));
    await u.type(screen.getByLabelText(/phone number/i), "+91999");
    await u.selectOptions(screen.getByLabelText(/role/i), "22222222-2222-2222-2222-222222222222");
    await u.click(screen.getByRole("switch", { name: /account active/i }));
    await u.click(screen.getByRole("button", { name: /^save$/i }));
    expect(update).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({
        name: "A2",
        designation: "Lead",
        phone_number: "+91999",
        role_id: "22222222-2222-2222-2222-222222222222",
        is_active: false,
      }),
    );
  });

  it("only sends a new password when the password field is revealed and filled", async () => {
    const u = userEvent.setup({ delay: null });
    const update = jest.fn().mockResolvedValue(user);
    (useUpdateUser as jest.Mock).mockReturnValue({
      update,
      isSaving: false,
      error: null,
    });
    (useDeleteUser as jest.Mock).mockReturnValue({
      remove: jest.fn(),
      isSaving: false,
      error: null,
    });
    render(<UserDetailPage />);
    await u.click(screen.getByRole("button", { name: /^save$/i }));
    expect(update).toHaveBeenCalledWith(
      "1",
      expect.not.objectContaining({ password: expect.anything() }),
    );

    update.mockClear();
    await u.click(screen.getByRole("button", { name: /change password/i }));
    await u.type(screen.getByPlaceholderText("New password"), "N3w!Passw0rd");
    await u.click(screen.getByRole("button", { name: /^save$/i }));
    expect(update).toHaveBeenCalledWith("1", expect.objectContaining({ password: "N3w!Passw0rd" }));
  });

  it("displays saveError alert", () => {
    (useUpdateUser as jest.Mock).mockReturnValue({
      update: jest.fn(),
      isSaving: false,
      error: "Failed to save",
    });
    (useDeleteUser as jest.Mock).mockReturnValue({
      remove: jest.fn(),
      isSaving: false,
      error: null,
    });
    render(<UserDetailPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed to save");
  });

  it("deletes after AlertDialog confirm", async () => {
    const u = userEvent.setup({ delay: null });
    const remove = jest.fn().mockResolvedValue(undefined);
    (useUpdateUser as jest.Mock).mockReturnValue({
      update: jest.fn(),
      isSaving: false,
      error: null,
    });
    (useDeleteUser as jest.Mock).mockReturnValue({
      remove,
      isSaving: false,
      error: null,
    });
    render(<UserDetailPage />);
    await u.click(screen.getByRole("button", { name: /^delete$/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(/this action cannot be undone/i)).toBeInTheDocument();
    await u.click(within(dialog).getByRole("button", { name: /^delete$/i }));
    expect(remove).toHaveBeenCalledWith("1");
  });
});

describe("new user flow", () => {
  it("submits valid form to create", async () => {
    const u = userEvent.setup({ delay: null });
    const create = jest.fn().mockResolvedValue({ id: "9" });
    (useCreateUser as jest.Mock).mockReturnValue({
      create,
      isSaving: false,
      error: null,
    });
    (useRoles as jest.Mock).mockReturnValue({
      data: [
        {
          id: "22222222-2222-2222-2222-222222222222",
          name: "Admin",
          slug: "admin",
          is_active: true,
        },
      ],
    });
    (usePartners as jest.Mock).mockReturnValue({
      partners: [{ id: "11111111-1111-1111-1111-111111111111", name: "Acme" }],
      isLoading: false,
      error: null,
    });
    render(<NewUserPage />);
    await u.type(screen.getByLabelText(/name/i), "Alice");
    await u.type(screen.getByLabelText(/email/i), "a@x.com");
    await u.type(screen.getByLabelText(/phone number/i), "+911234567890");
    await u.type(screen.getByLabelText(/^password/i), "secret123");
    await u.selectOptions(screen.getByLabelText(/role/i), "22222222-2222-2222-2222-222222222222");
    await u.selectOptions(
      screen.getByLabelText(/partner/i),
      "11111111-1111-1111-1111-111111111111",
    );
    await u.click(screen.getByRole("button", { name: /create user/i }));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ email: "a@x.com" }));
  });
});
