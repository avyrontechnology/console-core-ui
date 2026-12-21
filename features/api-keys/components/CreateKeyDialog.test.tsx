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
  it("defaults to both products with full access, so one click makes a working key", async () => {
    const onCreate = setup();
    expect(screen.getByLabelText("Talko")).toBeChecked();
    expect(screen.getByLabelText("OtobaAI")).toBeChecked();
    expect(screen.getByLabelText("Full access to the selected products")).toBeChecked();
    expect(screen.queryByText("talko:get_leads")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onCreate.mock.calls[0][0]).toMatchObject({
      audiences: ["talko", "obotaai"],
      scopes: ["*"],
    });
  });

  it("requires a product even with full access", async () => {
    const onCreate = setup();
    await userEvent.click(screen.getByLabelText("Talko"));
    await userEvent.click(screen.getByLabelText("OtobaAI"));
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    expect(await screen.findByText("Pick at least one product")).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("turning full access off reveals scopes for the chosen products only", async () => {
    setup();
    await userEvent.click(screen.getByLabelText("Full access to the selected products"));
    expect(screen.getByText("talko:get_leads")).toBeInTheDocument();
    expect(screen.getByText("obotaai:create_agent")).toBeInTheDocument();
    expect(screen.queryByText("console:other")).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("OtobaAI"));
    expect(screen.queryByText("obotaai:create_agent")).not.toBeInTheDocument();
  });

  it("narrowed keys must pick a scope, and submit exactly those", async () => {
    const onCreate = setup();
    await userEvent.click(screen.getByLabelText("Full access to the selected products"));
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    expect(await screen.findByText("Pick at least one scope")).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText("Name"), "relay");
    await userEvent.click(screen.getByLabelText("talko:get_leads"));
    await userEvent.click(screen.getByRole("button", { name: "Create key" }));
    expect(onCreate.mock.calls[0][0]).toMatchObject({
      description: "relay",
      scopes: ["talko:get_leads"],
    });
  });
});
