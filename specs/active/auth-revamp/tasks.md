# Tasks: Top-Notch Authentication Screen & Middleware Revamp

Specification: `specs/active/auth-revamp/spec.md`
Status: `In Progress`

---

## Phase 1: Contract, Types & Schema

- [ ] Create `features/auth/schema.ts` defining `loginFormSchema`
- [ ] Add `pages: { signIn: "/login" }` to NextAuth configuration in `lib/auth.ts`
- [ ] Run `npm run factory:arch` to ensure architectural compliance

## Phase 2: Middleware Revamp

- [ ] Revamp `middleware.ts` to redirect authenticated users from `/login` to `/dashboard`
- [ ] Preserve `callbackUrl` in `middleware.ts` for unauthenticated requests to protected pages
- [ ] Write/update unit tests for middleware in `middleware.test.ts`

## Phase 3: Strict Shadcn UI Login Components & Page

- [ ] Implement `features/auth/components/LoginForm.tsx` strictly using shadcn UI:
  - `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`
  - `Input` with password visibility toggle using Lucide icons
  - `Button` with loading state
  - `Checkbox` for "Remember me"
  - `Alert` for error banners
- [ ] Implement split-screen visual showcase in `app/login/page.tsx` with responsive layout
- [ ] Run `npm run factory:shadcn` to verify 100% compliance with strict shadcn UI

## Phase 4: Acceptance Criteria & Tests

- [ ] Update `components/LoginForm.test.tsx` (or `features/auth/components/LoginForm.test.tsx`)
- [ ] Test Scenario 1 (Successful login and callbackUrl redirect)
- [ ] Test Scenario 2 (Authenticated user redirect from `/login`)
- [ ] Test Scenario 3 (Invalid credentials error alert)
- [ ] Test Scenario 4 (Password visibility toggle)
- [ ] Verify test coverage meets >= 85% thresholds

## Phase 5: Software Factory Loop & Sign-off

- [ ] Run `npm run factory:loop auth-revamp` and ensure all 4 harnesses pass
- [ ] Run `npm run typecheck`
- [ ] Run `npm run lint`
- [ ] Transition spec with `npm run factory:complete auth-revamp`
