# Specification: Partner Configs

| Field            | Value                                                                                      |
| :--------------- | :----------------------------------------------------------------------------------------- |
| **Feature Slug** | `partner-configs`                                                                          |
| **Domain**       | `features/partner-configs`                                                                 |
| **Status**       | `In Progress`                                                                              |
| **Author**       | `vikram.sengar`                                                                            |
| **Target Route** | `app/(admin)/partners/[id]/page.tsx` (new card)                                            |
| **RBAC Slugs**   | `console:get_partner_configs_by_partner_id` (view), `console:upsert_partner_config` (edit) |

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

Per-partner feature flags (`is_talko_enabled`, `is_obotaai_enabled`, ...) live in console-core's
`console_partner_config` table. A product login (Talko, Obotaai) is allowed only when the
**user flag AND the partner flag** are on, and a missing row counts as off. The console had an API
client and types for partner configs but no screen, so admins could not enable a partner for a
product (e.g. Furious Bear was blocked from Obotaai: "This account cannot access Obotaai").

### 1.2 User Personas & Use Cases

- **Persona**: Platform Administrator
- **Primary Use Case**: Open a partner's detail page and switch product/feature flags on or off.

### 1.3 Goals & Non-Goals

- **Goals**:
  - Show every curated partner flag (`PARTNER_CONFIG_KEYS`) on the partner detail page, defaulting missing rows to off.
  - Save changed flags with `PATCH /partner-configs/{partner_id}`.
  - Hide editing controls for users without `console:upsert_partner_config`.
- **Non-Goals**:
  - Non-boolean keys (SMTP, subscription_mode); user-level configs (existing page).

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

```typescript
ENDPOINTS.PARTNER_CONFIGS(partnerId); // GET   /partner-configs/{partner_id}
ENDPOINTS.PARTNER_CONFIG_UPSERT(partnerId); // PATCH /partner-configs/{partner_id}
```

- **PATCH body**: partial `PartnerConfigFlags` (only the changed booleans).

### 2.2 Data Types (`types/partner-config.ts`)

`PartnerConfig`, `PARTNER_CONFIG_KEYS`, `PartnerConfigFlags` (already present).

### 2.3 Validation

Booleans only; no free-text input, so no zod schema is needed.

---

## 3. Strict Shadcn UI Component Manifest

_Enforced Rule: All visual controls and primitives must strictly use shadcn UI components from `@/components/ui/`. Zero raw `<button>`, `<input>`, or unstyled HTML tags._

| Shadcn Component | Import Path                | Purpose in this Feature   |
| :--------------- | :------------------------- | :------------------------ |
| `Card` family    | `@/components/ui/card`     | Surface for the flag list |
| `Switch`         | `@/components/ui/switch`   | One toggle per flag       |
| `Label`          | `@/components/ui/label`    | Accessible flag names     |
| `Button`         | `@/components/ui/button`   | Save changes              |
| `Alert`          | `@/components/ui/alert`    | Error / saved feedback    |
| `Skeleton`       | `@/components/ui/skeleton` | Loading state             |

---

## 4. UI/UX State Matrix

Every state must be explicitly handled in UI and verified in tests:

| State                      | Trigger Condition         | Visual Presentation & Shadcn Elements      |
| :------------------------- | :------------------------ | :----------------------------------------- |
| **Idle / Initial**         | Component mounted         | Base page shell with `PageHeader`          |
| **Loading**                | Fetch request pending     | Shadcn `Skeleton` loaders or spinner       |
| **Empty**                  | Response contains 0 items | Empty state placeholder with action button |
| **Data Rendered**          | Successful payload        | Shadcn `Table` or `Card` grid with items   |
| **Error (Network/Server)** | API returned 4xx/5xx      | Destructive alert or toast via `sonner`    |
| **Unauthorized (403)**     | Missing RBAC permission   | Handled by `ProtectedRoute` / Denied view  |

---

## 5. Architecture & File Plan

- `features/partner-configs/api.ts` (exists), `hooks.ts` (`usePartnerConfigs`, `useSavePartnerConfigs`)
- `features/partner-configs/components/PartnerConfigCard.tsx`
- `app/(admin)/partners/[id]/page.tsx`: renders `<PartnerConfigCard partnerId=... />`

---

## 6. Acceptance Criteria

1. Given a partner with no `is_obotaai_enabled` row, the toggle renders off; enabling it and saving PATCHes `{is_obotaai_enabled: true}` only.
2. Only changed flags are sent; Save is disabled when nothing changed.
3. Failure shows a destructive `Alert`; success shows a confirmation.
4. Users without `console:upsert_partner_config` see disabled switches and no Save button.
