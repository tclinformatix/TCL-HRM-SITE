# Leave Management Frontend Automation — Mandatory Gold Standard Checklist (All Modules 01–08)

> **Purpose:** Every Leave Management frontend Playwright test suite (`01` through `08`) MUST implement **100% of this checklist** before a module is considered complete.
> **Core Principle:** 100% mocked frontend tests (zero live backend/DB dependency), modeled strictly on the stable baseline (`localhost:3000`) to detect UI, workflow, placeholder, RBAC, responsive, and API-contract regressions on the refactored frontend (`localhost:3001`).

---

## Leave Management Module Scope (8 Sub-Modules / 15 Routes)

| # | Folder | Route(s) | Permission Slug |
| :-: | :--- | :--- | :--- |
| 01 | `01_leave_policy` | `/leave-management/leave-policy`, `/leave-management/leave-policy/[id]` | `leave-policy` |
| 02 | `02_signatory_layers` | `/leave-management/signatory-layers`, `/leave-management/signatory-layers/[id]` | `leave-signatory-layers` |
| 03 | `03_leave_balance` | `/leave-management/leave-balance`, `/leave-management/leave-balance/[id]` | `leave-balance` |
| 04 | `04_employee_leave_management` | `/leave-management/employee-leave-management`, `/leave-management/employee-leave-management/[id]` | `employee-leave-management` |
| 05 | `05_my_leave_requests` | `/leave-management/my-leave-requests`, `/leave-management/my-leave-requests/[id]` | `my-leave-requests` |
| 06 | `06_employee_encashment` | `/leave-management/employee-encashment`, `/leave-management/employee-encashment/[id]` | `hr-encashment` |
| 07 | `07_my_encashment_requests` | `/leave-management/my-encashment-requests`, `/leave-management/my-encashment-requests/[id]` | `employee-encashment` |
| 08 | `08_leave_reports` | `/leave-management/leave-reports` | `leave-reports` |

---

## 1. Strict API-Contract Verification (Mandatory on Every Test)
- [ ] Define an explicit `ALLOWED_<MODULE>_API_CONTRACTS` whitelist of exact `{ method, pattern }` entries matching the stable baseline `*Api.js`.
- [ ] Attach a global `page.on('request')` listener tracking any `/api/service_leave_management/*` request outside the whitelist into `apiHits.unexpected`.
- [ ] Assert `expect(apiHits.unexpected).toEqual([])` on every test.
- [ ] Assert exact URL path, HTTP method (`GET`/`POST`/`PATCH`/`DELETE`), `Authorization: Bearer <token>` header, query params, and JSON payloads for every action.

## 2. Page Layout, Tabs, Banners & Minimized Filters
- [ ] Verify main page heading (`<h1>`/`<h4>` role heading) is visible.
- [ ] Verify tabs (e.g., Leave Balance tab in My Leave Requests) and summary banners (e.g., Encashable Summary Banner) render cleanly.
- [ ] Verify **Filters section starts minimized (collapsed) by default** on first load and expands cleanly on click.
- [ ] Verify **strict table/section card header titles** and **exact visible table/card counts** (catches `"All Records"` fallback or renamed titles immediately).

## 3. Filters, Dropdowns, Chips & Cascading Resets
- [ ] Verify **Company (`*`)** pre-selects user company, lists & searches companies, and switches company hitting the list API with `company_id=2`.
- [ ] Verify dependent dropdowns (Location, Department, Employee, Leave Policy/Type, Status, Year, Date pickers) load dynamically and filter via exact query params.
- [ ] Verify **Reset** button disabled/enabled lifecycle and full filter clear.
- [ ] Verify **collapsed filter chip (`×`) removal** clears individual filters cleanly.
- [ ] Verify **Company switch cascade-resets** child filters (no stale child query params).
- [ ] Verify **Page 2 → Filter reset to Page 1**, **Hard Reload (`F5`)** URL preservation, and **Browser Back (`goBack()`)** navigation.

## 4. All Modals, Placeholders, Validation & State Guards
- [ ] Verify **every modal** (Create, Edit, View, Bulk Action, Carry Forward, Export, Document Preview, Signatory, Feature/Record Audit History):
  - Mandatory red asterisks (`*`) on every required field.
  - Exact input/dropdown/search placeholders.
  - Empty submit & whitespace-only input blocked (zero `POST`/`PATCH`).
  - Conditional field show/hide & domain validation rules (dates, numeric bounds, half-day, carry-forward, encashment days, etc.).
  - **Zero stale modal state** (`Edit → Cancel → Create New` must be blank).
  - **HTTP `400` input preservation** + **Double-submit lock** on slow `POST`/`PATCH`.
  - Clean dismiss via `Cancel` / `Close`, keyboard `Escape`, and header `×` (`.btn-close`) with zero unintended API calls.
  - Delete/Cancel/Submit confirmation modals: Cancel aborts; Confirm hits exact API.

## 5. Table Columns, Formatting, Search & Pagination
- [ ] Verify total count badge (`N records`), exact column count & headers, status/type badges, formatted dates/currencies, and debounced Search.
- [ ] Verify **Pagination Page 2** (`page=2`) AND **Rows-per-page selector** (`page_size=50`).
- [ ] Verify row click navigation to `[id]` Details page and every item in **Row Actions**.

## 6. Loading States, Empty States & Error Resilience
- [ ] Verify **Empty State** renders cleanly without crashing.
- [ ] Verify **Loading Spinners / Skeletons** appear under Promise-gated delayed API responses (list + details) and clear once resolved.
- [ ] Verify **HTTP Error Resilience**: `500` on List/Load, `400` on Create/Update, `500` on Delete/Cancel, and aborted network request resilience — zero white-screen crashes.

## 7. Security, Auth & Granular RBAC
- [ ] **Unauthenticated User:** Redirects to `/auth/sign-in`.
- [ ] **Permission Denied (`view=false`):** Authenticated user sees `Access Denied` and zero data rows/cards are exposed.
- [ ] **Read-Only User (`view=true`, write/audit/export denied):** Sees list/details cleanly while Create/Edit/Delete/Bulk/Export/Audit buttons stay hidden.

## 8. Market-Standard 14-Device Responsive Matrix & Console Hygiene
- [ ] Mobile & Tablet (`360px`–`1024px`), 12"–16" Laptops (`1280px`–`1728px`), and 24" FHD – 32" 4K Desktop Monitors (`1920px`–`3840px`) with zero horizontal overflow.
- [ ] Zero critical console/runtime errors (`assertNoConsoleErrors`).

## 9. Runner, Time-Wise Report & Plain-English Bug Report Wiring
- [ ] Register every `TC-<MOD>-*` ID in `leave_test_runner.js` (`PLAIN_EXPECTED_BY_TEST_ID`).
- [ ] Auto-update Doc #1 (`tests/document/report_timewise_summary.md`) and Doc #2 (`BUG-Report-Leave - <SubModule>.md`).
- [ ] Keep unified `*_all.spec.js`, `*_manual_automation_test_design.md`, and `*_TEST_GUIDE.md` 100% synced.
