import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ApiKeysPage from "@/app/(admin)/api-keys/page";
import { useApiKey, useInactivateKey, useRotateKey, useUpdateKey } from "@/features/api-keys/hooks";
import { usePartners } from "@/features/partners/hooks";

jest.mock("@/features/api-keys/hooks", () => ({
  useApiKey: jest.fn(),
  useInactivateKey: jest.fn(),
  useRotateKey: jest.fn(),
  useUpdateKey: jest.fn(),
}));

jest.mock("@/features/partners/hooks", () => ({
  usePartners: jest.fn(),
}));

jest.mock("next-auth/react", () => ({
  useSession: () => ({
    data: { partnerInfo: { partner_id: "p1", partner_name: "Acme" } },
    status: "authenticated",
  }),
}));

jest.mock("@/components/ProtectedRoute", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const key = {
  id: "1",
  key: "abcd1234efgh5678",
  scopes: ["console:get_all_users"],
  is_active: true,
  expires_at: null,
  partner_id: "p1",
};

describe("ApiKeysPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useApiKey as jest.Mock).mockReturnValue({
      data: key,
      isLoading: false,
      error: null,
      notFound: false,
      refresh: jest.fn(),
    });
    (useRotateKey as jest.Mock).mockReturnValue({
      rotate: jest.fn(),
      isSaving: false,
      error: null,
    });
    (useUpdateKey as jest.Mock).mockReturnValue({
      update: jest.fn(),
      isSaving: false,
      error: null,
    });
    (useInactivateKey as jest.Mock).mockReturnValue({
      inactivate: jest.fn(),
      isSaving: false,
      error: null,
    });
    (usePartners as jest.Mock).mockReturnValue({
      partners: [{ id: "p1", name: "Acme" }],
      isLoading: false,
      error: null,
    });
  });

  it("masks key and reveals on demand", async () => {
    const u = userEvent.setup();
    render(<ApiKeysPage />);
    expect(screen.queryByText("abcd1234efgh5678")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /reveal/i }));
    expect(screen.getByText("abcd1234efgh5678")).toBeInTheDocument();
  });

  it("copies key to clipboard", async () => {
    const u = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<ApiKeysPage />);
    await u.click(screen.getByRole("button", { name: /copy/i }));
    expect(writeText).toHaveBeenCalledWith("abcd1234efgh5678");
  });

  it("rotates after confirm", async () => {
    const u = userEvent.setup();
    const rotate = jest.fn().mockResolvedValue({ ...key, id: "2" });
    (useRotateKey as jest.Mock).mockReturnValue({
      rotate,
      isSaving: false,
      error: null,
    });
    render(<ApiKeysPage />);
    await u.click(screen.getByRole("button", { name: /^rotate key$/i }));
    await u.click(screen.getByRole("button", { name: /^rotate$/i }));
    expect(rotate).toHaveBeenCalled();
  });

  it("saves scopes", async () => {
    const u = userEvent.setup();
    const update = jest.fn().mockResolvedValue(key);
    (useUpdateKey as jest.Mock).mockReturnValue({
      update,
      isSaving: false,
      error: null,
    });
    render(<ApiKeysPage />);
    const box = screen.getByRole("textbox");
    await u.clear(box);
    await u.type(box, "console:get_all_users");
    await u.click(screen.getByRole("button", { name: /save scopes/i }));
    expect(update).toHaveBeenCalledWith({
      scopes: ["console:get_all_users"],
    });
  });

  it("disables Deactivate when a non-own partner is selected", async () => {
    const u = userEvent.setup();
    (usePartners as jest.Mock).mockReturnValue({
      partners: [
        { id: "p1", name: "Acme" },
        { id: "p2", name: "Globex" },
      ],
      isLoading: false,
      error: null,
    });
    render(<ApiKeysPage />);
    expect(screen.getByRole("button", { name: /deactivate/i })).toBeEnabled();
    await u.selectOptions(screen.getByLabelText("Partner"), "p2");
    expect(screen.getByRole("button", { name: /deactivate/i })).toBeDisabled();
  });

  it("shows a create prompt and generates a key when the partner has none", async () => {
    const u = userEvent.setup();
    const refresh = jest.fn();
    (useApiKey as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      error: null,
      notFound: true,
      refresh,
    });
    const rotate = jest.fn().mockResolvedValue(key);
    (useRotateKey as jest.Mock).mockReturnValue({
      rotate,
      isSaving: false,
      error: null,
    });
    render(<ApiKeysPage />);
    expect(screen.getByText(/doesn't have an api key yet/i)).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /generate api key/i }));
    expect(rotate).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
  });
});
