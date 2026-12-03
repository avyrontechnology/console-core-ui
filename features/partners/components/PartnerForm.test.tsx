import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PartnerForm } from "@/features/partners/components/PartnerForm";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("PartnerForm", () => {
  it("validates required fields, GST, and CIN format before submit", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn();
    render(<PartnerForm onSubmit={onSubmit} isSaving={false} serverError={null} />);

    await user.click(screen.getByRole("button", { name: /create partner/i }));
    expect(await screen.findByText(/^name is required$/i)).toBeInTheDocument();
    expect(screen.getByText(/^legal name is required$/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/^name$/i), "Acme");
    await user.type(screen.getByLabelText(/company legal name/i), "Acme Corp");
    await user.type(screen.getByLabelText(/gst number/i), "bad");
    await user.type(screen.getByLabelText(/cin number/i), "badcin");
    await user.click(screen.getByRole("button", { name: /create partner/i }));
    expect(await screen.findByText(/invalid gst/i)).toBeInTheDocument();
    expect(screen.getByText(/invalid cin/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits clean create payload omitting blank optional fields", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(
      <PartnerForm
        onSubmit={onSubmit}
        isSaving={false}
        serverError={null}
        cancelHref="/partners"
      />,
    );
    expect(screen.getByRole("link", { name: /cancel/i })).toHaveAttribute("href", "/partners");

    await user.type(screen.getByLabelText(/^name$/i), "Acme");
    await user.type(screen.getByLabelText(/company legal name/i), "Acme Corp");
    await user.type(screen.getByLabelText(/gst number/i), "27aabcu9603r1zm");
    await user.click(screen.getByRole("button", { name: /create partner/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Acme",
      company_legal_name: "Acme Corp",
      gst_no: "27AABCU9603R1ZM",
    });
  });

  it("supports edit mode with contact fields, server error, success message, and saving state", async () => {
    const user = userEvent.setup({ delay: null });
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <PartnerForm
        mode="edit"
        initialPartner={{
          id: "p1",
          name: "Acme",
          company_legal_name: "Acme Corp",
          email: "old@acme.com",
          phone_number: "+91111",
          active_license: 5,
          is_active: true,
        }}
        onSubmit={onSubmit}
        isSaving={false}
        serverError={null}
        successMessage="Saved!"
        submitLabel="Save"
      />,
    );
    expect(screen.getByText("Saved!")).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/contact email/i));
    await user.type(screen.getByLabelText(/contact email/i), "ops@acme.com");
    await user.click(screen.getByRole("button", { name: /^save$/i }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Acme",
        company_legal_name: "Acme Corp",
        email: "ops@acme.com",
        active_license: 5,
      }),
    );

    rerender(
      <PartnerForm
        mode="edit"
        initialPartner={{
          id: "p1",
          name: "Acme",
          company_legal_name: "Acme Corp",
        }}
        onSubmit={onSubmit}
        isSaving
        serverError="Update failed"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Update failed");
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
