# Time-Wise Test Execution Summary & System Efficiency Report

> **Single-Timestamp Batch Log:** Every test run is stored as an immutable timestamped batch with **Batch Overall**, **Module / Feature**, and **Sub-Module** breakdowns (`Total`, `Passed`, `Failed`, `Skipped`, `Pass Rate`, `Efficiency Δ`, and exact `Failed Test Cases`).
> Old batches are never overwritten — after editing code or adding new tests, compare old vs. new batches directly to track system efficiency over time.

- **Last Updated:** `2026-12-03 17:16:30`
- **Total Recorded Batches:** **1**

---

## 1. Master Time-Wise Batch Efficiency Timeline (Newest First)

| Batch ID | Batch Timestamp | Target URL | Scope / Features | Total | Passed | Failed | Skipped | Pass Rate | Efficiency Δ (vs Prev) | Duration | Status |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **BATCH-001** | `2026-12-03 17:16:30` | `http://localhost:3001` | Attendance (All 9 Sub-Modules: 01 to 09) | **254** | **192** | **62** | **0** | **75.6%** | Baseline | `26m 01s` | ❌ FAILED |

## 2. Old vs. New Efficiency Comparison (Latest vs. Previous Batch per Target URL)

### Target: `http://localhost:3001`
- **Current Baseline:** `BATCH-001` (`2026-12-03 17:16:30`) — **75.6%** (192/254 passed, 62 failed, 0 skipped). *Run a second batch on `http://localhost:3001` to view Old vs. New efficiency deltas.*

---

## 3. Detailed Batch-by-Batch Breakdown (All Historical Batches Preserved)

### 🕒 BATCH-001 — `2026-12-03 17:16:30` | `http://localhost:3001` | ❌ FAILED

- **Batch Timestamp:** `2026-12-03 17:16:30` *(Run ID: `RUN-151763` | Duration: `26m 01s`)*
- **Scope:** Attendance (All 9 Sub-Modules: 01 to 09)
- **Batch Totals:** **254** Total | **192** Passed | **62** Failed | **0** Skipped | **Pass Rate: 75.6%** (Initial Baseline)

#### Feature / Module Summary (`2026-12-03 17:16:30`)

| Feature / Module | Sub-Modules | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Attendance** | 9 | **254** | 192 | 62 | 0 | **75.6%** | Baseline | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-014`, `TC-MA-001`, `TC-MA-011` *+56 more* |

#### Sub-Module Breakdown (`2026-12-03 17:16:30`)

| # | Feature / Module | Sub-Module | Total | Passed | Failed | Skipped | Pass Rate | Δ vs Prev | Status | Failed Test Cases |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Attendance | **01 Work Shifts** | 38 | 34 | 4 | 0 | **89.5%** | Baseline | ❌ FAILED | `TC-WS-V1-001`, `TC-WS-V3-006`, `TC-WS-V3-012`, `TC-WS-V3-014` |
| 2 | Attendance | **02 Manual Attendance** | 30 | 23 | 7 | 0 | **76.7%** | Baseline | ❌ FAILED | `TC-MA-001`, `TC-MA-011`, `TC-MA-012`, `TC-MA-V3-002`, `TC-MA-V3-006`, `TC-MA-V3-007` *+1 more* |
| 3 | Attendance | **03 Attendance Settings** | 30 | 29 | 1 | 0 | **96.7%** | Baseline | ❌ FAILED | `TC-AS-001` |
| 4 | Attendance | **04 Company Holiday** | 34 | 24 | 10 | 0 | **70.6%** | Baseline | ❌ FAILED | `TC-CH-001`, `TC-CH-006`, `TC-CH-010`, `TC-CH-011`, `TC-CH-016`, `TC-CH-V3-004` *+4 more* |
| 5 | Attendance | **05 Employee Regularization** | 26 | 21 | 5 | 0 | **80.8%** | Baseline | ❌ FAILED | `TC-ER-001`, `TC-ER-004`, `TC-ER-005`, `TC-ER-V3-007`, `TC-ER-V3-008` |
| 6 | Attendance | **06 Record Attendance** | 25 | 21 | 4 | 0 | **84.0%** | Baseline | ❌ FAILED | `TC-RA-001`, `TC-RA-004`, `TC-RA-008`, `TC-RA-V3-007` |
| 7 | Attendance | **07 Overtime Management** | 26 | 19 | 7 | 0 | **73.1%** | Baseline | ❌ FAILED | `TC-OT-001`, `TC-OT-003`, `TC-OT-005`, `TC-OT-009`, `TC-OT-011`, `TC-OT-V3-006` *+1 more* |
| 8 | Attendance | **08 My Regularization Request** | 25 | 11 | 14 | 0 | **44.0%** | Baseline | ❌ FAILED | `TC-MR-001`, `TC-MR-002`, `TC-MR-003`, `TC-MR-004`, `TC-MR-005`, `TC-MR-007` *+8 more* |
| 9 | Attendance | **09 Attendance Reports** | 20 | 10 | 10 | 0 | **50.0%** | Baseline | ❌ FAILED | `TC-AR-001`, `TC-AR-003`, `TC-AR-004`, `TC-AR-005`, `TC-AR-006`, `TC-AR-007` *+4 more* |

#### Failed Test Cases Detail (`2026-12-03 17:16:30`)

- **Attendance → 01 Work Shifts** (4 failed / 38 total):
  - ❌ **`TC-WS-V1-001`** — Page displays title "Work Shifts" and Filter section is minimized by default with expand option *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-WS-V3-006`** — WorkShifts main list table header displays exact title "Workshifts List" and renders exactly 1 visible table … *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-WS-V3-012`** — Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switch cascading filter r… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-WS-V3-014`** — Loading spinners appear cleanly while Work Shifts list and details API calls are pending and clear once loade… *(Reason: ReferenceError: V1_WORKSHIFTS_PAGE_1 is not defined)*
- **Attendance → 02 Manual Attendance** (7 failed / 30 total):
  - ❌ **`TC-MA-001`** — Page displays title "Manual Attendance", filters, and employee attendance table [Checklist Cat 1 & 5] *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MA-011`** — Inline editing an existing employee row enforces Remarks (*) and hits PATCH update API [Checklist Cat 2, 3, 4… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MA-012`** — Inline editing a new/absent employee row hits POST create API with valid payload [Checklist Cat 3 & 4] *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MA-V3-002`** — Frontend handles 500 fetch error and 400 inline update error gracefully [Checklist Cat 4] *(Reason: Test timeout of 60000ms exceeded.)*
  - ❌ **`TC-MA-V3-006`** — Filter section is minimized (collapsed) by default on first page load and expands on click [Checklist Cat 1 &… *(Reason: Error: Filter section must be minimized (collapsed) by default when first opening Manual Attendance)*
  - ❌ **`TC-MA-V3-007`** — Manual Attendance table header displays exact title "Manual Attendance List" and renders exactly 1 visible ta… *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-MA-V3-012`** — Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switch cascading filter r… *(Reason: Error: expect(locator).toBeVisible() failed)*
- **Attendance → 03 Attendance Settings** (1 failed / 30 total):
  - ❌ **`TC-AS-001`** — Page displays title "Attendance Settings", Filters starts minimized by default with expand option, and hits i… *(Reason: Error: expect(locator).toBeVisible() failed)*
- **Attendance → 04 Company Holiday** (10 failed / 34 total):
  - ❌ **`TC-CH-001`** — Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filters by default, and h… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-CH-006`** — Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty submit is blocked w… *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-CH-010`** — Clicking a holiday row opens "Holiday Details" modal, hits GET /company-holiday/101/details/, and displays fu… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-CH-011`** — Row Actions menu displays View, Edit, Record Audit History, and Delete; clicking View opens Holiday Details m… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-CH-016`** — Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears active Location fil… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-CH-V3-004`** — Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are hidden [Checklist C… *(Reason: Error: expect(locator).toHaveCount(expected) failed)*
  - ❌ **`TC-CH-V3-005`** — Weekly Holiday View displays Non-Working Days and Edit pre-selects weekday pills & saves toggled weekdays via… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-CH-V3-006`** — Company Holiday table header displays exact title "Company Holidays List" and renders exactly 1 visible table… *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-CH-V3-012`** — Modals close cleanly via keyboard Escape key and header close (x) button without submitting [Checklist Cat 6] *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-CH-V3-013`** — Loading spinners appear cleanly while list and holiday details API responses are pending and clear once loade… *(Reason: Error: expect(locator).toBeVisible() failed)*
- **Attendance → 05 Employee Regularization** (5 failed / 26 total):
  - ❌ **`TC-ER-001`** — Page displays "Employee Regularization Requests" heading, Filters minimized by default with expand option, an… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-ER-004`** — Start Date and End Date filters select valid past dates and pass start_date & end_date to GET /fetch-all/ [Ch… *(Reason: Test timeout of 60000ms exceeded.)*
  - ❌ **`TC-ER-005`** — Reset button, collapsed filter chip (x) clear, and Company switch cascading reset all clear active filters cl… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-ER-V3-007`** — List table header strictly displays "Employee Regularization List" and renders exactly 1 visible table [Check… *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-ER-V3-008`** — Details page displays "Employee Regularization Details" heading and exact 3 section cards for approved record… *(Reason: Error: expect(locator).toBeVisible() failed)*
- **Attendance → 06 Record Attendance** (4 failed / 25 total):
  - ❌ **`TC-RA-001`** — Page displays "Attendance Records" heading, Filters minimized by default with expand option, and hits initial… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-RA-004`** — Date filter change, Reset button, collapsed chip (x) clear, and Company switch cascading reset all work clean… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-RA-008`** — Export Reports opens Select Company Report Type (4 cards), exports Daily PDF and queues Monthly Calendar Exce… *(Reason: Test timeout of 60000ms exceeded.)*
  - ❌ **`TC-RA-V3-007`** — Table card header strictly displays "Attendance Records" and renders exactly 1 visible table [Checklist Cat 1… *(Reason: Error: expect(locator).toContainText(expected) failed)*
- **Attendance → 07 Overtime Management** (7 failed / 26 total):
  - ❌ **`TC-OT-001`** — Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimized Filters, and hits … *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-OT-003`** — Add Overtime Type modal validates required fields, placeholders, Esc/(x) dismiss, rate_multiplier range, and … *(Reason: Error: expect(locator).toBeHidden() failed)*
  - ❌ **`TC-OT-005`** — Clicking Overtime Type row opens "Overtime Type Details" modal and Row Actions shows View, Edit, History & De… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-OT-009`** — Overtime Record tab filters (Overtime Type, Employee, Status), Reset, collapsed chip (x), and Feature Audit H… *(Reason: Test timeout of 60000ms exceeded.)*
  - ❌ **`TC-OT-011`** — Add Overtime Record modal validates fields & numeric bounds (hours 0-24, rate >= 0) and submits POST /overtim… *(Reason: Error: expect(received).toBe(expected) // Object.is equality)*
  - ❌ **`TC-OT-V3-006`** — Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edit/Delete controls ar… *(Reason: Error: expect(locator).toHaveCount(expected) failed)*
  - ❌ **`TC-OT-V3-007`** — Table card header strictly displays "Overtime List" and renders exactly 1 visible table [Checklist Cat 1 & 5] *(Reason: Error: expect(locator).toContainText(expected) failed)*
- **Attendance → 08 My Regularization Request** (14 failed / 25 total):
  - ❌ **`TC-MR-001`** — Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-all APIs *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MR-002`** — Company (*) filter pre-selection, multi-company search, and switching Company hits fetch-all with company_id=2 *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MR-003`** — Requested Status & Status filters load options from /utils/ and filter table via exact query params *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MR-004`** — Start Date & End Date pickers select valid past dates and pass start_date & end_date to fetch-all *(Reason: Test timeout of 60000ms exceeded.)*
  - ❌ **`TC-MR-005`** — Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company switch cascading reset *(Reason: Error: expect(locator).toBeDisabled() failed)*
  - ❌ **`TC-MR-007`** — New Request modal disables Submit before Date, fetches attendance, excludes on_leave/half_day, verifies place… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MR-008`** — New Request modal handles 404 attendance error, enforces required fields, and submits valid Present request v… *(Reason: Test timeout of 60000ms exceeded.)*
  - ❌ **`TC-MR-012`** — Details Page (Draft id=401) Edit opens pre-filled modal, closes via Esc, validates empty Reason, and saves vi… *(Reason: Error: expect(locator).toHaveValue(expected) failed)*
  - ❌ **`TC-MR-V3-002`** — HTTP 500 on list load and HTTP 400 on Create & Update stay stable without white-screen crash *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-MR-V3-004`** — Unauthenticated user visiting /attendance/my-regularization-request redirects to /auth/sign-in *(Reason: Error: expect(page).toHaveURL(expected) failed)*
  - ❌ **`TC-MR-V3-005`** — Permission Denied (attendance-regularization-request: view=false) shows Access Denied and zero rows *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-MR-V3-006`** — Read-only user (view=true only) sees table while New Request, Feature Audit History, and Details Submit/Edit/… *(Reason: Error: expect(locator).toHaveCount(expected) failed)*
  - ❌ **`TC-MR-V3-007`** — Strict table card header title displays "My Regularization Request List" with exactly 1 visible table *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-MR-V3-008`** — Details page displays "Regularization Request Details" heading and all 3 section cards for an approved record *(Reason: Error: expect(locator).toBeVisible() failed)*
- **Attendance → 09 Attendance Reports** (10 failed / 20 total):
  - ❌ **`TC-AR-001`** — Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report cards, hits catalogue/l… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-AR-003`** — Opening Attendance Summary hits preview API and renders KPI cards, By Department, By Location, and 18-column … *(Reason: Error: expect(locator).toHaveCount(expected) failed)*
  - ❌ **`TC-AR-004`** — Opening Attendance Exceptions hits preview API, renders 6 KPI cards, By Exception Type with Share col, Except… *(Reason: Error: expect(locator).toHaveCount(expected) failed)*
  - ❌ **`TC-AR-005`** — Report Filters start minimized by default and expand showing all expected fields and placeholders *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-AR-006`** — Applying Location, Department, Employee Search, and From/To Dates hits preview with exact query params and ch… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-AR-007`** — Exceptions filters (Exception Type & Late Threshold) pass exact params and Company switch reloads utils & pre… *(Reason: Error: expect(locator).toBeVisible() failed)*
  - ❌ **`TC-AR-V3-005`** — Unauthenticated user visiting /attendance/attendance-reports redirects to /auth/sign-in *(Reason: Error: expect(page).toHaveURL(expected) failed)*
  - ❌ **`TC-AR-V3-006`** — Permission Denied (attendance-reports: view=false) displays Access Denied and zero report cards *(Reason: Error: expect(locator).toContainText(expected) failed)*
  - ❌ **`TC-AR-V3-007`** — Read-only user (view=true, export=false) views Catalogue & Preview while View PDF and Download Excel are hidd… *(Reason: Error: expect(locator).toHaveCount(expected) failed)*
  - ❌ **`TC-AR-V3-008`** — Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exact 3 cards, active re… *(Reason: Error: expect(locator).toBeVisible() failed)*

---

