import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CallBillingForm } from "./CallBillingForm";
import { partnerConfigsApi } from "../api";
import type { CallBillingConfig } from "@/types/partner-config";

jest.mock("../api", () => ({ partnerConfigsApi: { setCallBilling: jest.fn() } }));

const setCallBilling = partnerConfigsApi.setCallBilling as jest.Mock;
const onSaved = jest.fn();

const saved: CallBillingConfig = {
  voice_rate: "1.25",
  voice_billing_mode: "MINUTE_BASED",
  currency: "INR",
};

function renderForm(props: Partial<React.ComponentProps<typeof CallBillingForm>> = {}) {
  return render(
    <CallBillingForm partnerId="p1" billing={saved} canEdit onSaved={onSaved} {...props} />,
  );
}

const saveButton = () => screen.getByRole("button", { name: /save call billing/i });
const rateInput = () => screen.getByLabelText("Rate per minute (₹)");

beforeEach(() => {
  jest.clearAllMocks();
  setCallBilling.mockResolvedValue({});
});

describe("CallBillingForm", () => {
  it("shows the saved config and example costs; Save is disabled until a change", () => {
    renderForm();
    expect(rateInput()).toHaveValue("1.25");
    expect(screen.getByLabelText(/per minute/i, { selector: "button" })).toBeChecked();
    expect(screen.getByText(/61 s call/)).toHaveTextContent("₹2.50");
    expect(screen.getByText(/90 s call/)).toHaveTextContent("₹2.50");
    expect(saveButton()).toBeDisabled();
    expect(screen.queryByText(/not configured/i)).not.toBeInTheDocument();
  });

  it("not configured: shows the notice, defaults, and no examples until a rate is typed", async () => {
    const u = userEvent.setup();
    renderForm({ billing: null });
    expect(screen.getByText(/not configured/i)).toBeInTheDocument();
    expect(rateInput()).toHaveValue("");
    expect(screen.getByLabelText(/per minute/i, { selector: "button" })).toBeChecked();
    expect(screen.getByLabelText("Currency")).toHaveValue("INR");
    expect(screen.getByText(/61 s call/)).toHaveTextContent("—");
    expect(saveButton()).toBeDisabled();

    await u.type(rateInput(), "2");
    expect(screen.getByText(/61 s call/)).toHaveTextContent("₹4.00");
    expect(saveButton()).toBeEnabled();
  });

  it("saves exactly {rate, mode, INR} then reports success and reloads", async () => {
    const u = userEvent.setup();
    renderForm();
    await u.clear(rateInput());
    await u.type(rateInput(), "  3.5 ");
    await u.click(screen.getByLabelText(/per second/i, { selector: "button" }));
    expect(screen.getByText(/90 s call/)).toHaveTextContent("₹5.25");

    await u.click(saveButton());

    await waitFor(() =>
      expect(setCallBilling).toHaveBeenCalledWith("p1", {
        voice_rate: "3.5",
        voice_billing_mode: "SECOND_BASED",
        currency: "INR",
      }),
    );
    expect(await screen.findByText("Call billing saved.")).toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it.each(["abc", "-1", "1000.01", "1.00001", "1e3", ""])(
    "rejects rate %j inline and sends nothing",
    async (bad) => {
      const u = userEvent.setup();
      renderForm({ billing: null });
      if (bad !== "") await u.type(rateInput(), bad);
      else {
        await u.type(rateInput(), "1");
        await u.clear(rateInput());
      }
      // empty input on a not-configured form is "not dirty"; force the submit path via a mode change.
      await u.click(screen.getByLabelText(/per second/i, { selector: "button" }));
      if (saveButton().hasAttribute("disabled")) return; // nothing to submit: correct, no request
      await u.click(saveButton());
      expect(
        await screen.findByText(/number with up to 4 decimals|cannot exceed/i),
      ).toBeInTheDocument();
      expect(setCallBilling).not.toHaveBeenCalled();
    },
  );

  it("shows the validation error under the rate on submit and clears it when fixed", async () => {
    const u = userEvent.setup();
    renderForm();
    await u.clear(rateInput());
    await u.type(rateInput(), "abc");
    await u.click(saveButton());
    expect(await screen.findByText(/number with up to 4 decimals/i)).toBeInTheDocument();
    expect(setCallBilling).not.toHaveBeenCalled();

    await u.clear(rateInput());
    await u.type(rateInput(), "4");
    expect(screen.queryByText(/number with up to 4 decimals/i)).not.toBeInTheDocument();
  });

  it("warns on a zero rate but still allows saving it", async () => {
    const u = userEvent.setup();
    renderForm();
    await u.clear(rateInput());
    await u.type(rateInput(), "0");
    expect(screen.getByText(/will not be charged/i)).toBeInTheDocument();
    await u.click(saveButton());
    await waitFor(() =>
      expect(setCallBilling).toHaveBeenCalledWith(
        "p1",
        expect.objectContaining({ voice_rate: "0" }),
      ),
    );
  });

  it("keeps the user's input and shows the backend message when the save is refused", async () => {
    const u = userEvent.setup();
    setCallBilling.mockRejectedValue(
      new Error("Only platform users can change call billing configuration."),
    );
    renderForm();
    await u.clear(rateInput());
    await u.type(rateInput(), "9");
    await u.click(saveButton());

    expect(
      await screen.findByText("Only platform users can change call billing configuration."),
    ).toBeInTheDocument();
    expect(rateInput()).toHaveValue("9");
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByText("Call billing saved.")).not.toBeInTheDocument();
  });

  it("sends one request even if Save is clicked twice quickly", async () => {
    const u = userEvent.setup();
    let release: () => void = () => undefined;
    setCallBilling.mockReturnValue(new Promise<void>((resolve) => (release = resolve)));
    renderForm();
    await u.clear(rateInput());
    await u.type(rateInput(), "7");
    await u.click(saveButton());
    await u.click(screen.getByRole("button", { name: /saving/i }));
    expect(setCallBilling).toHaveBeenCalledTimes(1);
    release();
    await screen.findByText("Call billing saved.");
  });

  it("is read-only without edit permission", () => {
    renderForm({ canEdit: false });
    expect(rateInput()).toBeDisabled();
    expect(screen.getByLabelText(/per second/i, { selector: "button" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /save call billing/i })).not.toBeInTheDocument();
    expect(rateInput()).toHaveValue("1.25");
  });
});
