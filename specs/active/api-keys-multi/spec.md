# Specification: Api Keys Multi

| Field            | Value                                                                       |
| :--------------- | :-------------------------------------------------------------------------- |
| **Feature Slug** | `api-keys-multi`                                                            |
| **Domain**       | `features/api-keys`                                                         |
| **Status**       | `Implemented` <!-- Draft                                                    | In Review | Approved | In Progress | Implemented | Verified --> |
| **Author**       | `vikram.sengar`                                                             |
| **Target Route** | `app/(admin)/api-keys/page.tsx`                                             |
| **RBAC Slugs**   | `console:list_api_keys`, `console:create_api_key`, `console:revoke_api_key` |

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

Part of backend spec 0090 (centralized API keys). `console-core` is becoming the one place keys are created,
scoped and revoked for both Talko and OtobaAI. The existing page manages a single "current" key per partner and
cannot set products, scopes or expiry per key, so partners cannot use the multi-key backend (`/api_keys`).

### 1.2 User Personas & Use Cases

- **Persona**: Partner administrator / Super Admin.
- **Primary Use Case**: See every key for a partner, create a key limited to chosen products and scopes with an
  expiry, copy its secret once, and revoke a single key without touching the others.

### 1.3 Goals & Non-Goals

- **Goals**:
  - List all active keys for a partner (including view-only OtobaAI engine mirrors) without ever showing a raw secret.
  - Create a key with name, products (`talko`, `obotaai`), scopes (permission slugs), and an expiry preset.
  - Show the new secret exactly once. Revoke one key behind a confirmation.
  - Disable actions the user lacks permission for, rather than hiding them.
- **Non-Goals**:
  - Rotating or editing scopes of an existing key (create a replacement and revoke).
  - Revoking OtobaAI engine keys (view-only mirrors; revoked from the OtobaAI page).
  - Removing the legacy single-key hooks/endpoints (kept until the backend retires them).

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

```typescript
ENDPOINTS.API_KEYS_LIST = (partnerId?: string) => `/api_keys[?partner_id=...]`;
ENDPOINTS.API_KEYS_CREATE = (partnerId?: string) => `/api_keys[?partner_id=...]`;
ENDPOINTS.API_KEYS_REVOKE = (keyId: string, partnerId?: string) =>
  `/api_keys/{keyId}[?partner_id=...]`;
```

- **HTTP Methods**: `GET` list, `POST` create, `DELETE` revoke
- **Path**: `/console-service/v1/api_keys`
- **Body (create)**: `description?`, `scopes[]`, `audiences[]` (non-empty issues a hash-only `ck_live_` key), `expires_at?` (epoch ms)

### 2.2 Data Types & Pydantic Schema Mirror (`types/api-key.ts`)

```typescript
export interface ApiKey {
  id: string;
  key: string;
  description?: string | null;
  scopes?: string[] | null;
  is_active: boolean;
  expires_at?: number | null;
  partner_id: string;
  audiences?: string[] | null;
  key_prefix?: string | null;
  source?: "console" | "engine";
}
export interface CreateKeyInput {
  description?: string;
  scopes: string[];
  audiences: string[];
  expires_at?: number | null;
}
```

### 2.3 Form & Input Validation Schemas (`features/api-keys/schema.ts`)

```typescript
export const createKeySchema = z.object({
  description: z.string().trim().max(120).optional(),
  audiences: z.array(z.string()).min(1),
  scopes: z.array(z.string()).min(1),
  expiry: z.enum(["30", "90", "365", "never"]),
});
```

---

## 3. Strict Shadcn UI Component Manifest

| Shadcn Component                    | Import Path                    | Purpose in this Feature                        |
| :---------------------------------- | :----------------------------- | :--------------------------------------------- |
| `Button`                            | `@/components/ui/button`       | New key, revoke, copy, dialog actions          |
| `Card`, `CardHeader`, `CardContent` | `@/components/ui/card`         | Surface for the key list                       |
| `Input`                             | `@/components/ui/input`        | Name, scope filter, read-only secret           |
| `Field`, `FieldLabel`, `FieldError` | `@/components/ui/field`        | Accessible form fields and inline errors       |
| `Dialog`                            | `@/components/ui/dialog`       | Create key and show-secret-once dialogs        |
| `AlertDialog`                       | `@/components/ui/alert-dialog` | Revoke confirmation                            |
| `Table`                             | `@/components/ui/table`        | Key list                                       |
| `Badge`                             | `@/components/ui/badge`        | Products, legacy marker, engine mirror, status |
| `Select`                            | `@/components/ui/select`       | Expiry preset                                  |
| `Checkbox`, `Label`                 | `@/components/ui/checkbox`     | Products and scope selection                   |
| `ScrollArea`                        | `@/components/ui/scroll-area`  | Scrollable scope list                          |
| `Alert`                             | `@/components/ui/alert`        | Errors and the "shown once" warning            |
| `Skeleton`, `Empty`                 | `@/components/ui/skeleton`     | Loading and empty states                       |

---

## 4. UI/UX State Matrix

| State                      | Trigger Condition               | Visual Presentation & Shadcn Elements                                       |
| :------------------------- | :------------------------------ | :-------------------------------------------------------------------------- |
| **Idle / Initial**         | Component mounted               | `PageHeader` with New key action                                            |
| **Loading**                | List request pending            | `Skeleton` rows                                                             |
| **Empty**                  | Zero keys                       | `Empty` state                                                               |
| **Data Rendered**          | Keys returned                   | `Table` with prefix, products, scopes, expiry, type                         |
| **Error (Network/Server)** | List or revoke failed           | Destructive `Alert`                                                         |
| **Unauthorized (403)**     | Missing `console:list_api_keys` | Handled by `ProtectedRoute`; create/revoke are disabled without their slugs |

---

## 5. Architecture & File Plan

- `lib/endpoints.ts`: three new endpoint builders
- `types/api-key.ts`: `audiences`, `key_prefix`, `source`, `CreateKeyInput`
- `features/api-keys/{api,hooks,schema}.ts`: list/create/revoke client, hooks, validation
- `features/api-keys/components/`: `ApiKeysTable`, `CreateKeyDialog`, `NewKeyDialog`, `RevokeKeyDialog`
- `app/(admin)/api-keys/page.tsx`: composes the above behind `ProtectedRoute`

---

## 6. Acceptance Criteria (Gherkin Format)

### Scenario 1: Successful Data Retrieval

- **Given** a user with `console:list_api_keys`
- **When** navigating to `/api-keys`
- **Then** the page calls `ENDPOINTS.API_KEYS_LIST`
- **And** renders each key's prefix, products, scope count and expiry in the shadcn `Table`, never a raw secret

### Scenario 2: Validation Error on Form Submission

- **Given** the create dialog with no product or scope chosen
- **When** the user clicks `Create key`
- **Then** inline `FieldError` messages appear
- **And** no API request is sent

### Scenario 3: Unauthorized Access Gate

- **Given** a user lacking `console:create_api_key` or `console:revoke_api_key`
- **When** viewing `/api-keys`
- **Then** `New key` and `Revoke` are disabled, and the route itself is gated by `ProtectedRoute`

### Scenario 4: Secret is shown once

- **Given** a successful create
- **When** the response arrives
- **Then** the full key is shown only in the new-key dialog and the list never contains it
