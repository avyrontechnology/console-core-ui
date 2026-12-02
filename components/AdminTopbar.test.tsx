import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";

import AdminTopbar from "@/components/AdminTopbar";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const mockedUsePathname = usePathname as jest.Mock;

describe("AdminTopbar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders module name and group on root module route", () => {
    mockedUsePathname.mockReturnValue("/users");
    render(<AdminTopbar />);

    expect(screen.getByRole("heading", { name: "Users" })).toBeInTheDocument();
    expect(screen.getByText("Access")).toBeInTheDocument();
    expect(screen.getByText("Production")).toBeInTheDocument();
    expect(screen.getByText("Console")).toBeInTheDocument();
  });

  it("persists module name as a link across module sub-pages", () => {
    mockedUsePathname.mockReturnValue("/users/new");
    const { rerender } = render(<AdminTopbar />);

    const moduleLink = screen.getByRole("link", { name: "Users" });
    expect(moduleLink).toHaveAttribute("href", "/users");
    expect(screen.getByText("New user")).toBeInTheDocument();

    mockedUsePathname.mockReturnValue("/users/123e4567");
    rerender(<AdminTopbar />);
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("href", "/users");
    expect(screen.getByText("Details")).toBeInTheDocument();
  });

  it("falls back cleanly on unknown routes", () => {
    mockedUsePathname.mockReturnValue("/unknown-route");
    render(<AdminTopbar />);
    expect(screen.getByText("Console Core")).toBeInTheDocument();
  });
});
