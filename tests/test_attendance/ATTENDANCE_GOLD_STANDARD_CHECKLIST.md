# Attendance Frontend Automation — Mandatory Gold Standard Checklist (All Modules 01–09)

> **Purpose:** Every Attendance frontend Playwright test suite (`01` through `09`) MUST implement **100% of this checklist from the very beginning** before a module is considered complete.
> **Core Principle:** 100% mocked frontend tests (zero live backend/DB dependency), modeled strictly on the stable baseline (`localhost:3000`) to detect UI, workflow, placeholder, RBAC, responsive, and API-contract regressions on the refactored frontend (`localhost:3001`).

---

## 1. Strict API-Contract Verification (Mandatory on Every Test)
- [ ] Define an explicit `ALLOWED_<MODULE>_API_CONTRACTS` whitelist of exact `{ method, pattern }` entries matching the stable baseline `*Api.js`.
- [ ] Attach a global `page.on('request')` listener tracking any `/api/service_attendance/*` request outside the whitelist into `apiHits.unexpected`.
- [ ] Assert `expect(apiHits.unexpected).toEqual([])` in `afterEach` (Suite 1) and at the end of every test (Suite 2).
- [ ] Assert exact URL path, HTTP method (`GET`/`POST`/`PATCH`/`DELETE`), `Authorization: Bearer <token>` header, query params, and JSON payloads for every action.

## 2. Page Layout, Hub Tabs & Minimized Filters
- [ ] Verify main page heading (`<h1>`/`<h4>` role heading) is visible.
- [ ] If the page is a tabbed hub (e.g. Holiday Management), verify exact tab count, default active tab, tab switching (`?tab=` URL sync + preserved `company_id`), and unauthorized tab hiding under RBAC.
- [ ] Verify **Filters section starts minimized (collapsed) by default** on first load and expands cleanly on click.
- [ ] Verify **strict table/section card header titles** and **exact visible table/card counts** (catches `"All Records"` fallback or renamed section titles immediately).

## 3. Filters, Dropdowns, Chips & Cascading Resets
- [ ] Verify **Company (`*`)** pre-selects user company, lists all companies, supports dropdown search, and switches company hitting the list API with `company_id=2`.
- [ ] Verify every dependent dropdown (Location, Department, Designation, Employee, Status, Date) loads dynamically, supports Load More / Search where applicable, and filters table via exact query param.
- [ ] Verify **Reset** button disabled/enabled states and full filter reset (waiting for URL param sync before clicking Reset).
- [ ] Verify **collapsed filter chip (`×`) removal** clears the individual filter cleanly.
- [ ] Verify **Company switch cascade-resets** any active child filter (no stale `location_id` / `department_id` sent for Company 2).

## 4. All Modals, Modal Dropdowns, Placeholders & Form Rules
- [ ] Verify **every modal** (Create, Edit, View Details, Delete Confirm, Feature Audit History, Record Audit History, Bulk/Override modals):
  - Opens from its real user trigger, hits its exact API (`GET /details/`, `GET /history/`, `GET /model-history/`), and displays rendered content (not just empty shell).
  - Mandatory red asterisks (`*`) on every required field.
  - Exact input/dropdown/search **placeholders** (`Enter ...`, `dd/mm/yyyy`, `All Locations`, `Search by ...`).
  - **Modal dropdowns** actively opened, selected, and cleared (`×` back to placeholder / `null` payload).
  - **Empty submit blocked** (zero `POST`/`PATCH` hit + validation feedback).
  - **Field-specific validation & boundaries**: numeric min/max, negative constraints, `End Date >= Start Date`, `maxLength` caps (verified via attributes + live typing), mutually exclusive checkboxes, and conditional field show/hide & type conversion in both Create and Edit.
  - **All dismiss paths**: `Cancel` / `Close` button, keyboard `Escape` key, and header close (`×`, `.btn-close`) button close cleanly with zero unintended API calls.
  - **Delete confirmation**: Cancel aborts with zero `DELETE` hits; Confirm hits exact `DELETE` endpoint.

## 5. Table Columns, Formatting, Search & Pagination
- [ ] Verify total count badge (`N records`), exact column count & headers, status/type badges, null-value fallbacks (`All Locations`), subtitles, formatted dates, and long-text truncation (`...`).
- [ ] Verify table **Search** box placeholder and debounced filtering / API call.
- [ ] Verify **Pagination Page 2** (`page=2`) AND **Rows-per-page selector** (`page_size=50`).
- [ ] Verify row click (Details page or View modal) and every item in the **Row Actions** menu.
- [ ] Verify domain-specific row locks/protections (e.g., `is_locked: true` hides Edit and blocks inline edit).

## 6. Loading States, Empty States & API Error Resilience
- [ ] Verify **Empty State** (`results: []`) renders cleanly without crashing.
- [ ] Verify **Loading Spinners** appear under Promise-gated delayed API responses (list + details/modal) and clear once resolved.
- [ ] Verify **HTTP Error Resilience** across **ALL CRUD methods**: `500` on List/Load, `400` on Create (`POST`), `400` on Edit (`PATCH`), and `500` on Delete (`DELETE`) — zero client-side white-screen crashes, modals stay usable.

## 7. Security, Auth & Granular RBAC
- [ ] **Unauthenticated User:** Redirects to `/auth/sign-in`.
- [ ] **Permission Denied (`view=false`):** Authenticated user sees `Access Denied` and zero data rows/cards are exposed.
- [ ] **Read-Only User (`view=true`, write/audit denied):** Sees table/cards cleanly, while Create/Edit/Delete/Bulk/Override buttons and unauthorized tabs are hidden.

## 8. Market-Standard 14-Device Responsive Matrix & Console Hygiene
- [ ] Mobile & Tablet (`RESPONSIVE_VIEWPORTS_MOBILE_TABLET`: 360px, 375px, 414px, 768px, 1024px) — using `getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())`.
- [ ] 12", 13", 14", 15", and 16" Laptops (`RESPONSIVE_VIEWPORTS_LAPTOPS`: 1280px–1728px).
- [ ] 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors (`RESPONSIVE_VIEWPORTS_MONITORS`: 1920px–3840px).
- [ ] Zero critical browser/console runtime errors (`assertNoConsoleErrors`).

## 9. Runner & Plain-English Bug Report Wiring
- [ ] Register every `TC-<MOD>-*` ID with a single-line plain-English `Expected Result` in `attendance_test_runner.js`.
- [ ] Register submodule folder & `BUG-Report-Attendence - <Module>.md` in `SUBMODULE_BUG_REPORTS`.
- [ ] Keep unified spec, manual/automation design doc, and single-line Test Guide in sync.
- [ ] Verify with `node --check` and `npx playwright test ... --project=Desktop-1920x1080 --no-deps --list`.
