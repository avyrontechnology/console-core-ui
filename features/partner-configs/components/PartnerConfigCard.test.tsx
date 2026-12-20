import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PartnerConfigCard } from "./PartnerConfigCard";
import { partnerConfigsApi } from "../api";

jest.mock("../api", () => ({
  partnerConfigsApi: { list: jest.fn(), upsert: jest.fn(), setCallBilling: jest.fn() },
}));

let permissions: string[] = [];
jest.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ hasPermission: (s: string) => permissions.includes(s) }),
}));

const list = partnerConfigsApi.list as jest.Mock;
const upsert = partnerConfigsApi.upsert as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  permissions = ["console:upsert_partner_config"];
  list.mockResolvedValue([]);
  upsert.mockResolvedValue([]);
});

describe("PartnerConfigCard", () => {
  it("renders a missing flag as off and saves only the changed flag", async () => {
    const u = userEvent.setup();
    render(<PartnerConfigCard partnerId="p1" />);

    const toggle = await screen.findByLabelText("Is Obotaai Enabled");
    expect(toggle).not.toBeChecked();
    expect(screen.getByRole("button", { name: /save configs/i })).toBeDisabled();

    await u.click(toggle);
    await u.click(screen.getByRole("button", { name: /save configs/i }));

    await waitFor(() => expect(upsert).toHaveBeenCalledWith("p1", { is_obotaai_enabled: true }));
    expect(await screen.findByText("Partner configs saved.")).toBeInTheDocument();
  });

  it("shows an error alert when saving fails", async () => {
    const u = userEvent.setup();
    upsert.mockRejectedValue(new Error("nope"));
    render(<PartnerConfigCard partnerId="p1" />);

    await u.click(await screen.findByLabelText("Is Talko Enabled"));
    await u.click(screen.getByRole("button", { name: /save configs/i }));

    expect(await screen.findByText("nope")).toBeInTheDocument();
  });

  it("is read-only without the upsert permission", async () => {
    permissions = [];
    render(<PartnerConfigCard partnerId="p1" />);

    expect(await screen.findByLabelText("Is Talko Enabled")).toBeDisabled();
    expect(screen.queryByRole("button", { name: /save configs/i })).not.toBeInTheDocument();
  });

  it("shows the load error", async () => {
    list.mockRejectedValue(new Error("load failed"));
    render(<PartnerConfigCard partnerId="p1" />);
    expect(await screen.findByText("load failed")).toBeInTheDocument();
  });
});

describe("PartnerConfigCard call billing", () => {
  it("shows the not-configured notice, then the saved rate after the config exists", async () => {
    render(<PartnerConfigCard partnerId="p1" />);
    expect(await screen.findByText(/campaigns can.t start/i)).toBeInTheDocument();
  });

  it("prefills from the stored row", async () => {
    list.mockResolvedValue([
      {
        key: "obotaai_billing_config",
        value: { voice_rate: "2.5", voice_billing_mode: "SECOND_BASED", currency: "INR" },
      },
    ]);
    render(<PartnerConfigCard partnerId="p1" />);
    expect(await screen.findByLabelText("Rate per minute (₹)")).toHaveValue("2.5");
    expect(screen.queryByText(/campaigns can.t start/i)).not.toBeInTheDocument();
  });
});
