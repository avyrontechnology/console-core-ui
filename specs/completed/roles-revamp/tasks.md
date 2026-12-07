# Tasks: Roles Module & RBAC UI Revamp

Specification: `specs/active/roles-revamp/spec.md`
Status: `Completed`

---

## Phase 1: Contract, Types, Schemas & Hooks

- [x] Validate specification with `npm run factory:spec specs/active/roles-revamp`
- [x] Harden `features/rbac/schema.ts` (reject empty `hierarchy`, support negative integers, lowercase/validate `slug`, add `updateRoleSchema` and payload mappers)
- [x] Update `features/rbac/hooks.ts` (`useRole` `refresh()` + null-id reset, `usePermissionList` loading/refresh)

## Phase 2: Strict Shadcn UI Components (`features/rbac/components/`)

- [x] Revamp `features/rbac/components/RoleTable.tsx` with `Avatar`, monospace slug pill, `hierarchy` and scope `Badge`s, semantic status `Badge`, `Button`, and `DropdownMenu` actions
- [x] Revamp `features/rbac/components/RoleForm.tsx` strictly using shadcn `Field`, `Input`, `Textarea`, `Switch`, `Button`, and `Alert` (supporting `"create"` and `"edit"` modes)
- [x] Revamp `features/rbac/components/PermissionMatrix.tsx` strictly using shadcn `Checkbox`, `Label`, `Card`, `Badge`, `Button`, and `Empty` with category counts, modified indicators, and bulk toggles

## Phase 3: Admin Pages Composition (`app/(admin)/roles/`)

- [x] Revamp `app/(admin)/roles/page.tsx` with workspace bar, 4 KPI cards, search/status/scope toolbar, hierarchy sorting, fixed-height `RoleTable`, bounded pagination footer, and `AlertDialog` deletion
- [x] Revamp `app/(admin)/roles/new/page.tsx` with back button, `PageHeader`, `RoleForm` `Card`, and Role & Hierarchy Guide `Card`
- [x] Revamp `app/(admin)/roles/[id]/page.tsx` with `RoleDetailSkeleton`, Hero Summary `Card`, in-place `RoleForm` edit card, searchable/filterable `PermissionMatrix` card with dirty tracking & refresh, metadata sidebar `Card`, and `AlertDialog` delete flow
- [x] Revamp `app/(admin)/roles/matrix/page.tsx` with KPI cards, search/category toolbar, and `Tabs` (`Comparison Grid` cross-role table + `By Role` breakdown)
- [x] Verify zero raw HTML form controls (`<button>`, `<input>`, `<select>`, `<textarea>`) exist across `features/rbac/` and `app/(admin)/roles/`

## Phase 4: Acceptance Criteria & Coverage Verification

- [x] Add `features/rbac/schema.test.ts` and expand `features/rbac/hooks.test.tsx`
- [x] Expand `features/rbac/components/RbacComponents.test.tsx` (strict shadcn `Checkbox`, `DropdownMenu`, `RoleForm` create/edit, bulk toggles, empty/loading states)
- [x] Add `app/(admin)/roles/page.test.tsx` and expand `app/(admin)/roles/pages.test.tsx`
- [x] Verify all acceptance criteria scenarios and Jest coverage thresholds (>= 85% statements/lines, >= 80% functions)

## Phase 5: Software Factory Loop & Sign-off

- [x] Run `npm run factory:loop roles-revamp` and ensure all 4 harnesses pass
- [x] Run `npm run typecheck`, `npm run lint`, and `npm run build` (0 errors)
- [x] Complete feature transition: `npm run factory:complete roles-revamp`
