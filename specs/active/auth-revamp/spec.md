# Specification: Top-Notch Authentication Screen & Middleware Revamp

| Field            | Value                                 |
| :--------------- | :------------------------------------ |
| **Feature Slug** | `auth-revamp`                         |
| **Domain**       | `features/auth`                       |
| **Status**       | `Draft`                               |
| **Author**       | `Console Core Team`                   |
| **Target Route** | `app/login/page.tsx`                  |
| **RBAC Slugs**   | `console:get_partner_dashboard_cards` |

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

The current login screen is an unstyled, generic prototype:

- Visuals: Single unstyled box centered on a dark blue background with raw HTML controls (`<input>`, `<button>`) failing the strict shadcn UI rule.
- Authentication Flow: Does not support `callbackUrl` redirects, password visibility toggle, accessible error alerts, or session persistence indicators.
- Middleware: Authenticated users visiting `/login` are not redirected to `/dashboard`; unauthenticated users redirected to `/login` do not preserve the target URL in `callbackUrl`.

### 1.2 User Personas & Use Cases

- **B2B Console Administrator**: Signs into the console securely with professional enterprise-grade UX, clear feedback for invalid credentials, and immediate redirect to their intended destination (`callbackUrl`).
- **Session Restored User**: Visiting `/login` while logged in is seamlessly redirected to `/dashboard`.

### 1.3 Goals & Non-Goals

- **Goals**:
  - Deliver a top-notch modern enterprise split-screen authentication experience (Branded platform showcase on left / Focused authentication card on right; collapses smoothly on mobile).
  - Strictly use shadcn UI components (`Button`, `Card`, `Input`, `Field`, `Checkbox`, `Alert`, `Badge`).
  - Password visibility toggle (Show/Hide) with Lucide icons.
  - Proper redirect flow with `callbackUrl` query parameter preservation and decoding.
  - Revamped `middleware.ts`: Redirect authenticated users away from `/login`; preserve target URL in `callbackUrl` when redirecting to `/login`.
  - Add `pages: { signIn: "/login" }` to NextAuth configuration.
- **Non-Goals**:
  - OAuth or social login providers (console-core backend is password-only JWT via `do_login`).

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

```typescript
ENDPOINTS.LOGIN = (svcName = "console") => `/console-service/v1/do_login?svc_name=${svcName}`;
ENDPOINTS.HOMEPAGE_DETAILS = () => `/console-service/v1/partner_homepage_details`;
```

- **HTTP Method**: `POST` for `do_login` with `{ credential, password }`; `GET` for `partner_homepage_details` with `Bearer <access_token>`.

### 2.2 Data Types & Pydantic Schema Mirror (`types/api.ts`)

```typescript
export interface LoginResponse {
  access_token: string;
}

export interface HomepageData {
  user_info: { id: string; name: string; email: string };
  partner_info: PartnerInfo;
  services_info: Record<string, unknown>;
  user_permissions: string[];
}
```

### 2.3 Form Validation Schema (`features/auth/schema.ts`)

```typescript
import { z } from "zod";

export const loginFormSchema = z.object({
  email: z.string().min(1, "Email is required").email("Please enter a valid work email"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().default(false),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
```

---

## 3. Strict Shadcn UI Component Manifest

| Shadcn Component                                                                  | Import Path                | Purpose in this Feature                                                        |
| :-------------------------------------------------------------------------------- | :------------------------- | :----------------------------------------------------------------------------- |
| `Button`                                                                          | `@/components/ui/button`   | Primary submission button with loading spinner, and password visibility toggle |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | `@/components/ui/card`     | Authentication container card                                                  |
| `Input`                                                                           | `@/components/ui/input`    | Email and password inputs                                                      |
| `Field`, `FieldLabel`, `FieldError`                                               | `@/components/ui/field`    | Accessible form label and error message wrapper                                |
| `Checkbox`                                                                        | `@/components/ui/checkbox` | "Remember me / Keep me signed in" option                                       |
| `Alert`, `AlertDescription`                                                       | `@/components/ui/alert`    | In-line credential error alert with alert icon                                 |
| `Badge`                                                                           | `@/components/ui/badge`    | Version / Environment pill (e.g. "v1.0 Production")                            |

---

## 4. UI/UX State Matrix

| State                   | Trigger Condition                             | Visual Presentation & Shadcn Elements                                                                                                      |
| :---------------------- | :-------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| **Idle**                | Form mounted                                  | Split screen with Avyron Console brand showcase on left, crisp shadcn Card on right. Inputs empty or focused.                              |
| **Submitting**          | Submit button clicked                         | Button shows spinning indicator with `Signing in…` text, inputs disabled to prevent double submit.                                         |
| **Invalid Credentials** | NextAuth returns `error: "CredentialsSignin"` | Destructive `Alert` displayed above inputs with clear feedback: "Invalid email or password. Please verify your credentials and try again." |
| **Network Error**       | Fetch fails or server offline                 | Destructive `Alert` displayed: "Unable to reach the authentication server. Please check your connection."                                  |
| **Success**             | `signIn` succeeds (`result.ok === true`)      | Button shows checkmark, immediately redirects to `callbackUrl` (or `/dashboard`).                                                          |

---

## 5. Middleware Architecture Revamp (`middleware.ts`)

```typescript
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isAuthenticated = !!req.auth;

  // 1. If user is authenticated and attempts to visit /login, redirect to dashboard or callbackUrl
  if (isAuthenticated && (pathname === "/login" || pathname.startsWith("/login/"))) {
    const callbackUrl = req.nextUrl.searchParams.get("callbackUrl") || "/dashboard";
    return NextResponse.redirect(new URL(callbackUrl, req.url));
  }

  // 2. Allow public routes, NextAuth handlers, and static files
  if (
    isAuthenticated ||
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    pathname.startsWith("/api/auth")
  ) {
    return NextResponse.next();
  }

  // 3. Unauthenticated access to protected route: redirect to /login with encoded callbackUrl
  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(loginUrl);
});
```

---

## 6. Acceptance Criteria (Gherkin Format)

### Scenario 1: Successful Login with Callback Redirect

- **Given** an unauthenticated user navigates to `/partners?status=active`
- **When** middleware intercepts the request
- **Then** the user is redirected to `/login?callbackUrl=%2Fpartners%3Fstatus%3Dactive`
- **When** the user inputs valid credentials and submits
- **Then** `signIn("credentials", ...)` is called
- **And** the user is redirected back to `/partners?status=active`

### Scenario 2: Authenticated User Visiting /login

- **Given** an authenticated user session
- **When** the user navigates directly to `/login`
- **Then** middleware immediately redirects them to `/dashboard`

### Scenario 3: Invalid Credentials Feedback

- **Given** invalid email or password
- **When** the user clicks "Sign in"
- **Then** a shadcn destructive `Alert` displays "Invalid email or password"
- **And** inputs remain editable with password cleared

### Scenario 4: Password Visibility Toggle

- **Given** a typed password
- **When** clicking the eye toggle button
- **Then** the input type toggles between `password` and `text`
- **And** the toggle button uses shadcn `Button` with variant `ghost`
