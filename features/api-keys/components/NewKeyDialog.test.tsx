import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { NewKeyDialog } from "./NewKeyDialog";

describe("NewKeyDialog", () => {
  it("is closed without a secret", () => {
    render(<NewKeyDialog secret={null} onClose={jest.fn()} />);
    expect(screen.queryByText("Copy your new API key")).not.toBeInTheDocument();
  });

  it("shows the secret once and closes on acknowledgement", async () => {
    const onClose = jest.fn();
    render(<NewKeyDialog secret="ck_live_secret" onClose={onClose} />);
    expect(screen.getByLabelText("New API key")).toHaveValue("ck_live_secret");
    await userEvent.click(screen.getByRole("button", { name: "I have saved it" }));
    expect(onClose).toHaveBeenCalled();
  });
});
