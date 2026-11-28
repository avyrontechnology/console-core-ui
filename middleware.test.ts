interface MockRequest {
  auth?: unknown;
  url: string;
  nextUrl: {
    pathname: string;
    search: string;
    searchParams: URLSearchParams;
  };
}

type MiddlewareHandler = (req: MockRequest) => unknown;

jest.mock("@/lib/auth", () => ({
  auth: (fn: MiddlewareHandler) => {
    (globalThis as unknown as { __capturedHandler?: MiddlewareHandler }).__capturedHandler = fn;
    return fn;
  },
}));

import "./middleware";

const getHandler = () =>
  (globalThis as unknown as { __capturedHandler: MiddlewareHandler }).__capturedHandler;

function createMockRequest({
  pathname,
  search = "",
  auth = null,
}: {
  pathname: string;
  search?: string;
  auth?: unknown;
}) {
  const url = `http://localhost:3000${pathname}${search}`;
  const searchParams = new URLSearchParams(search);
  return {
    auth,
    url,
    nextUrl: {
      pathname,
      search,
      searchParams,
    },
  };
}

describe("middleware", () => {
  it("redirects authenticated user on /login to /dashboard", () => {
    const req = createMockRequest({
      pathname: "/login",
      auth: { user: { email: "admin@avyron.ai" } },
    });
    const res = getHandler()(req) as { headers: Headers; status: number };
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("redirects authenticated user on /login to safe callbackUrl if present", () => {
    const req = createMockRequest({
      pathname: "/login",
      search: "?callbackUrl=%2Forders%2F123",
      auth: { user: { email: "admin@avyron.ai" } },
    });
    const res = getHandler()(req) as { headers: Headers; status: number };
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/orders/123");
  });

  it("ignores unsafe callbackUrl for authenticated user and redirects to /dashboard", () => {
    const req = createMockRequest({
      pathname: "/login",
      search: "?callbackUrl=//attacker.com",
      auth: { user: { email: "admin@avyron.ai" } },
    });
    const res = getHandler()(req) as { headers: Headers; status: number };
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("redirects unauthenticated user from protected route to /login with callbackUrl", () => {
    const req = createMockRequest({
      pathname: "/partners",
      search: "?status=active",
      auth: null,
    });
    const res = getHandler()(req) as { headers: Headers; status: number };
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?callbackUrl=%2Fpartners%3Fstatus%3Dactive",
    );
  });

  it("allows unauthenticated user to access /login", () => {
    const req = createMockRequest({
      pathname: "/login",
      auth: null,
    });
    const res = getHandler()(req) as { headers: Headers; status: number };
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("allows access to /api/auth routes", () => {
    const req = createMockRequest({
      pathname: "/api/auth/session",
      auth: null,
    });
    const res = getHandler()(req) as { headers: Headers; status: number };
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});
