# Employee Offboarding Frontend Automation — Mandatory UI Automation Checklist (All Modules 01–05)

> **Purpose:** Every Employee Offboarding frontend Playwright test suite (`01` through `05`) MUST implement **100% of this checklist** before a sub-module is considered complete.
> **Core Principle:** 100% mocked frontend tests (zero live backend/DB dependency), engineered to run seamlessly on **both** the **Old Stable Baseline (`:3000`)** and the **New Refactored `@/core` Frontend (`:3001`)** while strictly catching real functional defects, security/validation regressions, API-contract violations, and dropped feature parity.

---

## Employee Offboarding Module Scope (5 Sub-Modules / 10 Routes)

| # | Folder | Route(s) | Permission Slug (`feature_name`) | Actions |
| :-: | :--- | :--- | :--- | :--- |
| 01 | `01_resignation_policy` | `/offboarding/resignation-policy`, `/offboarding/resignation-policy/[id]` *(NEW; OLD uses Details Modal)* | `company-resignation-policy-settings` | `view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model` |
| 02 | `02_termination_policy` | `/offboarding/termination-policy`, `/offboarding/termination-policy/[id]` | `company-termination-policy-settings` | `view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model` |
| 03 | `03_employee_resignation_management` | `/offboarding/employee-resignation-management`, `/offboarding/employee-resignation-management/[id]` | `employee-resignation-management` | `view`, `create`, `update`, `cancel`, `submit`, `audit-view`, `audit-view-model` |
| 04 | `04_my_resignation_requests` | `/offboarding/my-resignation-requests`, `/offboarding/my-resignation-requests/[id]` | `employee-resignation-request` *(singular!)* | `view`, `create`, `update`, `cancel`, `submit` |
| 05 | `05_employee_termination_management` | `/offboarding/employee-termination-management`, `/offboarding/employee-termination-management/[id]` | `employee-termination-management` | `view`, `create`, `update`, `cancel`, `submit`, `audit-view`, `audit-view-model` |

---

## 1. Strict API-Contract Verification (Mandatory on Every Test)
- [ ] Define an explicit `ALLOWED_<MODULE>_CONTRACTS` whitelist of exact `{ method, pattern }` entries matching `/api/employee/employee/*`, `/api/signatory/*`, and `/api/system_manager/*`.
- [ ] Attach a global `page.on('request')` listener (`attachOffboardingApiWhitelist`) collecting any unexpected offboarding/signatory request into `hits.unexpected`.
- [ ] Assert `expect(hits.unexpected).toEqual([])` on every functional test.
- [ ] Assert exact URL path, HTTP method (`GET`/`POST`/`PATCH`/`DELETE`), `Authorization: Bearer <token>` header, query params, JSON payloads, and **`multipart/form-data` FormData fields & filenames** for all letter/supporting-document uploads.

## 2. Page Layout, Headings, KPIs & Minimized Filters
- [ ] Verify main page heading (`PageTitle` `<h4>` on OLD OR desktop `TopbarPageTitle` on NEW).
- [ ] Verify **Filters panel starts minimized (collapsed) by default** on first load and expands cleanly on click.
- [ ] Verify table card header (dual-matched for module title on OLD & `"All Records"` on NEW) and exact visible table count (`1`).
- [ ] Verify Details KPI tiles (on NEW) and structured Details cards (`Employee Profile`, `Terms & Timeline`, `Financial & Agreement Overview`, `Statement, Comments & Documents`).

## 3. Filters, Dropdowns, Chips & Cascading Resets
- [ ] Verify **Company (`*`)** pre-selects user company, lists & searches companies, and switches company hitting `GET /fetch/?company_id=2` (for company-scoped modules 01, 02, 03, 05; self-service module 04 sends NO `company_id`).
- [ ] Verify dependent dropdowns (`Employee`, `Notice Period Policy/Type`, `Termination Type`, `Termination Reason`, `Status`) load dynamically and send exact query params.
- [ ] Verify **Reset** button lifecycle, **collapsed filter chip (`×`) removal**, and **Company switch cascading reset** (no stale child query params).
- [ ] Verify **Page 2 → Filter reset to Page 1**, **Hard Reload (`F5`)** state preservation, and **Browser Back (`goBack()`)** navigation.

## 4. All Modals, Placeholders, Domain Validation, Workflows & State Guards
- [ ] Verify **every modal** (Create, Edit, Details Modal on OLD Resignation Policy, Feature Audit History, Record Audit History, Submit Confirm, Cancel Confirm/Reason, Delete Confirm, Signatory Approval + Approve/Reject/Override Approve/Override Reject):
  - Mandatory red asterisks (`*`) on required fields vs optional (no `*`) fields.
  - Keyboard accessibility (`assertModalKeyboardAccessibility`) and clean dismiss via `Cancel`/`Close`, `Escape`, and header `×` with zero unintended API calls.
  - Empty & whitespace-only input blocked (zero `POST`/`PATCH`).
  - Domain rules:
    - **Policies (01 & 02):** `notice_period_days` bounds (`0` allowed, negative blocked, `>365` & 30-char name checks), blank `description` handling.
    - **Resignations (03 & 04):** Policy selection auto-filling notice days, live calculated `Last Working Day` & `Becomes Resigned On` (`LWD + 1`), `"Other"` reason requiring `Reason Details`, `"Payment in Lieu"` requiring positive `payment_in_lieu_amount`, self-service `min="today"` past-date lock & **policy-locked read-only Notice Period Days**, and Resignation Letter multipart upload (`.pdf`/`.png`).
    - **Terminations (05):** Standard vs **Mutual Agreement** (`mutual_agreement` / `early_retirement` / `voluntary_redundancy`) requiring positive `Settlement Amount` AND `Employee Mutual Agreement` acknowledgment, `"Other"` reason requiring `Reason Details`, optional `Payment in Lieu`, live `Last Working Day` & `Becomes Terminated On`, and **dual multipart file uploads** (`termination_letter` + `supporting_documents`).
    - **Signatory Approvals (03, 04, 05):** Multi-layer approval modal, `Approve` (`POST /api/signatory/{pk}/approve/`), `Reject` (mandatory comment validation → `POST /api/signatory/{pk}/reject/`), `Override Approve` (`POST /api/signatory/override-approve/`), `Override Reject` (mandatory comment validation → `POST /api/signatory/override-reject/`).
    - **Workflow Gating:** Draft/editable records expose `Submit`, `Edit`, `Cancel`; finalized/approved/cancelled records (`can_edit/can_submit/can_cancel=false`) hide workflow mutation buttons.
  - **Zero stale modal state** (`Edit → Cancel → Create New` resets cleanly).
  - **HTTP `400` input preservation** + **Double-submit lock** on slow `POST`/`PATCH`.

## 5. Table Columns, Formatting, Search & Pagination
- [ ] Verify total count badge (`25 records`), exact column headers, status/type/notice badges, formatted dates (`Month D, YYYY` on OLD / `DD-MM-YYYY` on NEW), debounced Search, Pagination Page 2 (`page=2`), and Rows-per-page `50` (`page_size=50`).
- [ ] Verify row click navigation and every item in Row Actions (`View Details`, `Record Audit History`, plus `Edit Policy`/`Delete Policy` on OLD Resignation Policy).

## 6. Loading States, Empty States & Error Resilience
- [ ] Verify **Empty State** renders cleanly without crashing.
- [ ] Verify **Loading Spinners / Skeletons** appear under delayed API responses (list + details) and clear once resolved.
- [ ] Verify **HTTP Error Resilience**: `500` on Fetch, `400` on Create/Edit, `500` on Delete/Submit/Cancel, invalid detail ID (`/999999` → HTTP `404`), and aborted network request — zero white-screen crashes.

## 7. Security, Auth & Granular RBAC
- [ ] **Unauthenticated User:** Redirects to `/auth/sign-in`.
- [ ] **Permission Denied (`view=false`):** Displays `Access Denied` and exposes zero records.
- [ ] **Read-Only User (`view=true` only):** Sees list & details cleanly while Create, Audit History, Edit, Submit, Cancel, and Delete controls remain hidden.
- [ ] **Mid-Session HTTP `401` Expiry** + **XSS / Bengali Unicode / Quotes / 500-char Boundary Inputs** safety (`window.__xss_fired` stays `undefined`).

## 8. Market-Standard 14-Device Responsive Matrix & Console Hygiene
- [ ] Mobile & Tablet (`360px`–`1024px`), 12"–16" Laptops (`1280px`–`1728px`), and 24" FHD – 32" 4K Monitors (`1920px`–`3840px`) with zero horizontal overflow (`<= 16px`).
- [ ] Zero critical console/runtime errors (`assertNoCriticalConsoleErrors`).

## 9. Runner, Time-Wise Report & Plain-English Bug Report Wiring
- [ ] Register every `TC-RP-*`, `TC-TP-*`, `TC-ERM-*`, `TC-MRR-*`, and `TC-ETM-*` ID in `runner.js` (`PLAIN_EXPECTED_BY_TEST_ID`).
- [ ] Register `test_offboarding` and all 5 sub-modules in `tests/helpers/timewise_report_generator.js`.
- [ ] Auto-update Doc #1 (`reports/report_timewise_summary.md`) and Doc #2 (`BUG_REPORT.md`).
- [ ] Maintain synced `<submodule>.spec.js`, `TEST_DESIGN.md`, and `TEST_GUIDE.md` in every sub-module folder.

---

## Pre-Audited Dual-Architecture Parity & Regression Watchlist

| Area | Finding | Test Coverage |
| :--- | :--- | :--- |
| **My Resignation Requests (NEW)** | `Notice Period (Days)` became editable by employee on Create & Edit (OLD enforces `disabled`/`readOnly`) | `TC-MRR-004`, `TC-MRR-008` *(strict regression check)* |
| **My Resignation Requests (NEW)** | Edit modal dropped `min="today"` past-date lock on Notice Start Date | `TC-MRR-008` *(strict regression check)* |
| **Termination Policy (NEW)** | `Created At` column removed from list table (OLD had 7 columns, NEW has 6) | `TC-TP-006` *(strict parity check)* |
| **Resignation / Termination / My Resignation (NEW)** | `Cancel` modal requires a Reason, yet `*Api.js` `cancel(id)` drops the 2nd arg and sends `{}` | `TC-ERM-011`, `TC-MRR-009`, `TC-ETM-011` *(verified payload)* |
| **Policy Create Modals (OLD)** | Empty `notice_period_days` coerces to `0` and values `> 365` pass JS guard | `TC-RP-005`, `TC-TP-005` |
| **Termination & My Resignation Details (OLD)** | HTTP `404` on `/details/` leaves infinite loading spinner (`!details` guard) | `TC-TP-V3-015`, `TC-MRR-V3-015` |
