# Specification: Call Billing Form

| Field            | Value                                                                                     |
| :--------------- | :---------------------------------------------------------------------------------------- |
| **Feature Slug** | `call-billing-form`                                                                       |
| **Domain**       | `features/partner-configs`                                                                |
| **Status**       | `In Progress`                                                                             |
| **Author**       | `vikram.sengar`                                                                           |
| **Target Route** | `app/(admin)/partners/[id]/page.tsx` (inside the existing Partner Configs card)           |
| **RBAC Slugs**   | `console:get_partner_configs_by_partner_id` (view), `console:upsert_partner_config` (set) |

Backend counterpart: console-core spec `0001-call-billing-foundation` (`PUT /partner-configs/{id}/billing`,
platform/internal users only; the backend is the real gate, the UI only hides the controls).

---

## 1. Problem Statement & Scope

### 1.1 Context & Problem

Obotaai calls are charged from a per-partner rate stored in console-core (`obotaai_billing_config`).
Without a rate a partner's calls cannot be billed and campaigns for it must not start. Today the rate can
only be set with a raw API call; there is no screen.

### 1.2 User Personas & Use Cases

- **Persona**: Platform Administrator (internal staff).
- **Primary Use Case**: Open a partner's detail page, see whether call billing is configured, set or change the
  per-minute rate and billing mode, and see what a sample call would cost before saving.

### 1.3 Goals & Non-Goals

- **Goals**:
  - Show the current call billing config (or a clear "not configured" state).
  - Set `voice_rate` (per minute), `voice_billing_mode` (`MINUTE_BASED` rounds each started minute up,
    `SECOND_BASED` is pro-rata) and `currency` (INR) with `PUT /partner-configs/{partner_id}/billing`.
  - Validate exactly like the backend (0 to 1000, max 4 decimals) so errors appear before the request.
  - Show a live example cost (61 s and 90 s calls) computed with the same rounding as the backend.
- **Non-Goals**:
  - Budget freeze/unfreeze, per-call flat fee, chat/token rates, multi-currency.
  - Rate-change history view (the backend keeps it; a viewer can come later).

---

## 2. Backend Contract & Data Models

### 2.1 Endpoint Registration (`lib/endpoints.ts`)

```typescript
ENDPOINTS.PARTNER_CONFIG_BILLING(partnerId); // PUT /partner-configs/{partner_id}/billing
ENDPOINTS.PARTNER_CONFIGS(partnerId); // GET /partner-configs/{partner_id} (existing; the billing row is key `obotaai_billing_config`)
```

- **HTTP Method**: `PUT`
- **Body**: `{ voice_rate: string, voice_billing_mode: "MINUTE_BASED" | "SECOND_BASED", currency: "INR" }`
- **Responses**: `200` saved row; `401` caller is not a platform user (message shown verbatim); `404` unknown
  partner; `422` invalid body.

### 2.2 Data Types (`types/partner-config.ts`)

```typescript
export const CALL_BILLING_CONFIG_KEY = "obotaai_billing_config";
export type VoiceBillingMode = "MINUTE_BASED" | "SECOND_BASED";
export interface CallBillingConfig {
  voice_rate: string; // decimal string, exact (never a float)
  voice_billing_mode: VoiceBillingMode;
  currency: string;
}
```

### 2.3 Form & Input Validation Schemas (`features/partner-configs/schema.ts`)

```typescript
export const callBillingSchema = z.object({
  voice_rate: z
    .string()
    .trim()
    .regex(/^\d{1,4}(\.\d{1,4})?$/, "Enter a number with up to 4 decimals")
    .refine((v) => Number(v) <= 1000, "Rate cannot exceed 1000 per minute"),
  voice_billing_mode: z.enum(["MINUTE_BASED", "SECOND_BASED"]),
  currency: z.literal("INR"),
});
```

Pure helper `previewCharge(rate, mode, seconds)` uses integer arithmetic with round-half-up to 0.01,
mirroring the backend (`ceil(seconds/60) x rate` or `seconds x rate / 60`; 0 seconds is never billed).

---

## 3. Strict Shadcn UI Component Manifest

| Shadcn Component                                        | Import Path                   | Purpose in this Feature                              |
| :------------------------------------------------------ | :---------------------------- | :--------------------------------------------------- |
| `Button`                                                | `@/components/ui/button`      | Save rate                                            |
| `Alert`, `AlertDescription`                             | `@/components/ui/alert`       | Not-configured notice, zero-rate warning, save state |
| `Field`, `FieldLabel`, `FieldError`, `FieldDescription` | `@/components/ui/field`       | Accessible field wrappers and inline errors          |
| `Input`                                                 | `@/components/ui/input`       | Rate input; read-only currency                       |
| `RadioGroup`, `RadioGroupItem`                          | `@/components/ui/radio-group` | Billing mode choice                                  |
| `Label`                                                 | `@/components/ui/label`       | Radio option labels                                  |
| `Separator`                                             | `@/components/ui/separator`   | Divides flags from billing inside the card           |

---

## 4. UI/UX State Matrix

| State                      | Trigger Condition                              | Visual Presentation & Shadcn Elements                                        |
| :------------------------- | :--------------------------------------------- | :--------------------------------------------------------------------------- |
| **Idle / Initial**         | Card loaded, config exists                     | Form prefilled with the saved rate/mode; Save disabled until a change        |
| **Loading**                | Configs request pending                        | Existing card `Skeleton` (form not rendered)                                 |
| **Empty (not configured)** | No `obotaai_billing_config` row, or unparsable | `Alert`: "Not configured: calls can't be billed and campaigns can't start"   |
| **Data Rendered**          | Row present                                    | Form values + example cost lines                                             |
| **Validation Error**       | Bad rate on Save                               | `FieldError` under the rate; no request sent                                 |
| **Zero rate**              | Rate parses to 0                               | `Alert` warning "Calls will not be charged"; saving allowed                  |
| **Saving / Success**       | PUT in flight / returned                       | Button shows "Saving..." and is disabled; success `Alert`; configs refreshed |
| **Error (Network/Server)** | 4xx/5xx                                        | Destructive `Alert` with the backend message (e.g. platform-users-only 401)  |
| **Read-only**              | Missing `console:upsert_partner_config`        | Values shown, inputs disabled, Save hidden                                   |

---

## 5. Architecture & File Plan

- `lib/endpoints.ts`: add `PARTNER_CONFIG_BILLING`.
- `types/partner-config.ts`: `CALL_BILLING_CONFIG_KEY`, `VoiceBillingMode`, `CallBillingConfig`.
- `features/partner-configs/schema.ts`: `callBillingSchema`, `previewCharge`, `parseCallBilling` (defensive parse of the stored row).
- `features/partner-configs/api.ts`: `partnerConfigsApi.setCallBilling`.
- `features/partner-configs/hooks.ts`: `usePartnerConfigs` also returns `billing`; new `useSaveCallBilling`.
- `features/partner-configs/components/CallBillingForm.tsx`: the form; rendered inside `PartnerConfigCard`.

---

## 6. Edge Cases

| #   | Case                                                            | Behaviour                                                   |
| --- | --------------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | Stored value missing/invalid/unknown shape                      | Treated as not configured (never shown as 0)                |
| 2   | Rate `""`, `abc`, `-1`, `1000.01`, `1.00001`, `1e3`, `.5`, `5.` | Inline error, nothing sent                                  |
| 3   | Rate `0` and `1000`                                             | Accepted (0 shows the warning)                              |
| 4   | Float noise (`1.1`)                                             | Rate is kept as the typed string; preview uses integer math |
| 5   | Same values as saved                                            | Save stays disabled (no pointless write/history entry)      |
| 6   | Double click on Save                                            | Button disabled while saving: one request                   |
| 7   | Non-platform user presses Save (UI allowed it)                  | Backend 401 message shown; form keeps the user's input      |
| 8   | Partner changes between renders                                 | Draft resets for the new partner                            |
| 9   | Preview of 0 s / huge rate                                      | 0 s is never billed; amounts stay exact to 2 decimals       |

---

## 7. Acceptance Criteria (Gherkin Format)

### Scenario 1: Existing config is shown

- **Given** a user with `console:upsert_partner_config` and a partner with a billing row
- **When** the Partner Configs card loads (`ENDPOINTS.PARTNER_CONFIGS`)
- **Then** the form shows the saved rate and mode and the example costs
- **And** Save is disabled until something changes

### Scenario 2: Validation Error on Form Submission

- **Given** a rate of `abc`
- **When** the user clicks Save
- **Then** an inline `FieldError` is shown and no request is sent

### Scenario 3: Save sets the rate

- **Given** a valid rate and mode
- **When** the user clicks Save
- **Then** `PUT ENDPOINTS.PARTNER_CONFIG_BILLING` is called with `{voice_rate, voice_billing_mode, currency: "INR"}`
- **And** a success message is shown and the card reloads

### Scenario 4: Not configured

- **Given** a partner with no billing row
- **Then** the not-configured alert is shown and the form is empty with defaults (`MINUTE_BASED`, `INR`)

### Scenario 5: Unauthorized Access Gate

- **Given** a user lacking `console:upsert_partner_config`
- **Then** the form is read-only and Save is not rendered
- **And** if the backend answers 401 to a save, its message is displayed
