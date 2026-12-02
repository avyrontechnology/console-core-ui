# Tasks: Users Module UI Revamp & Fixed-Height Responsive Tables

Specification: `specs/active/users-revamp/spec.md`
Status: `In Progress`

---

## Phase 1: Contract, Types & Endpoints

- [x] Verify existing API endpoints in `lib/endpoints.ts` (`USERS`, `USER_BY_ID`, `USER_CREATE`, `USER_UPDATE`, `USER_DELETE`, `ROLES`)
- [x] Verify backend mirror interfaces in `types/user.ts` and Zod schemas in `features/users/schema.ts`
- [x] Validate specification with `npm run factory:spec specs/active/users-revamp`

## Phase 2: Shared Table, Topbar & UI Primitives

- [x] Add `containerClassName` support to `Table` in `components/ui/table.tsx` for sticky headers inside scrollable containers
- [x] Add semantic tone styles in `components/ui/badge.tsx`
- [x] Upgrade `components/ui/DataTable.tsx` to shadcn `Table` with fixed responsive height, sticky header, `Skeleton` loading state, `Empty` state, `getRowKey`, `onRowClick`, and `embedded` mode
- [x] Align standalone console tables (`AuditLogTable`, `OrderHistoryTable`, `PaymentHistoryTable`, `WalletTransactionTable`) to fixed-height responsive shadcn `Table`
- [x] Shift module name into persistent `AdminTopbar` (`lib/navigation.ts`, `components/AdminTopbar.tsx`, `app/(admin)/layout.tsx`) across every page under each module

## Phase 3: Shadcn UI Components & Page Composition

- [x] Revamp `features/users/components/UserTable.tsx` with `Avatar`, designation, role lookup `Badge`, semantic status `Badge`, `Button`, and `DropdownMenu` actions
- [x] Revamp `features/users/components/UserForm.tsx` strictly using shadcn `Field`, `Input`, `NativeSelect`, `Button`, `Alert`, and password toggle
- [x] Revamp `app/(admin)/users/page.tsx` with workspace actions bar, KPI cards, search & status/role filter bar, fixed-height table, bounded pagination, page-size selector, quick status toggle, and `AlertDialog` delete confirmation
- [x] Revamp `app/(admin)/users/new/page.tsx` and `app/(admin)/users/[id]/page.tsx` using strict shadcn primitives and responsive cards
- [x] Verify zero raw HTML form controls (`<button>`, `<input>`, `<select>`, `<textarea>`) exist in `features/users/` and `app/(admin)/users/`

## Phase 4: Acceptance Criteria & Coverage Verification

- [x] Update and expand tests in `components/AdminTopbar.test.tsx`, `features/users/components/UserTable.test.tsx`, `UserForm.test.tsx`, `app/(admin)/users/page.test.tsx`, and `app/(admin)/users/pages.test.tsx`
- [x] Verify Scenario 1 (Fixed-height responsive table & bounded pagination)
- [x] Verify Scenario 2 (Search/filter toolbar, empty states, status toggle & AlertDialog delete)
- [x] Verify Scenario 3 (Create & edit flows with strict shadcn validation & errors)
- [x] Verify Scenario 4 (Unauthorized access gate via `ProtectedRoute`)
- [x] Verify Jest test coverage meets thresholds (>= 85% statements/lines, >= 80% functions)

## Phase 5: Software Factory Loop & Sign-off

- [x] Run `npm run factory:loop users-revamp` and ensure all 4 harnesses pass
- [x] Run `npm run typecheck` (0 errors)
- [x] Run `npm run lint` (0 errors)
- [x] Complete feature transition: `npm run factory:complete users-revamp`
