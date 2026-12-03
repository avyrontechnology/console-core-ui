# Specification: Partners Module & UI Revamp

| Field            | Value                                                                                                            |
| :--------------- | :--------------------------------------------------------------------------------------------------------------- |
| **Feature Slug** | `partners-revamp`                                                                                                |
| **Domain**       | `features/partners`                                                                                              |
| **Status**       | `In Progress`                                                                                                    |
| **Author**       | `Console Core Team`                                                                                              |
| **Target Route** | `app/(admin)/partners/page.tsx`                                                                                  |
| **RBAC Slugs**   | `console:get_all_partners`, `console:add_partner`, `console:get_partners_by_id`, `console:get_partner_meta_data` |

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

The existing Partners experience (`app/(admin)/partners/*`, `features/partners/*`, and embedded `features/partner-meta/*`) suffers from several visual, ergonomic, and compliance issues:

- **Redundant Header & Bare Directory Layout**: `AdminTopbar` already displays `Access > Partners`, yet `app/(admin)/partners/page.tsx` renders a duplicate `<h1>Partners</h1>`, a raw `<Link>` CTA button, no KPI summary cards, no search/status filter toolbar, no refresh trigger, and no bounded pagination footer.
- **Sparse Table & Empty-String Formatting Bug**: `PartnerTable` only renders `name`, `company_legal_name`, `gst_no`, and `is_active`, hiding `cin_no`, `active_license`, `email`, `phone_number`, and `partner_status`. Empty string `gst_no` values (`""`) render as blank cells instead of `"—"`.
- **Legacy Non-Shadcn Controls**: `PartnerForm`, `app/(admin)/partners/[id]/page.tsx`, `PartnerMetaComponents.tsx`, and `app/(admin)/partner-meta/page.tsx` rely on legacy `TextField` (raw `<input>`), `ConfirmDialog` (raw `<button>`), raw `<input type="checkbox">`, raw `<button>`, and raw `<select>`, failing the strict shadcn UI mandate.
- **Incomplete Detail & Edit Flows**: `UpdatePartnerInput` supports 8 attributes (`name`, `company_legal_name`, `gst_no`, `cin_no`, `active_license`, `description`, `email`, `phone_number`), but `/partners/[id]` only edits `name` and `description` without Zod validation, lacks `refresh()` on `usePartner`, and forces redirects on every save or activation toggle instead of updating in place.
- **Schema Coercion Edge Case**: `createPartnerSchema` uses `z.coerce.number()` for `active_license`, which coerces empty string inputs (`""`) into `0` instead of `undefined`.

### 1.2 User Personas & Use Cases

- **Console Administrator**: Browses B2B partner organizations in a fixed-height sticky-header directory, views workspace KPIs, searches/filters partners by name/legal entity/tax IDs/contact/status, toggles activation or deletes safely via confirmation dialog, and edits full organization + business meta details in place.
- **Onboarding Operator**: Creates new partner organizations via an accessible, validated 2-column shadcn form with GSTIN/CIN format guidance and clear inline error feedback.

### 1.3 Goals & Non-Goals

- **Goals**:
  - Revamp `/partners`, `/partners/new`, `/partners/[id]`, `PartnerTable`, and `PartnerForm` using 100% strict shadcn UI primitives and the Console Core warm-glass + indigo brand aesthetic.
  - Fix the `active_license` empty-string coercion bug, add `updatePartnerSchema`, add `refresh()` to `usePartner`, and support optional filter params on `usePartners` while keeping zero-arg `usePartners()` compatibility.
  - Upgrade `features/partner-meta/components/PartnerMetaComponents.tsx` and `app/(admin)/partner-meta/page.tsx` to strict shadcn UI so `/partners/[id]` and `/partner-meta` are visually cohesive and pass `shadcn-harness`.
  - Add responsive KPI summary cards, search & status filter toolbar, initials avatars, formatted GST/CIN/contact/license cells, row overflow actions, bounded pagination with page-size selection, and in-place detail updates with `AlertDialog` delete confirmation.
- **Non-Goals**:
  - Modifying backend REST URLs or inventing undocumented backend search/pagination query parameters not supported by `POST /console-service/v1/partners`.

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

_Enforced Rule: All URLs must reside in `lib/endpoints.ts`._

```typescript
ENDPOINTS.PARTNERS = () => `/console-service/v1/partners`;
ENDPOINTS.PARTNER_BY_ID = (id: string) => `/console-service/v1/partner/${id}`;
ENDPOINTS.PARTNER_CREATE = () => `/console-service/v1/create_partner`;
ENDPOINTS.PARTNER_UPDATE = (id: string) => `/console-service/v1/partner/${id}`;
ENDPOINTS.PARTNER_DELETE = (id: string) => `/console-service/v1/partner/${id}`;
ENDPOINTS.PARTNER_TOGGLE_ACTIVATION = (id: string) =>
  `/console-service/v1/partner/${id}/toggle_activation`;
ENDPOINTS.PARTNER_META_GET = (partnerId: string) =>
  `/console-service/v1/partner_meta_data/partner/${partnerId}`;
ENDPOINTS.PARTNER_META_CREATE = (partnerId: string) =>
  `/console-service/v1/partner_meta_data/${partnerId}`;
ENDPOINTS.PARTNER_META_UPDATE = (partnerId: string) =>
  `/console-service/v1/partner_meta_data/${partnerId}`;
```

- **HTTP Methods**: `POST` (list with filter body `{}`), `GET` (partner by ID, partner meta), `POST` (create partner, create partner meta), `PATCH` (update partner, toggle activation, update partner meta), `DELETE` (delete partner).

### 2.2 Data Types & Pydantic Schema Mirror (`types/partner.ts`)

```typescript
export interface Partner {
  id: string;
  name: string;
  company_legal_name: string;
  gst_no?: string | null;
  cin_no?: string | null;
  active_license?: number | null;
  description?: string | null;
  email?: string | null;
  phone_number?: string | null;
  is_active?: boolean | null;
  partner_status?: string | null;
}

export interface PartnerListParams {
  offset?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
}

export interface PaginatedPartners {
  total_count: number;
  limit: number;
  offset: number;
  partners_data: Partner[];
}
```

### 2.3 Form & Input Validation Schemas (`features/partners/schema.ts`)

```typescript
export const createPartnerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(128),
  company_legal_name: z.string().trim().min(1, "Legal name is required").max(128),
  gst_no: optionalUpperRegex(GST_RE, "Invalid GST number"),
  cin_no: optionalUpperRegex(CIN_RE, "Invalid CIN number"),
  active_license: optionalNonNegativeInt,
  description: z.string().trim().max(256).optional().or(z.literal("")),
});

export const updatePartnerSchema = createPartnerSchema.extend({
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  phone_number: z.string().trim().max(32).optional().or(z.literal("")),
});
```

---

## 3. Strict Shadcn UI Component Manifest

_Enforced Rule: All visual controls and primitives must strictly use shadcn UI components from `@/components/ui/`. Zero raw `<button>`, `<input>`, `<select>`, `<textarea>`, or `<dialog>` tags._

| Shadcn Component                                                                                                                                                      | Import Path                     | Purpose in this Feature                                                                           |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------ | :------------------------------------------------------------------------------------------------ |
| `Button`                                                                                                                                                              | `@/components/ui/button`        | Workspace CTAs, filter pills, row actions, pagination, form submit/cancel                         |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`                                                                                     | `@/components/ui/card`          | KPI summary cards, unified table container, form/detail/sidebar cards                             |
| `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`                                                                                             | `@/components/ui/table`         | Fixed-height sticky-header table via `DataTable`                                                  |
| `Input`                                                                                                                                                               | `@/components/ui/input`         | Directory search input and partner/meta form fields                                               |
| `Textarea`                                                                                                                                                            | `@/components/ui/textarea`      | Partner description textarea                                                                      |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError`                                                                                                               | `@/components/ui/field`         | Accessible form labels, helper hints, and Zod error display                                       |
| `NativeSelect`, `NativeSelectOption`                                                                                                                                  | `@/components/ui/native-select` | Rows-per-page selector and partner selector in `/partner-meta`                                    |
| `Badge`                                                                                                                                                               | `@/components/ui/badge`         | Semantic status pills (`Active` / `Inactive`), `partner_status`, filter match count               |
| `Avatar`, `AvatarFallback`                                                                                                                                            | `@/components/ui/avatar`        | Organization initials in directory rows and detail hero header                                    |
| `Alert`, `AlertTitle`, `AlertDescription`                                                                                                                             | `@/components/ui/alert`         | API failure alerts, mutation errors, inline save confirmations                                    |
| `AlertDialog`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogAction`, `AlertDialogCancel` | `@/components/ui/alert-dialog`  | Safe delete confirmation modal                                                                    |
| `DropdownMenu`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuSeparator`, `DropdownMenuTrigger`                                                             | `@/components/ui/dropdown-menu` | Row quick actions (`View & edit`, `Copy Partner ID`, `Copy GST`, `Activate/Deactivate`, `Delete`) |
| `Empty`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent`                                                                                | `@/components/ui/empty`         | Centered empty and zero-match states inside fixed-height table                                    |
| `Skeleton`                                                                                                                                                            | `@/components/ui/skeleton`      | Loading skeletons in directory table and `/partners/[id]`                                         |
| `Switch`                                                                                                                                                              | `@/components/ui/switch`        | Partner activation toggle on `/partners/[id]` and Talko toggle in `PartnerMetaForm`               |
| `Separator`                                                                                                                                                           | `@/components/ui/separator`     | Dividers inside detail metadata summary card                                                      |

---

## 4. UI/UX State Matrix

| State                       | Trigger Condition                                                                          | Visual Presentation & Shadcn Elements                                                                                                                                             |
| :-------------------------- | :----------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Idle / Initial**          | Page mounted                                                                               | Workspace header with count + Refresh/New Partner `Button`s, 4 KPI `Card`s, unified `Card` directory                                                                              |
| **Loading**                 | `isLoading === true`                                                                       | Fixed-height `PartnerTable` shows sticky headers + `Skeleton` rows; `/partners/[id]` renders `PartnerDetailSkeleton`                                                              |
| **Empty (No Partners)**     | `partners.length === 0`                                                                    | Centered shadcn `Empty` panel inside fixed-height frame with "New partner" `Button`                                                                                               |
| **Empty (Filtered)**        | Search/status filter returns 0 rows                                                        | Centered `Empty` panel with "Clear filters" `Button`                                                                                                                              |
| **Data Rendered**           | Partners array populated                                                                   | Fixed-height responsive `PartnerTable` with initials `Avatar`, legal name, formatted GST/CIN, contact, licenses, status `Badge`, row actions, and bounded pagination `CardFooter` |
| **Error (Network/Server)**  | List, detail, or mutation fails                                                            | Destructive `Alert` with explicit message and `Try again` `Button` (for list) or inline banner (for mutations)                                                                    |
| **Success (In-Place Save)** | Update or activation toggle succeeds on `/partners/[id]`                                   | Inline positive confirmation `Alert` + live `refresh()` of partner state                                                                                                          |
| **Unauthorized (403)**      | Missing `console:get_all_partners`, `console:add_partner`, or `console:get_partners_by_id` | Blocked by `<ProtectedRoute>` Access Denied screen                                                                                                                                |

---

## 5. Architecture & File Plan

- `types/partner.ts`: Add `PartnerListParams` while preserving `Partner`, `CreatePartnerInput`, `UpdatePartnerInput`, `PaginatedPartners`.
- `features/partners/schema.ts`: Fix `active_license` empty coercion, trim/uppercase optional GST/CIN, and export `updatePartnerSchema`.
- `features/partners/api.ts`: Support optional `PartnerListParams` on `partnersApi.list(params = {})`.
- `features/partners/hooks.ts`: Support optional `PartnerListParams` in `usePartners`, and add `refresh` + null-reset to `usePartner`.
- `features/partners/components/PartnerTable.tsx`: Fixed-height responsive directory table with `Avatar`, formatted GST/CIN (`—` fallback), contact, license count, semantic `Badge`, `View` button, and `DropdownMenu` actions.
- `features/partners/components/PartnerForm.tsx`: Strictly shadcn `Field`, `Input`, `Textarea`, `Button`, `Alert` supporting both `"create"` and `"edit"` modes.
- `features/partner-meta/components/PartnerMetaComponents.tsx` & `app/(admin)/partner-meta/page.tsx`: Upgrade `PartnerMetaSection`, `PartnerMetaForm`, and partner selector page to strict shadcn UI (`Card`, `Field`, `Input`, `Switch`, `Button`, `Alert`, `NativeSelect`).
- `app/(admin)/partners/page.tsx`: Revamped directory with workspace count bar, 4 KPI cards, search + status filter toolbar, fixed-height `PartnerTable`, bounded pagination footer, inline status toggle, and `AlertDialog` delete flow.
- `app/(admin)/partners/new/page.tsx`: Revamped creation page with back navigation, `PageHeader`, `PartnerForm` `Card`, and Onboarding Guide `Card`.
- `app/(admin)/partners/[id]/page.tsx`: Revamped 2-column detail/edit & Partner Meta workspace with `PartnerDetailSkeleton`, Hero Summary `Card`, full edit `PartnerForm`, activation `Switch`, in-place `refresh()`, metadata summary `Card`, quick operations links, and `AlertDialog` delete modal.

---

## 6. Acceptance Criteria

### Scenario 1: Fixed-Height Responsive Partners Directory & Pagination

- **Given** an authenticated administrator with `console:get_all_partners`
- **When** navigating to `/partners`
- **Then** the page calls `ENDPOINTS.PARTNERS` via `usePartners`
- **And** renders KPI summary cards, search/filter toolbar, and `PartnerTable` inside a fixed-height scrollable container with sticky headers
- **And** empty or blank GST/CIN strings display `"—"` instead of blank cells
- **And** pagination controls disable `Previous` on page 1 and `Next` on the last page.

### Scenario 2: Live Search, Status Filtering, Activation Toggle & Deletion

- **Given** partners are loaded on `/partners`
- **When** the administrator searches by name/legal name/GST/CIN/email or switches status filters (`All`, `Active`, `Inactive`)
- **Then** matching rows render inside the table or display a centered `Empty` state with "Clear filters"
- **When** toggling activation or confirming deletion via `AlertDialog`
- **Then** `ENDPOINTS.PARTNER_TOGGLE_ACTIVATION` or `ENDPOINTS.PARTNER_DELETE` is called and the list refreshes.

### Scenario 3: Create & Full In-Place Detail Edit Flows (Strict Shadcn UI)

- **Given** an administrator on `/partners/new` or `/partners/[id]`
- **When** entering an invalid GST/CIN or submitting blank required fields
- **Then** inline `FieldError` messages display and no request is sent to `ENDPOINTS.PARTNER_CREATE` or `ENDPOINTS.PARTNER_UPDATE`
- **When** leaving `active_license` empty
- **Then** it is omitted (`undefined`) rather than silently coerced to `0`
- **When** updating any partner fields, toggling activation, or saving Partner Meta on `/partners/[id]`
- **Then** the corresponding endpoint is called and the detail view refreshes in place with confirmation feedback.

### Scenario 4: Unauthorized Access Gate

- **Given** a user lacking `console:get_all_partners`, `console:add_partner`, or `console:get_partners_by_id`
- **When** visiting `/partners`, `/partners/new`, or `/partners/[id]`
- **Then** access is blocked by `<ProtectedRoute>`.
