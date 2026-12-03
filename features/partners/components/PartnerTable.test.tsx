import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PartnerTable } from "@/features/partners/components/PartnerTable";
import type { Partner } from "@/types/partner";

const partners: Partner[] = [
  {
    id: "p-1",
    name: "Console Default",
    company_legal_name: "Console Default Pvt Ltd",
    gst_no: "27AABCU9603R1ZM",
    cin_no: "U72900MH2020PTC123456",
    email: "ops@console.dev",
    phone_number: "+919999999999",
    active_license: 12,
    is_active: true,
    partner_status: "VERIFIED",
    description: "Core default organization",
  },
  {
    id: "p-2",
    name: "TEST",
    company_legal_name: "TEST",
    gst_no: "",
    cin_no: "",
    active_license: null,
    is_active: false,
  },
];

describe("PartnerTable", () => {
  it("renders rows with avatars, tax IDs, dash fallback for empty GST, licenses, and status", () => {
    render(<PartnerTable partners={partners} />);
    expect(screen.getByText("Console Default")).toBeInTheDocument();
    expect(screen.getByText("CD")).toBeInTheDocument();
    expect(screen.getByText("Console Default Pvt Ltd")).toBeInTheDocument();
    expect(screen.getByText("27AABCU9603R1ZM")).toBeInTheDocument();
    expect(screen.getByText("U72900MH2020PTC123456")).toBeInTheDocument();
    expect(screen.getByText("ops@console.dev")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("VERIFIED")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });

  it("renders empty state with optional description and action", () => {
    render(
      <PartnerTable
        partners={[]}
        emptyText="No partners found"
        emptyDescription="Add an organization to begin"
        emptyAction={<button type="button">Add partner</button>}
      />,
    );
    expect(screen.getByText(/no partners found/i)).toBeInTheDocument();
    expect(screen.getByText("Add an organization to begin")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add partner" })).toBeInTheDocument();
  });

  it("renders loading skeleton state inside fixed-height table", () => {
    render(<PartnerTable partners={[]} isLoading />);
    expect(screen.getByRole("status", { name: /loading table data/i })).toBeInTheDocument();
  });

  it("calls onSelect from View button and row click", async () => {
    const user = userEvent.setup({ delay: null });
    const onSelect = jest.fn();
    render(<PartnerTable partners={partners} onSelect={onSelect} />);
    await user.click(screen.getAllByRole("button", { name: /view/i })[0]);
    expect(onSelect).toHaveBeenCalledWith(partners[0]);

    await user.click(screen.getAllByText("TEST")[0]);
    expect(onSelect).toHaveBeenCalledWith(partners[1]);
  });

  it("copies Partner ID and GST from dropdown menu", async () => {
    const user = userEvent.setup({ delay: null });
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<PartnerTable partners={partners} onSelect={jest.fn()} />);

    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /copy partner id/i }));
    expect(writeText).toHaveBeenCalledWith("p-1");

    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /copy gst/i }));
    expect(writeText).toHaveBeenCalledWith("27AABCU9603R1ZM");
  });

  it("supports toggle status and delete actions from dropdown menu", async () => {
    const user = userEvent.setup({ delay: null });
    const onToggleStatus = jest.fn();
    const onDelete = jest.fn();

    render(
      <PartnerTable partners={partners} onToggleStatus={onToggleStatus} onDelete={onDelete} />,
    );

    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /deactivate partner/i }));
    expect(onToggleStatus).toHaveBeenCalledWith(partners[0]);

    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /delete partner/i }));
    expect(onDelete).toHaveBeenCalledWith(partners[0]);

    await user.click(screen.getByRole("button", { name: "Actions for TEST" }));
    expect(screen.queryByRole("menuitem", { name: /copy gst/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: /activate partner/i }));
    expect(onToggleStatus).toHaveBeenCalledWith(partners[1]);
  });
});
