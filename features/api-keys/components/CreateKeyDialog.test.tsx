import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { Permission } from "@/types/rbac";
import { CreateKeyDialog } from "./CreateKeyDialog";

const perm = (slug: string, id: string): Permission => ({ id, title: slug, slug, is_active: true });
const permissions = [
  perm("talko:get_leads", "1"),
  perm("obotaai:create_agent", "2"),
  perm("console:other", "3"),
];

function setup(onCreate = jest.fn().mockResolvedValue(undefined)) {
  render(
    <CreateKeyDialog
      open
      permissions={permissions}
      isSaving={false}
      error={null}
      onCreate={onCreate}
      onClose={jest.fn()}
    />,
  );
  return onCreate;
}

describe("CreateKeyDialog", () => {
  it("blocks submit and explains what is missing", async () => {
    const onCreate = setup();
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    expect(await screen.findByText("Pick at least one product")).toBeInTheDocument();
    expect(screen.getByText("Pick at least one scope")).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("only offers scopes for the chosen product", async () => {
    setup();
    expect(screen.getByText("Pick a product above to see its scopes.")).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Talko"));
    expect(screen.getByText("talko:get_leads")).toBeInTheDocument();
    expect(screen.queryByText("obotaai:create_agent")).not.toBeInTheDocument();
    expect(screen.queryByText("console:other")).not.toBeInTheDocument();
  });

  it("submits the chosen products, scopes and a computed expiry", async () => {
    const onCreate = setup();
    await userEvent.type(screen.getByLabelText("Name"), "Talko relay");
    await userEvent.click(screen.getByLabelText("Talko"));
    await userEvent.click(screen.getByLabelText("talko:get_leads"));
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    expect(onCreate).toHaveBeenCalledTimes(1);
    const input = onCreate.mock.calls[0][0];
    expect(input).toMatchObject({
      description: "Talko relay",
      audiences: ["talko"],
      scopes: ["talko:get_leads"],
    });
    expect(typeof input.expires_at).toBe("number");
  });

  it("drops scopes of a product that is deselected", async () => {
    setup();
    await userEvent.click(screen.getByLabelText("Talko"));
    await userEvent.click(screen.getByLabelText("talko:get_leads"));
    expect(screen.getByText("Scopes (1 selected)")).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Talko"));
    expect(screen.getByText("Scopes (0 selected)")).toBeInTheDocument();
  });
});
