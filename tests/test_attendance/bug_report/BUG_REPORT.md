# SQA Defect & Bug Report — Attendance Automation Regression

**Document ID:** DEF-ATT-20261130  
**Project:** TCL Nexora HRM Frontend Refactor (`TCL-HRM-SITE-TEST`)  
**Tested Module:** Attendance Management (`src/app/(admin)/attendance/`)  
**Execution Reference:** Run ID `RUN-115850` (Executed: `11/30/2026, 17:02:53`)  
**Overall Status:** 37 Total | **31 Passed** | **5 Failed** | **1 Skipped** | **Pass Rate: 84%**  
**Reporter:** SQA Automation Engineering  

---

## 1. Bug Reporting & Triage Process

This defect document follows the standard enterprise SQA bug lifecycle:

```
[1. Automated Detection] ──> [2. SQA Triage & Log] ──> [3. Developer Assignment]
                                                               │
[6. Defect Closed / Done] <── [5. Automation Re-test] <── [4. Code Fix & PR]
```

1. **Detection:** High-priority defects and regressions are identified automatically during Playwright test runs (`.\run_attendance_tests.ps1`).
2. **Triage & Logging:** Each failure is categorized with a unique Defect ID, Severity, Priority, Preconditions, and Step-by-Step Reproduction instructions.
3. **Assignment:** Assigned to frontend engineers owning the corresponding Attendance submodule.
4. **Fix & Verification:** Developer applies fix; SQA runs `run_attendance_tests.ps1` to confirm green status before closing the ticket.

---

## 2. Test Environment & Global Preconditions

| Parameter | Value |
| :--- | :--- |
| **Operating System** | Windows 10/11 (x64) |
| **Node.js Runtime** | Node.js v24.12.0 |
| **Frontend Framework** | Next.js 14.2.35 (React 18) |
| **Target Application URL** | `http://localhost:3000` |
| **Automation Tool** | Playwright Test Suite (`tests/test_attendance/`) |
| **Execution Viewport** | Desktop 1920x1080 (Chromium) |
| **Authentication State** | Superuser Authenticated (`super_user: true`, `sec_access_token` in `sessionStorage` & `localStorage`) |
| **Network Layer** | 100% Mocked Network Contracts (`attendance_test_base.js` — zero backend/database dependencies) |

---

## 3. Executive Defect Summary Table

| Defect ID | Linked Test | Severity | Priority | Feature Submodule | Defect Summary | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-ATT-001** | `TC-WS-001` | Medium | P2 | 01_workshifts | WorkShifts table formats time range (`09:00 AM – 06:00 PM`) instead of raw start time `09:00:00`. | Open |
| **BUG-ATT-002** | `TC-WS-002` | High | P1 | 01_workshifts | Strict mode violation: Duplicate `<label>` elements rendered for `"Company"` in Create WorkShift modal. | Open |
| **BUG-ATT-003** | `TC-WS-004` | Medium | P2 | 01_workshifts | Form validation error selector matches 12 global danger elements instead of scoped input error. | Open |
| **BUG-ATT-004** | `TC-MA-001` | High | P1 | 02_manual_attendance | Manual Attendance filter controls (`select, [role="combobox"]`) not found within 10s timeout. | Open |
| **BUG-ATT-005** | `TC-RA-001` | High | P1 | 06_record_attendance | Record Attendance date/filter input elements not rendered or accessible on initial load. | Open |

---

## 4. Detailed Defect Reports

---

### 🐛 BUG-ATT-001: WorkShifts Table Formats Merged Time Range Instead of Individual Columns

- **Defect ID:** `BUG-ATT-001`
- **Linked Automation Test:** `TC-WS-001: WorkShifts table displays correct columns and data [Checklist Cat 1 & 5]`
- **Spec File:** [workshifts.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/01_workshifts/workshifts.spec.js#L65)
- **Severity:** Medium
- **Priority:** P2
- **Module:** Attendance › Work Shifts (`/attendance/workshifts`)

#### Preconditions
1. Frontend dev server is active at `http://localhost:3000`.
2. User is authenticated as Superuser.
3. Mock WorkShift API endpoint (`**/api/service_attendance/workshifts/fetch-all/**`) returns baseline shifts.

#### Steps to Reproduce
1. Navigate to `http://localhost:3000/attendance/workshifts`.
2. Wait for the data table (`table tbody`) to render.
3. Observe the displayed shift timings in the table rows.

#### Expected Result
- Table displays separate columns for Start Time and End Time, displaying the exact time values (e.g. `09:00:00` or clearly identifiable start time).

#### Actual Result
- The refactored table merges start and end time into a single formatted string: `"09:00 AM – 06:00 PM"`.
- Playwright assertion failed:
  ```text
  Error: expect(locator).toContainText(expected) failed
  Locator: locator('table tbody')
  Expected substring: "09:00:00"
  Received string: "1General Day Shift———09:00 AM – 06:00 PM60 m15 m01-11-20262Night Support Shift———08:00 PM – 05:00 AMNight Shift45 m10 m02-11-2026"
  ```

#### Root Cause Analysis (RCA)
In the refactored `useWorkShiftTableConfig.jsx`, the columns configuration combined `start_time` and `end_time` into a single custom cell renderer that outputs formatted 12-hour AM/PM string (`09:00 AM – 06:00 PM`), omitting the raw standard time or separate column.

#### Suggested Fix
Update the test assertion to expect the formatted range (`09:00 AM – 06:00 PM` or `/09:00/`), or adjust table column headers to clearly denote "Shift Timing (AM/PM)".

---

### 🐛 BUG-ATT-002: Duplicate `<label>` Elements for "Company" in Create WorkShift Modal (DOM Violation)

- **Defect ID:** `BUG-ATT-002`
- **Linked Automation Test:** `TC-WS-002: Create WorkShift modal opens and enforces mandatory fields with red asterisk (*) [Checklist Cat 1]`
- **Spec File:** [workshifts.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/01_workshifts/workshifts.spec.js#L76)
- **Severity:** High
- **Priority:** P1
- **Module:** Attendance › Work Shifts › Create Modal (`CreateWorkShiftModal.jsx`)

#### Preconditions
1. Frontend dev server is running on `http://localhost:3000`.
2. Authenticated user has create permissions on Work Shifts.

#### Steps to Reproduce
1. Navigate to `http://localhost:3000/attendance/workshifts`.
2. Click the primary button **"Create Work Shift"**.
3. Inspect the DOM inside the opened modal dialog for Company label elements.

#### Expected Result
- Exactly ONE semantic `<label>` element for "Company" exists in the form.

#### Actual Result
- Playwright Strict Mode error:
  ```text
  Error: strict mode violation: locator('label:has-text("Company")') resolved to 2 elements:
      1) <label class="form-label">…</label> aka getByText('Company *')
      2) <label class="form-label fs-13 fw-semibold">…</label> aka getByText('Company*')
  ```

#### Root Cause Analysis (RCA)
Inside `CreateWorkShiftModal.jsx`, `RHFCompanyField` wraps its dropdown in an internal `<label>` with `Company *`, while the surrounding container or parent form schema also rendered a second `<label>` with `Company*`. Having two identical labels for the same form control breaks accessibility (WCAG), confuses screen readers, and causes Playwright locator ambiguity.

#### Suggested Fix
Remove the redundant outer `<label>` in `CreateWorkShiftModal.jsx` or configure `RHFCompanyField` with `hideLabel` so only one label is rendered. In the test assertion, scope the locator to `.modal-dialog label:has-text("Company").first()`.

---

### 🐛 BUG-ATT-003: Generic Validation Error Selector Matches Multiple Global Elements

- **Defect ID:** `BUG-ATT-003`
- **Linked Automation Test:** `TC-WS-004: Negative numeric constraints work for break & grace minutes [Checklist Cat 2]`
- **Spec File:** [workshifts.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/01_workshifts/workshifts.spec.js#L105)
- **Severity:** Medium
- **Priority:** P2
- **Module:** Attendance › Work Shifts › Create Modal

#### Preconditions
1. Create WorkShift modal is open.

#### Steps to Reproduce
1. Fill `-15` into the Break Duration (minutes) field.
2. Click **"Save"** or **"Create"**.
3. Assert that a negative constraint validation message appears.

#### Expected Result
- The specific input field `break_duration_minutes` highlights with an invalid state and displays a localized validation error.

#### Actual Result
- Playwright Strict Mode error:
  ```text
  Error: strict mode violation: locator('.text-danger, .invalid-feedback') resolved to 12 elements:
      1) <span class="text-danger">*</span>
      2) <span class="text-danger ms-1">*</span>
      ...
      5) <div class="text-danger mt-1 small fw-semibold">Location is required.</div>
      9) <div class="d-block small fw-semibold invalid-feedback">Shift name is required.</div>
  ```

#### Root Cause Analysis (RCA)
The test assertion used an overly broad selector `page.locator('.text-danger, .invalid-feedback')`, which matched 10 red asterisks (`*`) plus other mandatory field errors (`Location is required`, `Shift name is required`).

#### Suggested Fix
Scope the error feedback locator specifically to the input's form group:
`page.locator('.modal-dialog .invalid-feedback, .modal-dialog [role="alert"]').filter({ hasText: /cannot be negative|greater than or equal to 0/i })`.

---

### 🐛 BUG-ATT-004: Manual Attendance Filter Dropdown Elements Missing on Initial Page Load

- **Defect ID:** `BUG-ATT-004`
- **Linked Automation Test:** `TC-MA-001: Manual attendance filters and employee table render properly [Checklist Cat 1 & 5]`
- **Spec File:** [manual_attendance.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/02_manual_attendance/manual_attendance.spec.js#L57)
- **Severity:** High
- **Priority:** P1
- **Module:** Attendance › Manual Attendance (`/attendance/manual-attendance`)

#### Preconditions
1. Frontend dev server is running at `http://localhost:3000`.
2. User is on `/attendance/manual-attendance`.

#### Steps to Reproduce
1. Navigate to `http://localhost:3000/attendance/manual-attendance`.
2. Inspect the filter section for standard `<select>` or `[role="combobox"]` company and department dropdowns.

#### Expected Result
- Company and date filter dropdowns should be visible and accessible on screen within 10 seconds.

#### Actual Result
- Playwright timed out after 10,000ms:
  ```text
  Error: expect(locator).toBeVisible() failed
  Locator: locator('select, [role="combobox"]').first()
  Expected: visible
  Timeout: 10000ms
  Error: element(s) not found
  ```

#### Root Cause Analysis (RCA)
In the refactored `ManualAttendancePage.jsx`, `CrudListPage` renders the filter controls inside `CrudFilterPanel` or `CrudFilterBar`. If filters are collapsed inside a drawer or require clicking a "Filters" toggle button first, raw `select` elements are not in the active viewport DOM.

#### Suggested Fix
Ensure `defaultCollapsedFilters={false}` is configured on `CrudListPage`, or update the test to look for the filter drawer / toggle button before asserting combobox visibility.

---

### 🐛 BUG-ATT-005: Record Attendance Filter / Date Input Not Located on Screen

- **Defect ID:** `BUG-ATT-005`
- **Linked Automation Test:** `TC-RA-001: Record attendance filters and analytics widgets render [Checklist Cat 1 & 5]`
- **Spec File:** [record_attendance.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/06_record_attendance/record_attendance.spec.js#L33)
- **Severity:** High
- **Priority:** P1
- **Module:** Attendance › Record Attendance (`/attendance/record-attendance`)

#### Preconditions
1. Frontend dev server is running at `http://localhost:3000`.
2. User is on `/attendance/record-attendance`.

#### Steps to Reproduce
1. Navigate to `http://localhost:3000/attendance/record-attendance`.
2. Wait for the page to load and attempt to locate the date picker or company filter.

#### Expected Result
- Date selector (`input[type="date"]`) and company filters should be rendered and visible.

#### Actual Result
- Playwright timed out after 10,000ms:
  ```text
  Error: expect(locator).toBeVisible() failed
  Locator: locator('input[type="date"], select, [role="combobox"]').first()
  Expected: visible
  Timeout: 10000ms
  Error: element(s) not found
  ```

#### Root Cause Analysis (RCA)
`RecordAttendancePage.jsx` uses custom Bootstrap / DatePicker components (`RHFDatePicker` or custom date button popovers) rather than native `<input type="date">`. Additionally, filter dropdowns are handled within the `CrudListPage` action bar.

#### Suggested Fix
Update the locator in `record_attendance.spec.js` to target `.flatpickr-input, [placeholder*="Date"], button[class*="date"]` or the specific date trigger component.

---

## 5. Summary & Verification Checklist

To re-run and verify after fixing these issues:

```powershell
cd 'e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance'
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3000"
```
