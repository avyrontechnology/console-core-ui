import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login"];

/**
 * Enterprise Auth Middleware:
 * 1. Authenticated users visiting /login are redirected to /dashboard or callbackUrl.
 * 2. Unauthenticated users visiting protected routes are redirected to /login?callbackUrl=<target>.
 * 3. NextAuth handlers (/api/auth/*) and static assets are allowed through.
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isAuthenticated = !!req.auth;

  // 1. If user is already authenticated and visits /login, redirect away to destination or dashboard
  if (isAuthenticated && (pathname === "/login" || pathname.startsWith("/login/"))) {
    const callbackParam = req.nextUrl.searchParams.get("callbackUrl");
    const safeTarget =
      callbackParam && callbackParam.startsWith("/") && !callbackParam.startsWith("//")
        ? callbackParam
        : "/dashboard";
    return NextResponse.redirect(new URL(safeTarget, req.url));
  }

  // 2. Allow authenticated users, NextAuth internal endpoints, and public paths
  if (
    isAuthenticated ||
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    pathname.startsWith("/api/auth")
  ) {
    return NextResponse.next();
  }

  // 3. Unauthenticated request to protected route: redirect to /login with encoded callbackUrl
  const loginUrl = new URL("/login", req.url);
  const targetPath = pathname + (search || "");
  if (targetPath && targetPath !== "/" && targetPath !== "/login") {
    loginUrl.searchParams.set("callbackUrl", targetPath);
  }
  return NextResponse.redirect(loginUrl);
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
