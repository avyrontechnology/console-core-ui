import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import NewPartnerPage from "@/app/(admin)/partners/new/page";
import PartnerDetailPage from "@/app/(admin)/partners/[id]/page";
import { usePartnerMeta, useSavePartnerMeta } from "@/features/partner-meta/hooks";
import {
  useCreatePartner,
  useDeletePartner,
  usePartner,
  useTogglePartnerActivation,
  useUpdatePartner,
} from "@/features/partners/hooks";

jest.mock("@/features/partners/hooks", () => ({
  useCreatePartner: jest.fn(),
  useDeletePartner: jest.fn(),
  usePartner: jest.fn(),
  useTogglePartnerActivation: jest.fn(),
  useUpdatePartner: jest.fn(),
}));

jest.mock("@/features/partner-meta/hooks", () => ({
  usePartnerMeta: jest.fn(),
  useSavePartnerMeta: jest.fn(),
}));

jest.mock("@/features/partner-configs/components/PartnerConfigCard", () => ({
  PartnerConfigCard: () => <div data-testid="partner-config-card" />,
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

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useParams: () => ({ id: "1" }),
}));

const partner = {
  id: "1",
  name: "Acme",
  company_legal_name: "Acme Corp",
  gst_no: "27AABCU9603R1ZM",
  cin_no: "U72900MH2020PTC123456",
  email: "ops@acme.com",
  phone_number: "+919999999999",
  description: "Partner org",
  is_active: true,
  active_license: 3,
  partner_status: "VERIFIED",
};

describe("partner new and detail pages", () => {
  const refresh = jest.fn().mockResolvedValue(undefined);
  const refreshMeta = jest.fn().mockResolvedValue(undefined);
  const update = jest.fn().mockResolvedValue(partner);
  const remove = jest.fn().mockResolvedValue(undefined);
  const toggle = jest.fn().mockResolvedValue({ ...partner, is_active: false });
  const saveMeta = jest.fn().mockResolvedValue({ id: "m1" });

  beforeEach(() => {
    jest.clearAllMocks();
    (usePartner as jest.Mock).mockReturnValue({
      data: partner,
      isLoading: false,
      error: null,
      refresh,
    });
    (usePartnerMeta as jest.Mock).mockReturnValue({
      data: {
        id: "m1",
        type_of_business: "SaaS",
        years_in_business: 4,
        annual_revenue: 500000,
        is_talko_enabled: true,
      },
      isLoading: false,
      error: null,
      refresh: refreshMeta,
    });
    (useSavePartnerMeta as jest.Mock).mockReturnValue({
      save: saveMeta,
      isSaving: false,
      error: null,
    });
    (useUpdatePartner as jest.Mock).mockReturnValue({
      update,
      isSaving: false,
      error: null,
    });
    (useDeletePartner as jest.Mock).mockReturnValue({
      remove,
      isSaving: false,
      error: null,
    });
    (useTogglePartnerActivation as jest.Mock).mockReturnValue({
      toggle,
      isSaving: false,
      error: null,
    });
  });

  it("new page renders onboarding guide and submits form", async () => {
    const u = userEvent.setup({ delay: null });
    const create = jest.fn().mockResolvedValue({ id: "9" });
    (useCreatePartner as jest.Mock).mockReturnValue({
      create,
      isSaving: false,
      error: null,
    });
    render(<NewPartnerPage />);
    expect(screen.getByText(/onboarding guide/i)).toBeInTheDocument();
    await u.type(screen.getByLabelText(/^name$/i), "Acme");
    await u.type(screen.getByLabelText(/company legal name/i), "Acme Corp");
    await u.click(screen.getByRole("button", { name: /create partner/i }));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ name: "Acme" }));
    expect(mockPush).toHaveBeenCalledWith("/partners");
  });

  it("detail page renders loading skeleton and error alert", () => {
    (usePartner as jest.Mock).mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refresh,
    });

    const { unmount } = render(<PartnerDetailPage />);
    expect(screen.getByRole("status", { name: /loading partner details/i })).toBeInTheDocument();
    unmount();

    (usePartner as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      error: "Partner unavailable",
      refresh,
    });
    render(<PartnerDetailPage />);
    expect(screen.getByText("Partner unavailable")).toBeInTheDocument();
  });

  it("detail page saves partner edits in place and refreshes", async () => {
    const u = userEvent.setup({ delay: null });
    render(<PartnerDetailPage />);
    expect(screen.getByRole("heading", { name: "Acme" })).toBeInTheDocument();
    expect(screen.getByText("VERIFIED")).toBeInTheDocument();

    await u.clear(screen.getByLabelText(/^name$/i));
    await u.type(screen.getByLabelText(/^name$/i), "Acme2");
    await u.clear(screen.getByLabelText(/contact email/i));
    await u.type(screen.getByLabelText(/contact email/i), "new@acme.com");
    await u.click(screen.getByRole("button", { name: /^save$/i }));
    expect(update).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ name: "Acme2", email: "new@acme.com" }),
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("detail page toggles activation via button and switch and saves partner meta", async () => {
    const u = userEvent.setup({ delay: null });
    render(<PartnerDetailPage />);

    await u.click(screen.getByRole("button", { name: /^deactivate$/i }));
    expect(toggle).toHaveBeenCalledWith("1", false);

    await u.click(screen.getByRole("switch", { name: /partner active/i }));
    expect(toggle).toHaveBeenCalledTimes(2);

    await u.click(screen.getByRole("button", { name: /save meta/i }));
    expect(saveMeta).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ type_of_business: "SaaS" }),
      true,
    );
    expect(refreshMeta).toHaveBeenCalled();
  });

  it("detail page deletes after AlertDialog confirmation and copies Partner ID", async () => {
    const u = userEvent.setup({ delay: null });
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<PartnerDetailPage />);

    await u.click(screen.getByRole("button", { name: /copy partner id/i }));
    expect(writeText).toHaveBeenCalledWith("1");

    await u.click(screen.getByRole("button", { name: /^delete$/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(/this action cannot be undone/i)).toBeInTheDocument();
    await u.click(within(dialog).getByRole("button", { name: /^delete$/i }));
    expect(remove).toHaveBeenCalledWith("1");
    expect(mockPush).toHaveBeenCalledWith("/partners");
  });
});
