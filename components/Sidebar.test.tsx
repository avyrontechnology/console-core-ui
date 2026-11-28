import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { signOut, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";

import Sidebar from "@/components/Sidebar";

jest.mock("next-auth/react", () => ({
  useSession: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

const mockedUseSession = useSession as jest.Mock;
const mockedSignOut = signOut as jest.Mock;
const mockedUsePathname = usePathname as jest.Mock;

describe("Sidebar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUsePathname.mockReturnValue("/dashboard");
    mockedUseSession.mockReturnValue({ data: null, status: "unauthenticated" });
  });

  it("renders navigation items with active link", () => {
    render(<Sidebar />);

    expect(screen.getByText("Console Core")).toBeInTheDocument();
    expect(screen.getByText("Administration")).toBeInTheDocument();

    const dashboardLink = screen.getByRole("link", { name: "Dashboard" });
    expect(dashboardLink).toBeInTheDocument();
    expect(dashboardLink).toHaveAttribute("aria-current", "page");

    const usersLink = screen.getByRole("link", { name: "Users" });
    expect(usersLink).toBeInTheDocument();
    expect(usersLink).not.toHaveAttribute("aria-current");
  });

  it("displays fallback user label when unauthenticated", () => {
    render(<Sidebar />);
    expect(screen.getByText("Signed in as superadmin")).toBeInTheDocument();
  });

  it("displays user name and email when authenticated", () => {
    mockedUseSession.mockReturnValue({
      data: {
        user: {
          name: "Jane Doe",
          email: "jane@avyron.com",
        },
      },
      status: "authenticated",
    });

    render(<Sidebar />);
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("jane@avyron.com")).toBeInTheDocument();
  });

  it("renders Logout button and triggers signOut with /login callback on click", async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    const logoutButton = screen.getByRole("button", { name: /logout/i });
    expect(logoutButton).toBeInTheDocument();

    await user.click(logoutButton);
    expect(mockedSignOut).toHaveBeenCalledTimes(1);
    expect(mockedSignOut).toHaveBeenCalledWith({ callbackUrl: "/login" });
  });

  it("collapses and expands when clicking the toggle button", async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    // Initially expanded by default
    expect(screen.getByText("Console Core")).toBeInTheDocument();
    const collapseButton = screen.getByRole("button", { name: /collapse sidebar/i });
    expect(collapseButton).toBeInTheDocument();

    // Click to collapse
    await user.click(collapseButton);
    expect(screen.queryByText("Administration")).not.toBeInTheDocument();

    const expandButton = screen.getByRole("button", { name: /expand sidebar/i });
    expect(expandButton).toBeInTheDocument();

    // Click to expand
    await user.click(expandButton);
    expect(screen.getByText("Console Core")).toBeInTheDocument();
    expect(screen.getByText("Administration")).toBeInTheDocument();
  });
});
