# Tasks: Partners Module & UI Revamp

Specification: `specs/active/partners-revamp/spec.md`
Status: `Completed`

---

## Phase 1: Contract, Types, Schemas & Hooks

- [x] Add `PartnerListParams` in `types/partner.ts` while preserving backend mirror fields
- [x] Update `features/partners/schema.ts` (fix `active_license` empty coercion, uppercase/trim GST & CIN, add `updatePartnerSchema`)
- [x] Update `features/partners/api.ts` and `features/partners/hooks.ts` (`usePartners` optional filter params, `usePartner` `refresh` callback)
- [x] Validate specification with `npm run factory:spec specs/active/partners-revamp`

## Phase 2: Partner Meta Shadcn Alignment

- [x] Upgrade `features/partner-meta/components/PartnerMetaComponents.tsx` to strict shadcn UI (`Card`, `Field`, `Input`, `Switch`, `Button`, `Alert`, `Separator`)
- [x] Upgrade `app/(admin)/partner-meta/page.tsx` raw `<select>` and layout to strict shadcn UI (`NativeSelect`, `Card`, `Alert`, `Skeleton`)
- [x] Update tests in `features/partner-meta/components/PartnerMetaComponents.test.tsx` and `app/(admin)/partner-meta/page.test.tsx`

## Phase 3: Strict Shadcn UI Components & Pages

- [x] Revamp `features/partners/components/PartnerTable.tsx` with `Avatar`, formatted GST/CIN (`—` fallback), contact, license count, semantic `Badge`, `Button`, and `DropdownMenu` actions
- [x] Revamp `features/partners/components/PartnerForm.tsx` strictly using shadcn `Field`, `Input`, `Textarea`, `Button`, and `Alert` (supporting create & edit modes)
- [x] Revamp `app/(admin)/partners/page.tsx` with workspace actions bar, 4 KPI cards, search & status filter toolbar, fixed-height `PartnerTable`, bounded pagination footer, inline status toggle, and `AlertDialog` delete confirmation
- [x] Revamp `app/(admin)/partners/new/page.tsx` with back button, `PageHeader`, `PartnerForm` `Card`, and Onboarding Guide `Card`
- [x] Revamp `app/(admin)/partners/[id]/page.tsx` with `PartnerDetailSkeleton`, hero summary `Card`, full edit `PartnerForm`, activation `Switch`, in-place `refresh()`, Partner Meta `Card`, metadata sidebar `Card`, and `AlertDialog` delete flow
- [x] Verify zero raw HTML form controls (`<button>`, `<input>`, `<select>`, `<textarea>`) exist across `features/partners/`, `app/(admin)/partners/`, `features/partner-meta/`, and `app/(admin)/partner-meta/`

## Phase 4: Acceptance Criteria & Coverage Verification

- [x] Expand unit tests in `features/partners/api.test.ts`, `features/partners/hooks.test.tsx`, and add `features/partners/schema.test.ts`
- [x] Expand component tests in `features/partners/components/PartnerTable.test.tsx` and `PartnerForm.test.tsx`
- [x] Add `app/(admin)/partners/page.test.tsx` and expand `app/(admin)/partners/pages.test.tsx`
- [x] Verify all 4 acceptance criteria scenarios and Jest coverage thresholds (>= 85% statements/lines, >= 80% functions)

## Phase 5: Software Factory Loop & Sign-off

- [x] Run `npm run factory:loop partners-revamp` and ensure all 4 harnesses pass
- [x] Run `npm run factory:shadcn features/partner-meta` and `npm run factory:shadcn app/\(admin\)/partner-meta`
- [x] Run `npm run typecheck`, `npm run lint`, and `npm run build` (0 errors)
- [x] Complete feature transition: `npm run factory:complete partners-revamp`
