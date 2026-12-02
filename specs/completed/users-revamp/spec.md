# Specification: Users Module UI Revamp & Fixed-Height Responsive Tables

| Field            | Value                                                  |
| :--------------- | :----------------------------------------------------- |
| **Feature Slug** | `users-revamp`                                         |
| **Domain**       | `features/users`                                       |
| **Status**       | `In Progress`                                          |
| **Author**       | `Console Core Team`                                    |
| **Target Route** | `app/(admin)/users/page.tsx`                           |
| **RBAC Slugs**   | `console:get_all_users`, `console:get_user_by_user_id` |

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

The existing Users experience (`app/(admin)/users/*` and `features/users/*`) and shared data tables (`components/ui/DataTable.tsx` and standalone table views) suffer from several visual, ergonomic, and compliance issues:

- **Collapsed & Inconsistent Table Heights**: Tables grow or shrink dynamically with row count. With 1 user, the table collapses leaving excessive whitespace above floating pagination buttons; with 20+ rows, pagination gets pushed off-screen.
- **Unstyled & Non-Compliant Controls**: `UserTable`, `UserForm`, and `users/[id]/page.tsx` contain raw `<button>`, `<select>`, and legacy `<TextField>`/`<ConfirmDialog>` elements, violating the strict shadcn UI mandate.
- **Incomplete Pagination & Visual Hierarchy**: The `Next` pagination button is never disabled at the final page, `Badge` renders `positive` as solid black (`bg-primary`), and key user fields (`designation`, `role_id`, `is_admin`, `is_staff`, `is_suspended`) are hidden from the directory view.
- **Missing Search, Filter & Empty/Loading Polish**: There is no live search/status/role filter toolbar, no skeleton loading state inside a stable table container, and the `/users/new` and `/users/[id]` routes lack structured cards and accessible feedback alerts.

### 1.2 User Personas & Use Cases

- **Console Administrator**: Browses users in a fixed-height, sticky-header responsive directory table, searches/filters members on the active page, adjusts page size, toggles status, inspects user metadata, edits profiles, and deletes accounts safely.
- **Onboarding Operator**: Provisions new users via an accessible, validated shadcn form with clear field feedback and password visibility control.

### 1.3 Goals & Non-Goals

- **Goals**:
  - Give `DataTable` and console list tables a consistent, fixed responsive height with sticky table headers, vertical/horizontal scroll (`overflow-auto`), and centered fixed-height loading/empty states.
  - Revamp `/users`, `/users/new`, `/users/[id]`, `UserTable`, and `UserForm` using 100% strict shadcn UI primitives and the Console Core warm-glass + indigo brand aesthetic.
  - Add responsive KPI summary cards, search & status/role filter toolbar, avatar initials, semantic status badges, row overflow actions (view, copy email, activate/deactivate, delete confirmation), and proper bounded pagination with page-size selection.
- **Non-Goals**:
  - Changing backend REST endpoints or adding server-side search query params not supported by `GET /console-service/v1/users`.

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

_Enforced Rule: All URLs must reside in `lib/endpoints.ts`._

```typescript
ENDPOINTS.USERS = (params?: { offset?: number; limit?: number }) => `/console-service/v1/users?...`;
ENDPOINTS.USER_BY_ID = (id: string) => `/console-service/v1/user/get_by_id/${id}`;
ENDPOINTS.USER_CREATE = () => `/console-service/v1/do_signup?svc_name=console`;
ENDPOINTS.USER_UPDATE = (id: string) => `/console-service/v1/user/${id}`;
ENDPOINTS.USER_DELETE = (id: string) => `/console-service/v1/user/${id}`;
ENDPOINTS.ROLES = () => `/console-service/v1/role`;
```

- **HTTP Methods**: `GET` (users list, user by ID, roles), `POST` (signup create), `PATCH` (update user / toggle `is_active`), `DELETE` (delete user).
- **Pagination Note**: `GET /console-service/v1/users` uses 1-based `offset` (`page * limit + 1`) and `limit`.

### 2.2 Data Types & Pydantic Schema Mirror (`types/user.ts`)

```typescript
export interface User {
  id: string;
  name: string;
  email: string;
  phone_number: string;
  alternate_phone_number?: string | null;
  designation?: string | null;
  partner_id: string | null;
  role_id: string | null;
  parent_id?: string | null;
  is_active?: boolean | null;
  is_staff?: boolean | null;
  is_admin?: boolean | null;
  is_suspended?: boolean | null;
  is_internal?: boolean | null;
  current_status?: string | null;
}

export interface PaginatedUsers {
  total_count: number;
  limit: number;
  offset: number;
  users_data: User[];
}
```

### 2.3 Form & Input Validation Schemas (`features/users/schema.ts`)

```typescript
export const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(56),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  phone_number: z.string().min(1, "Phone number is required"),
  password: z.string().min(8, "Password needs 8+ characters"),
  partner_id: uuidField,
  role_id: uuidField,
  designation: z.string().optional(),
  parent_id: z.string().uuid().nullish(),
});
```

---

## 3. Strict Shadcn UI Component Manifest

_Enforced Rule: All visual controls and primitives must strictly use shadcn UI components from `@/components/ui/`. Zero raw `<button>`, `<input>`, `<select>`, `<textarea>`, or `<dialog>` tags._

| Shadcn Component                                                                       | Import Path                     | Purpose in this Feature                                           |
| :------------------------------------------------------------------------------------- | :------------------------------ | :---------------------------------------------------------------- |
| `Button`                                                                               | `@/components/ui/button`        | Primary/secondary CTAs, filters, row actions, pagination          |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`      | `@/components/ui/card`          | KPI summary strip, unified table card, form & detail panels       |
| `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`              | `@/components/ui/table`         | Fixed-height responsive scrollable tables with sticky headers     |
| `Input`                                                                                | `@/components/ui/input`         | Search toolbar and user form inputs                               |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError`                                | `@/components/ui/field`         | Accessible form labels, helper hints, and validation messages     |
| `NativeSelect`, `NativeSelectOption`                                                   | `@/components/ui/native-select` | Role selector, role filter, and page size selector                |
| `Badge`                                                                                | `@/components/ui/badge`         | Semantic status pills (Active, Inactive, Suspended) and role tags |
| `Avatar`, `AvatarFallback`                                                             | `@/components/ui/avatar`        | User initials avatar in directory table and profile header        |
| `Alert`, `AlertTitle`, `AlertDescription`                                              | `@/components/ui/alert`         | Network/server error banners                                      |
| `AlertDialog`, `AlertDialogContent`, `AlertDialogAction`, `AlertDialogCancel`          | `@/components/ui/alert-dialog`  | Safe confirmation modal before deleting a user                    |
| `DropdownMenu`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuTrigger`       | `@/components/ui/dropdown-menu` | Row quick actions menu (view, copy email, toggle status, delete)  |
| `Empty`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent` | `@/components/ui/empty`         | Centered empty state inside fixed-height table containers         |
| `Skeleton`                                                                             | `@/components/ui/skeleton`      | Fixed-height table and detail loading placeholders                |
| `Switch`                                                                               | `@/components/ui/switch`        | User active status toggle in detail edit panel                    |
| `Separator`                                                                            | `@/components/ui/separator`     | Visual dividers in detail metadata panels                         |

---

## 4. UI/UX State Matrix

| State                      | Trigger Condition                                               | Visual Presentation & Shadcn Elements                                                             |
| :------------------------- | :-------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| **Idle / Initial**         | Page mounted                                                    | `PageHeader` with workspace count badge, compact KPI cards, and unified directory `Card`          |
| **Loading**                | `isLoading === true`                                            | Fixed-height table displays sticky headers + `Skeleton` rows; detail view displays card skeletons |
| **Empty (No Users)**       | `users.length === 0`                                            | Centered shadcn `Empty` panel inside fixed-height table frame with "New user" CTA                 |
| **Empty (Filtered)**       | Search/filter returns 0 matches                                 | Centered `Empty` panel inside fixed-height frame with "Clear filters" button                      |
| **Data Rendered**          | Users array populated                                           | Fixed-height responsive `Table` with sticky headers, avatars, role/status badges, row actions     |
| **Error (Network/Server)** | API failure                                                     | Destructive `Alert` inside card with explicit error message and Retry `Button`                    |
| **Unauthorized (403)**     | Missing `console:get_all_users` / `console:get_user_by_user_id` | Handled by `<ProtectedRoute>` Access Denied screen                                                |

---

## 5. Architecture & File Plan

- `components/ui/table.tsx`: Support `containerClassName` on `Table` for single-scroll-container sticky headers.
- `components/ui/badge.tsx`: Add semantic colors per `Tone` (`positive`, `neutral`, `caution`, `critical`, `info`, `brand`).
- `components/ui/DataTable.tsx`: Refactor to shadcn `Table`, `Skeleton`, and `Empty` with responsive fixed height (`h-[360px] sm:h-[420px] lg:h-[calc(100vh-22rem)] lg:min-h-[360px] lg:max-h-[560px]`), sticky headers, `getRowKey`, `onRowClick`, `isLoading`, and `embedded` mode.
- `lib/navigation.ts`, `components/Sidebar.tsx`, `components/AdminTopbar.tsx`, `app/(admin)/layout.tsx`: Shared module registry resolving the active module name and sub-route breadcrumb into the persistent admin topbar across every page under each module.
- Align standalone console tables (`AuditLogTable`, `OrderHistoryTable`, `PaymentHistoryTable`, `WalletTransactionTable`) to fixed-height responsive shadcn `Table`.
- `features/users/components/UserTable.tsx`: Revamped directory table with avatars, designation, role lookup badge, semantic status badges, quick View + DropdownMenu actions.
- `features/users/components/UserForm.tsx`: Strictly shadcn `Field`, `Input`, `NativeSelect`, `Button`, `Alert`, password visibility toggle, and responsive 2-column grid.
- `app/(admin)/users/page.tsx`: Revamped Users workspace page with workspace count & actions header (module title shifted to `AdminTopbar`), KPI cards, search/status/role toolbar, fixed-height `UserTable`, bounded pagination with page size selector, inline toggle status, and `AlertDialog` delete flow.
- `app/(admin)/users/new/page.tsx`: Revamped creation page inside shadcn `Card` with back navigation and helper guidance.
- `app/(admin)/users/[id]/page.tsx`: Revamped 2-column user profile/edit & metadata view with `Avatar`, `Badge`, `Switch`, `Field`, `Input`, `NativeSelect`, `Alert`, `Skeleton`, and `AlertDialog`.

---

## 6. Acceptance Criteria

### Scenario 1: Fixed-Height Responsive Users Directory

- **Given** an authenticated administrator with `console:get_all_users`
- **When** navigating to `/users` with 1 user or 20+ users
- **Then** the page calls `ENDPOINTS.USERS` with 1-based `offset` and `limit`
- **And** `UserTable` renders inside a fixed responsive height scrollable container with sticky headers
- **And** pagination controls disable `Next` on the final page and `Previous` on the first page.

### Scenario 2: Live Filtering, Status & Deletion Controls

- **Given** users are displayed on `/users`
- **When** the administrator searches by name/email/phone or switches the status filter
- **Then** matching users remain inside the fixed-height table or show a centered `Empty` state with "Clear filters"
- **When** confirming user deletion via the `AlertDialog`
- **Then** `ENDPOINTS.USER_DELETE` is called and the user list refreshes.

### Scenario 3: Create & Edit User Flows (Strict Shadcn UI)

- **Given** an administrator on `/users/new` or `/users/[id]`
- **When** submitting invalid fields on `/users/new`
- **Then** inline `FieldError` messages appear and no request is sent to `ENDPOINTS.USER_CREATE`
- **When** updating user details or toggling `is_active` on `/users/[id]`
- **Then** `ENDPOINTS.USER_UPDATE` is invoked with updated attributes.

### Scenario 4: Unauthorized Access Gate

- **Given** a user lacking `console:get_all_users` or `console:get_user_by_user_id`
- **When** visiting `/users` or `/users/[id]`
- **Then** access is blocked by `ProtectedRoute`.
