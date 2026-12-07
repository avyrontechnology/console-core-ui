# Specification: Roles Module & RBAC UI Revamp

| Field            | Value                                                                                                                                     |
| :--------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| **Feature Slug** | `roles-revamp`                                                                                                                            |
| **Domain**       | `features/rbac`                                                                                                                           |
| **Status**       | `In Progress`                                                                                                                             |
| **Author**       | `Console Core Team`                                                                                                                       |
| **Target Route** | `app/(admin)/roles/page.tsx`                                                                                                              |
| **RBAC Slugs**   | `console:get_roles`, `console:create_role`, `console:get_role_by_id`, `console:update_role`, `console:get_default_role_permission_matrix` |

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

The existing Roles & RBAC experience (`app/(admin)/roles/*` and `features/rbac/*`) suffers from several visual, functional, and Software Factory compliance issues:

- **Shadcn Harness Violations**: `RoleTable` uses a raw `<button>` for row selection, `RoleForm` uses legacy `<TextField>` (raw `<input>`) and a raw `<button>`, and `PermissionMatrix` uses raw `<input type="checkbox">`, causing `shadcn-harness` failures.
- **Missing Role Edit & Internal Scope Support**: `UpdateRoleInput`, `rbacApi.updateRole`, and `useUpdateRole` already exist in the codebase, yet `/roles/[id]` provides no edit UI for updating `name`, `slug`, `hierarchy`, or `description`. `RoleForm` also omits `is_internal` on role creation even though `CreateRoleInput` and `createRoleSchema` support it.
- **Hierarchy Coercion Bug**: `createRoleSchema` uses `z.coerce.number().int()` for `hierarchy`, silently coercing an empty input (`""`) into `0` (a valid seniority tier such as Super Admin) instead of rejecting blank submissions.
- **Bare Directory & Detail UX**: `/roles` renders a duplicate `<h1>Roles</h1>` below `AdminTopbar` (`Access > Roles`), uses raw `<Link>` buttons (`bg-black`), and lacks KPI summary cards, search/status/scope filtering, hierarchy ordering, semantic `Badge`s, row `DropdownMenu` actions, `AlertDialog` deletion, and bounded pagination. `/roles/[id]` uses legacy `ConfirmDialog`, raw loading text, and lacks dirty-change tracking, category bulk toggles, and matrix refresh after saving permissions.
- **Flat Global Matrix**: `/roles/matrix` renders all roles sequentially with no search, category filter, KPI summary, or cross-role comparison matrix grid.

### 1.2 User Personas & Use Cases

- **Console Administrator**: Browses workspace roles sorted by seniority hierarchy inside a fixed-height sticky-header directory, filters by status and scope (`Internal` vs `Standard`), inspects role metadata, edits role definitions in place, toggles action permissions by category, and safely deletes roles via `AlertDialog`.
- **Security / Access Architect**: Creates new roles with validated seniority numbers and internal scope controls, and audits default permissions across every role in the cross-role Comparison Grid on `/roles/matrix`.

### 1.3 Goals & Non-Goals

- **Goals**:
  - Revamp `/roles`, `/roles/new`, `/roles/[id]`, `/roles/matrix`, `RoleTable`, `RoleForm`, and `PermissionMatrix` using 100% strict shadcn UI primitives and the Console Core warm-glass + indigo brand aesthetic.
  - Fix the `hierarchy` empty-string coercion bug, add `updateRoleSchema` and payload builders, add `refresh()` + null-id reset to `useRole`, and add `isLoading` + `refresh()` to `usePermissionList`.
  - Wire full in-place role editing (`useUpdateRole`) and partner-scoped action permission saving with dirty-change tracking and category bulk toggles on `/roles/[id]`.
  - Upgrade `/roles/matrix` with KPI summary cards, search/category filters, and a cross-role **Comparison Grid** tab alongside **By Role** cards.
- **Non-Goals**:
  - Modifying backend REST URLs or calling `/permission` (`console:get_all_permission`) on `/roles/matrix`, which is gated solely on `console:get_default_role_permission_matrix`.

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

_Enforced Rule: All URLs must reside in `lib/endpoints.ts`._

```typescript
ENDPOINTS.ROLES_LIST = () => `/console-service/v1/role`;
ENDPOINTS.ROLE_CREATE = () => `/console-service/v1/role`;
ENDPOINTS.ROLE_BY_ID = (id: string) => `/console-service/v1/role/${id}`;
ENDPOINTS.ROLE_UPDATE = (id: string) => `/console-service/v1/role/${id}`;
ENDPOINTS.ROLE_DELETE = (id: string) => `/console-service/v1/role/${id}`;
ENDPOINTS.PERMISSIONS_LIST = () => `/console-service/v1/permission`;
ENDPOINTS.PERMISSION_MATRIX = () => `/console-service/v1/get_permissions_for_all_roles`;
ENDPOINTS.ROLE_ACTION_PERMISSIONS = (roleId: string) =>
  `/console-service/v1/default_role_permission/role/${roleId}/action-permissions`;
```

- **HTTP Methods**: `GET` (list roles, role by ID, permissions list, permission matrix), `POST` (create role), `PATCH` (update role), `PUT` (set partner-scoped role action permissions), `DELETE` (delete role).

### 2.2 Data Types & Pydantic Schema Mirror (`types/rbac.ts`)

```typescript
export interface Role {
  id: string;
  name: string;
  slug: string;
  hierarchy?: number | null;
  description?: string | null;
  is_active: boolean;
  is_internal?: boolean | null;
}

export interface CreateRoleInput {
  name: string;
  slug: string;
  hierarchy: number;
  description: string;
  is_internal?: boolean;
}

export type UpdateRoleInput = Partial<Pick<Role, "name" | "slug" | "hierarchy" | "description">>;

export interface MatrixPermission {
  id: string;
  description?: string | null;
  display_text?: string | null;
  created_at?: number | null;
  is_default: boolean;
}

export type PermissionMatrix = Record<string, Record<string, Record<string, MatrixPermission>>>;

export interface MatrixResponse {
  default_role_permission: PermissionMatrix;
}
```

### 2.3 Form & Input Validation Schemas (`features/rbac/schema.ts`)

```typescript
export const createRoleSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(64),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(
      z
        .string()
        .min(1, "Slug is required")
        .max(64)
        .regex(/^[a-z0-9_-]+$/, "Slug must contain lowercase letters, numbers, _ or -"),
    ),
  hierarchy: requiredInt, // rejects "", null, undefined instead of coercing "" to 0
  description: z.string().trim().min(1, "Description is required").max(256),
  is_internal: z.boolean().optional(),
});

export const updateRoleSchema = createRoleSchema.omit({ is_internal: true });
```

---

## 3. Strict Shadcn UI Component Manifest

_Enforced Rule: All visual controls and primitives must strictly use shadcn UI components from `@/components/ui/`. Zero raw `<button>`, `<input>`, `<select>`, `<textarea>`, or `<dialog>` tags._

| Shadcn Component                                                                                                                                                      | Import Path                     | Purpose in this Feature                                                      |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------ | :--------------------------------------------------------------------------- |
| `Button`                                                                                                                                                              | `@/components/ui/button`        | Workspace CTAs, filter pills, row actions, pagination, bulk toggles, submits |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`                                                                                     | `@/components/ui/card`          | KPI summary cards, unified table container, role edit/detail/matrix cards    |
| `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`                                                                                             | `@/components/ui/table`         | Fixed-height sticky-header `RoleTable` and cross-role Comparison Grid        |
| `Input`                                                                                                                                                               | `@/components/ui/input`         | Search toolbars and role name/slug/hierarchy inputs                          |
| `Textarea`                                                                                                                                                            | `@/components/ui/textarea`      | Role description textarea                                                    |
| `Label`                                                                                                                                                               | `@/components/ui/label`         | Accessible labels for permission `Checkbox` rows                             |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError`                                                                                                               | `@/components/ui/field`         | Accessible form labels, helper hints, and Zod error display                  |
| `NativeSelect`, `NativeSelectOption`                                                                                                                                  | `@/components/ui/native-select` | Scope filter, category filter, role filter, and rows-per-page selector       |
| `Badge`                                                                                                                                                               | `@/components/ui/badge`         | Status (`Active`/`Inactive`), `Internal`/`Standard`, `hierarchy`, `Modified` |
| `Avatar`, `AvatarFallback`                                                                                                                                            | `@/components/ui/avatar`        | Role monogram avatar in directory rows and detail hero header                |
| `Checkbox`                                                                                                                                                            | `@/components/ui/checkbox`      | Action permission grant toggles in `PermissionMatrix`                        |
| `Switch`                                                                                                                                                              | `@/components/ui/switch`        | `is_internal` scope toggle in `RoleForm` create mode                         |
| `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`                                                                                                                      | `@/components/ui/tabs`          | `Comparison Grid` and `By Role` view switching on `/roles/matrix`            |
| `Alert`, `AlertTitle`, `AlertDescription`                                                                                                                             | `@/components/ui/alert`         | API error banners, missing partner context notice, inline save confirmations |
| `AlertDialog`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogAction`, `AlertDialogCancel` | `@/components/ui/alert-dialog`  | Safe delete confirmation modal replacing legacy `ConfirmDialog`              |
| `DropdownMenu`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuSeparator`, `DropdownMenuTrigger`                                                             | `@/components/ui/dropdown-menu` | Row quick actions (`View & edit`, `Copy Role ID`, `Copy slug`, `Delete`)     |
| `Empty`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent`                                                                                | `@/components/ui/empty`         | Centered empty and zero-match states inside `RoleTable` & `PermissionMatrix` |
| `Skeleton`                                                                                                                                                            | `@/components/ui/skeleton`      | Loading skeletons in directory table, detail page, and matrix view           |
| `Separator`                                                                                                                                                           | `@/components/ui/separator`     | Visual dividers inside detail metadata sidebar                               |

---

## 4. UI/UX State Matrix

| State                       | Trigger Condition                                                                                                             | Visual Presentation & Shadcn Elements                                                                                    |
| :-------------------------- | :---------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- |
| **Idle / Initial**          | Page mounted                                                                                                                  | Workspace bar with count + Refresh / Matrix / New role `Button`s, 4 KPI `Card`s, unified directory `Card`                |
| **Loading**                 | `isLoading === true`                                                                                                          | Fixed-height `RoleTable` renders sticky headers + `Skeleton` rows; `/roles/[id]` renders `RoleDetailSkeleton`            |
| **Empty (No Roles)**        | `roles.length === 0`                                                                                                          | Centered shadcn `Empty` panel inside fixed-height frame with "New role" `Button`                                         |
| **Empty (Filtered)**        | Search, status, or scope filter yields 0 rows                                                                                 | Centered `Empty` panel with "Clear filters" `Button`                                                                     |
| **Data Rendered**           | Roles or matrix populated                                                                                                     | Fixed-height hierarchy-sorted `RoleTable` with avatars, slug pills, badges, actions, and bounded pagination `CardFooter` |
| **Error (Network/Server)**  | API request fails                                                                                                             | Destructive `Alert` with explicit message and `Try again` `Button` (lists) or inline error banner (forms/mutations)      |
| **Missing Partner Context** | `session?.partnerInfo?.partner_id` missing on `/roles/[id]`                                                                   | Informative `Alert` explaining why permission toggles and save button are disabled                                       |
| **Success (In-Place Save)** | Role edit or action permissions save succeeds on `/roles/[id]`                                                                | Positive confirmation `Alert` + live `refresh()` of role/matrix state and cleared dirty overrides                        |
| **Unauthorized (403)**      | Missing `console:get_roles`, `console:create_role`, `console:get_role_by_id`, or `console:get_default_role_permission_matrix` | Handled by `<ProtectedRoute>` Access Denied view                                                                         |

---

## 5. Architecture & File Plan

- `features/rbac/schema.ts`: Harden `createRoleSchema` (`hierarchy` empty-string rejection, slug normalization), add `updateRoleSchema`, `toCreateRolePayload`, `toUpdateRolePayload`.
- `features/rbac/hooks.ts`: Add `refresh` + null-id reset to `useRole`, add `isLoading` + `refresh` to `usePermissionList`.
- `features/rbac/components/RoleTable.tsx`: Fixed-height responsive shadcn table with `Avatar`, monospace slug pill, `hierarchy` badge, scope badge, semantic status `Badge`, `View` button, and `DropdownMenu` actions.
- `features/rbac/components/RoleForm.tsx`: Strictly shadcn form supporting `"create"` (`is_internal` `Switch`) and `"edit"` modes with `Field`, `Input`, `Textarea`, `Button`, and `Alert`.
- `features/rbac/components/PermissionMatrix.tsx`: Strictly shadcn `Checkbox`, `Label`, `Card`, `Badge`, `Button`, and `Empty` with category counts, modified badges, and category bulk toggles.
- `app/(admin)/roles/page.tsx`: Revamped directory with workspace bar, 4 KPI cards, search/status/scope toolbar, hierarchy sorting, fixed-height `RoleTable`, bounded pagination footer, and `AlertDialog` deletion.
- `app/(admin)/roles/new/page.tsx`: Revamped creation page with back navigation, `PageHeader`, `RoleForm` `Card`, and Role & Hierarchy Guide `Card`.
- `app/(admin)/roles/[id]/page.tsx`: Revamped detail/edit & permissions workspace with `RoleDetailSkeleton`, Hero Summary `Card`, `RoleForm` edit card, searchable/filterable `PermissionMatrix` with dirty tracking & in-place `refresh()`, metadata sidebar `Card`, and `AlertDialog` delete flow.
- `app/(admin)/roles/matrix/page.tsx`: Revamped global matrix page with KPI summary cards, search & category filters, and shadcn `Tabs` (`Comparison Grid` cross-role table + `By Role` cards).

---

## 6. Acceptance Criteria

### Scenario 1: Fixed-Height Hierarchy-Sorted Roles Directory

- **Given** an authenticated administrator with `console:get_roles`
- **When** navigating to `/roles`
- **Then** the page calls `ENDPOINTS.ROLES_LIST` via `useRoles`
- **And** renders KPI summary cards, search/status/scope filters, and `RoleTable` sorted by ascending `hierarchy` inside a fixed-height scrollable container
- **And** pagination controls disable `Previous` on page 1 and `Next` on the last page.

### Scenario 2: Live Filtering & Safe Role Deletion

- **Given** roles are loaded on `/roles`
- **When** the administrator searches by name/slug/description or toggles Status (`Active` / `Inactive`) or Scope (`Internal` / `Standard`) filters
- **Then** matching roles render inside the table or display a centered `Empty` state with "Clear filters"
- **When** confirming deletion via the `AlertDialog` from the row menu
- **Then** `ENDPOINTS.ROLE_DELETE` is called and the roles list refreshes.

### Scenario 3: Create Role & Empty Hierarchy Validation (Strict Shadcn UI)

- **Given** an administrator on `/roles/new`
- **When** submitting with an empty `hierarchy` or invalid `slug`
- **Then** inline `FieldError` messages display and no request is sent to `ENDPOINTS.ROLE_CREATE`
- **When** submitting valid role attributes including negative hierarchy (e.g. `-1`) and `is_internal`
- **Then** `ENDPOINTS.ROLE_CREATE` is invoked and the user navigates back to `/roles`.

### Scenario 4: In-Place Role Edit & Permission Matrix Updates

- **Given** an administrator with `console:get_role_by_id` on `/roles/[id]`
- **When** updating role fields and saving, or toggling action permissions and clicking "Save permissions"
- **Then** `ENDPOINTS.ROLE_UPDATE` or `ENDPOINTS.ROLE_ACTION_PERMISSIONS` is invoked with updated payloads
- **And** the view refreshes in place with positive confirmation feedback.

### Scenario 5: Cross-Role Permission Matrix Explorer & Unauthorized Gate

- **Given** an authenticated administrator with `console:get_default_role_permission_matrix` on `/roles/matrix`
- **When** viewing `Comparison Grid` or `By Role` tabs and filtering by search query or category
- **Then** `ENDPOINTS.PERMISSION_MATRIX` data renders cleanly across roles using strict shadcn `Table`, `Tabs`, `Checkbox`, and `Badge` components
- **And** users lacking any route's `console:*` permission are blocked by `<ProtectedRoute>`.
