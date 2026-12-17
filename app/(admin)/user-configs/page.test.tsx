import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import UserConfigsPage from "@/app/(admin)/user-configs/page";
import { useUserConfigs } from "@/features/user-configs/hooks";
import { usePartnerUsers } from "@/features/users/hooks";
import { usePartners } from "@/features/partners/hooks";

jest.mock("@/features/user-configs/hooks", () => ({
  useUserConfigs: jest.fn(),
}));

jest.mock("@/features/users/hooks", () => ({
  usePartnerUsers: jest.fn(),
}));

jest.mock("@/features/partners/hooks", () => ({
  usePartners: jest.fn(),
}));

jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockedUseUserConfigs = useUserConfigs as unknown as jest.Mock;
const mockedUsePartnerUsers = usePartnerUsers as unknown as jest.Mock;
const mockedUsePartners = usePartners as unknown as jest.Mock;

function stub(overrides?: { save?: jest.Mock }) {
  mockedUseUserConfigs.mockReturnValue({
    data: [{ key: "is_talko_enabled", value: true }],
    flags: { is_talko_enabled: true },
    isLoading: false,
    isSaving: false,
    error: null,
    save: overrides?.save ?? jest.fn().mockResolvedValue([]),
    refresh: jest.fn().mockResolvedValue(undefined),
  });
}

const P = "11111111-1111-1111-1111-111111111111";
const U = "22222222-2222-2222-2222-222222222222";

describe("UserConfigsPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    stub();
    mockedUsePartners.mockReturnValue({
      partners: [{ id: P, name: "Acme" }],
      isLoading: false,
      error: null,
    });
    mockedUsePartnerUsers.mockReturnValue({
      users: [
        {
          id: U,
          name: "Bob",
          email: "bob@x.com",
          phone_number: "",
          role: "Viewer",
          role_hierarchy: 5,
        },
      ],
      isLoading: false,
      error: null,
    });
  });

  it("renders loaded configs", () => {
    render(<UserConfigsPage />);
    expect(screen.getByText("1 config entries")).toBeInTheDocument();
    expect(screen.getByLabelText("Is Talko Enabled")).toBeChecked();
  });

  it("saves a toggle with partner and target ids", async () => {
    const u = userEvent.setup();
    const save = jest.fn().mockResolvedValue([]);
    stub({ save });
    render(<UserConfigsPage />);
    await u.selectOptions(screen.getByLabelText("Partner"), P);
    await u.click(screen.getByLabelText(/bob@x.com/));
    await u.click(screen.getByLabelText("Is Talko Enabled"));
    await waitFor(() => expect(save).toHaveBeenCalledWith(P, [U], { is_talko_enabled: false }));
  });

  it("does not save without partner and target ids", async () => {
    const u = userEvent.setup();
    const save = jest.fn().mockResolvedValue([]);
    stub({ save });
    render(<UserConfigsPage />);
    await u.click(screen.getByLabelText("Enable Dialer"));
    expect(save).not.toHaveBeenCalled();
  });

  it("saves for the user being viewed without a separate checklist selection", async () => {
    const u = userEvent.setup();
    const save = jest.fn().mockResolvedValue([]);
    stub({ save });
    render(<UserConfigsPage />);
    await u.selectOptions(screen.getByLabelText("Partner"), P);
    await u.selectOptions(screen.getByLabelText("View config for"), U);
    expect(screen.getByLabelText(/bob@x.com/)).toBeChecked();
    await u.click(screen.getByLabelText("Is Talko Enabled"));
    await waitFor(() => expect(save).toHaveBeenCalledWith(P, [U], { is_talko_enabled: false }));
  });

  it("renders error state", () => {
    mockedUseUserConfigs.mockReturnValue({
      data: null,
      flags: {},
      isLoading: true,
      isSaving: false,
      error: "boom",
      save: jest.fn(),
      refresh: jest.fn(),
    });
    render(<UserConfigsPage />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(screen.getByText("boom")).toBeInTheDocument();
  });

  it("reloads with an explicit user selection", async () => {
    const u = userEvent.setup();
    render(<UserConfigsPage />);
    await u.selectOptions(screen.getByLabelText("Partner"), P);
    await u.selectOptions(screen.getByLabelText("View config for"), U);
    await waitFor(() => expect(mockedUseUserConfigs).toHaveBeenLastCalledWith(U));
  });

  it("filters the target-user list by search", async () => {
    const u = userEvent.setup();
    mockedUsePartnerUsers.mockReturnValue({
      users: [
        {
          id: U,
          name: "Bob",
          email: "bob@x.com",
          phone_number: "",
          role: "Viewer",
          role_hierarchy: 5,
        },
        {
          id: "33333333-3333-3333-3333-333333333333",
          name: "Cara",
          email: "cara@x.com",
          phone_number: "",
          role: "Viewer",
          role_hierarchy: 5,
        },
      ],
      isLoading: false,
      error: null,
    });
    render(<UserConfigsPage />);
    await u.selectOptions(screen.getByLabelText("Partner"), P);
    const list = screen.getByRole("list", { name: "Target users" });
    expect(within(list).getByText(/bob@x.com/)).toBeInTheDocument();
    expect(within(list).getByText(/cara@x.com/)).toBeInTheDocument();

    await u.type(screen.getByLabelText("Apply to users"), "cara");
    expect(within(list).queryByText(/bob@x.com/)).not.toBeInTheDocument();
    expect(within(list).getByText(/cara@x.com/)).toBeInTheDocument();
  });
});
