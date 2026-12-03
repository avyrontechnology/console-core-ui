import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PartnersPage from "@/app/(admin)/partners/page";
import {
  useDeletePartner,
  usePartners,
  useTogglePartnerActivation,
} from "@/features/partners/hooks";
import type { Partner } from "@/types/partner";

jest.mock("@/features/partners/hooks", () => ({
  usePartners: jest.fn(),
  useDeletePartner: jest.fn(),
  useTogglePartnerActivation: jest.fn(),
}));

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const mockedUsePartners = usePartners as jest.Mock;
const mockedUseToggle = useTogglePartnerActivation as jest.Mock;
const mockedUseDelete = useDeletePartner as jest.Mock;

const samplePartners: Partner[] = [
  {
    id: "p1",
    name: "Console Default",
    company_legal_name: "Console Default Pvt Ltd",
    gst_no: "27AABCU9603R1ZM",
    active_license: 10,
    is_active: true,
  },
  {
    id: "p2",
    name: "Beta Logistics",
    company_legal_name: "Beta Logistics LLP",
    gst_no: "",
    active_license: 4,
    is_active: false,
  },
];

function makeManyPartners(count: number): Partner[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p-${idx + 1}`,
    name: `Partner ${idx + 1}`,
    company_legal_name: `Partner Legal ${idx + 1}`,
    active_license: 2,
    is_active: idx % 2 === 0,
  }));
}

describe("PartnersPage", () => {
  const refresh = jest.fn().mockResolvedValue(undefined);
  const toggle = jest.fn().mockResolvedValue({});
  const remove = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseToggle.mockReturnValue({ toggle, isSaving: false, error: null });
    mockedUseDelete.mockReturnValue({ remove, isSaving: false, error: null });
  });

  it("renders KPI summary, table, and bounded pagination", () => {
    mockedUsePartners.mockReturnValue({
      partners: samplePartners,
      totalCount: 2,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);
    expect(screen.getByText("2 partners in this workspace")).toBeInTheDocument();
    expect(screen.getByText("Console Default")).toBeInTheDocument();
    expect(screen.getByText("Beta Logistics")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–2 of 2 partners")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });

  it("renders loading and error states with retry", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUsePartners.mockReturnValue({
      partners: [],
      totalCount: 0,
      isLoading: true,
      error: null,
      refresh,
    });
    const { unmount } = render(<PartnersPage />);
    expect(screen.getByText(/loading partners/i)).toBeInTheDocument();
    unmount();

    mockedUsePartners.mockReturnValue({
      partners: [],
      totalCount: 0,
      isLoading: false,
      error: "Service down",
      refresh,
    });
    render(<PartnersPage />);
    expect(screen.getByText("Service down")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(refresh).toHaveBeenCalled();
  });

  it("filters by status", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUsePartners.mockReturnValue({
      partners: samplePartners,
      totalCount: 2,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);

    await user.click(screen.getByRole("button", { name: "Inactive" }));
    expect(screen.getByText("Beta Logistics")).toBeInTheDocument();
    expect(screen.queryByText("Console Default")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(screen.getByText("Console Default")).toBeInTheDocument();
    expect(screen.queryByText("Beta Logistics")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByText("Beta Logistics")).toBeInTheDocument();
  });

  it("searches partners, clears filters, and shows empty CTA when zero partners exist", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUsePartners.mockReturnValue({
      partners: samplePartners,
      totalCount: 2,
      isLoading: false,
      error: null,
      refresh,
    });
    const { unmount } = render(<PartnersPage />);

    await user.type(screen.getByLabelText(/search partners/i), "27AABCU");
    expect(screen.getByText("Console Default")).toBeInTheDocument();
    expect(screen.queryByText("Beta Logistics")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear search/i }));
    expect(screen.getByText("Beta Logistics")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search partners/i), "nope");
    expect(screen.getByText("No matching partners")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByText("Console Default")).toBeInTheDocument();
    unmount();

    mockedUsePartners.mockReturnValue({
      partners: [],
      totalCount: 0,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);
    expect(screen.getByText("No partners found")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /new partner/i })).toHaveLength(2);
  });

  it("supports pagination and rows-per-page selection", async () => {
    const user = userEvent.setup({ delay: null });
    const many = makeManyPartners(11);
    mockedUsePartners.mockReturnValue({
      partners: many,
      totalCount: 11,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);

    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/rows per page/i), "10");
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–10 of 11 partners")).toBeInTheDocument();
    expect(screen.getByText("Partner 1")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByText("Partner 11")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /previous/i }));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("handles refresh and view navigation", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUsePartners.mockReturnValue({
      partners: [samplePartners[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);

    await user.click(screen.getByRole("button", { name: /refresh/i }));
    expect(refresh).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /view/i }));
    expect(mockPush).toHaveBeenCalledWith("/partners/p1");
  });

  it("handles activation toggle and error feedback from row menu", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUsePartners.mockReturnValue({
      partners: [samplePartners[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /deactivate partner/i }));
    expect(toggle).toHaveBeenCalledWith("p1", false);

    toggle.mockRejectedValueOnce(new Error("Toggle denied"));
    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /deactivate partner/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Toggle denied");
  });

  it("handles AlertDialog delete confirmation", async () => {
    const user = userEvent.setup({ delay: null });
    mockedUsePartners.mockReturnValue({
      partners: [samplePartners[0]],
      totalCount: 1,
      isLoading: false,
      error: null,
      refresh,
    });
    render(<PartnersPage />);

    await user.click(screen.getByRole("button", { name: "Actions for Console Default" }));
    await user.click(screen.getByRole("menuitem", { name: /delete partner/i }));
    expect(screen.getByText(/this action cannot be undone/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(remove).toHaveBeenCalledWith("p1");
  });
});
