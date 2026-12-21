import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { ApiKey } from "@/types/api-key";
import { ApiKeysTable } from "./ApiKeysTable";

const central: ApiKey = {
  id: "k1",
  key: "h:abc",
  key_prefix: "ck_live_ab12",
  description: "Talko relay",
  is_active: true,
  partner_id: "p",
  audiences: ["talko"],
  scopes: ["talko:a", "talko:b"],
  expires_at: null,
  source: "console",
};
const legacy: ApiKey = {
  id: "k2",
  key: "0123456789abcdef",
  is_active: true,
  partner_id: "p",
  scopes: [],
  source: "console",
};
const mirror: ApiKey = {
  id: "k3",
  key: "engine:x",
  key_prefix: "sk_live_ab12",
  description: "relay",
  is_active: true,
  partner_id: "p",
  scopes: ["calls:read"],
  source: "engine",
};

describe("ApiKeysTable", () => {
  it("shows prefixes, products and scope counts, never a raw secret", () => {
    render(<ApiKeysTable keys={[central, legacy]} canManage onRevoke={jest.fn()} />);
    expect(screen.getByText("ck_live_ab12…")).toBeInTheDocument();
    expect(screen.getByText("talko")).toBeInTheDocument();
    expect(screen.getByText("2 scopes")).toBeInTheDocument();
    expect(screen.getByText("Any (legacy)")).toBeInTheDocument();
    expect(screen.queryByText(/0123456789abcdef/)).not.toBeInTheDocument();
  });

  it("revokes an issued key when allowed", async () => {
    const onRevoke = jest.fn();
    render(<ApiKeysTable keys={[central]} canManage onRevoke={onRevoke} />);
    await userEvent.click(screen.getByRole("button", { name: "Revoke" }));
    expect(onRevoke).toHaveBeenCalledWith(central);
  });

  it("disables revoke for engine mirrors and without permission", () => {
    const { rerender } = render(<ApiKeysTable keys={[mirror]} canManage onRevoke={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Revoke" })).toBeDisabled();
    expect(screen.getByText("Engine key (view only)")).toBeInTheDocument();
    rerender(<ApiKeysTable keys={[central]} canManage={false} onRevoke={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Revoke" })).toBeDisabled();
  });
});
