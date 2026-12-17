import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { UserForm } from "@/features/users/components/UserForm";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

jest.mock("@/features/partners/hooks", () => ({
  usePartners: jest.fn(() => ({
    partners: [
      { id: "11111111-1111-1111-1111-111111111111", name: "Acme" },
      { id: "99999999-9999-9999-9999-999999999999", name: "Globex" },
    ],
    isLoading: false,
    error: null,
  })),
}));

describe("UserForm", () => {
  const roles = [
    {
      id: "22222222-2222-2222-2222-222222222222",
      name: "Admin",
      slug: "admin",
      is_active: true,
    },
  ];

  it("requires fields before submit", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn();
    render(<UserForm roles={roles} onSubmit={onSubmit} isSaving={false} serverError={null} />);
    await user.click(screen.getByRole("button", { name: /create user/i }));
    expect(await screen.findAllByText(/required|valid/i)).not.toHaveLength(0);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits valid values and toggles password visibility", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <UserForm
        roles={roles}
        defaultPartnerId="11111111-1111-1111-1111-111111111111"
        cancelHref="/users"
        onSubmit={onSubmit}
        isSaving={false}
        serverError={null}
      />,
    );
    expect(screen.getByRole("link", { name: /cancel/i })).toHaveAttribute("href", "/users");

    const passwordInput = screen.getByLabelText(/^password/i);
    expect(passwordInput).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.type(screen.getByLabelText(/name/i), "Alice");
    await user.type(screen.getByLabelText(/email/i), "a@x.com");
    await user.type(screen.getByLabelText(/phone number/i), "+911234567890");
    await user.type(screen.getByLabelText(/designation/i), "Admin Lead");
    await user.type(passwordInput, "secret123");
    await user.selectOptions(
      screen.getByLabelText(/role/i),
      "22222222-2222-2222-2222-222222222222",
    );
    await user.click(screen.getByRole("button", { name: /create user/i }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "a@x.com",
        designation: "Admin Lead",
        partner_id: "11111111-1111-1111-1111-111111111111",
        role_id: "22222222-2222-2222-2222-222222222222",
      }),
    );
  });

  it("shows server error and saving state", () => {
    render(<UserForm roles={roles} onSubmit={jest.fn()} isSaving serverError="Email taken" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Email taken");
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
