# Tasks: Api Keys Multi

Specification: `specs/active/api-keys-multi/spec.md`
Status: `In Progress`

---

## Phase 1: Contract, Types & Endpoints

- [x] Register API endpoint in `lib/endpoints.ts`
- [x] Define backend mirror interfaces in `types/api-keys.ts`
- [x] Write Zod validation schemas in `features/api-keys/schema.ts`
- [x] Run `npm run factory:arch` to verify endpoint compliance

## Phase 2: API Client & Hooks

- [x] Implement `features/api-keys/api.ts` using `consoleApi`
- [x] Write unit tests for API in `features/api-keys/api.test.ts`
- [x] Implement query & mutation hooks in `features/api-keys/hooks.ts`
- [x] Write hook tests in `features/api-keys/hooks.test.tsx`

## Phase 3: Shadcn UI Components & Page Composition

- [x] Review Shadcn Component Manifest from `spec.md`
- [x] Implement domain form/table components in `features/api-keys/components/`
- [x] Verify zero raw HTML tags (`<button>`, `<input>`, etc.) are used
- [x] Compose admin page in `app/(admin)/api-keys/page.tsx`
- [x] Wrap page in `<ProtectedRoute requiredPermission="console:list_api_keys">`

## Phase 4: Acceptance Criteria & Coverage Verification

- [x] Write integration/page tests in `app/(admin)/api-keys/page.test.tsx`
- [x] Verify Scenario 1 (Successful Data Retrieval)
- [x] Verify Scenario 2 (Validation Errors)
- [x] Verify Scenario 3 (Unauthorized Access Gate)
- [x] Verify Jest test coverage meets thresholds (>= 85% statements/lines, >= 80% functions)

## Phase 5: Software Factory Loop & Sign-off

- [x] Run `npm run factory:loop api-keys-multi` and ensure all 4 harnesses pass
- [x] Run `npm run typecheck` (0 errors)
- [x] Run `npm run lint` (0 errors)
- [x] Complete feature transition: `npm run factory:complete api-keys-multi`
