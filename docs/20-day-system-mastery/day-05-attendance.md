# Day 5 — Attendance, Workshifts, BioTime Sync, Regularization, Overtime, Holidays & Reports

> **Date:** 2026-12-14 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — `src/app/(admin)/attendance/`):**
> - **Policy & Schedule Setup:** `attendance-settings` (Company Settings + `LocationPunchWindows`), `workshifts` (List + `[id]` Assigned Employees)
> - **Daily Time Tracking & BioTime Engine:** `record-attendance` (Records, `DetailedAttendanceTable`, `IngestHealthBanner`, `AttendanceAnalyticsSection`, `SyncModal`, `LockModal`, Report Export Modals, WebSocket live refresh), `manual-attendance` (Inline Edit + Bulk Excel/CSV Upload)
> - **Exceptions & Approvals:** `employee-regularization` (Admin List + `[id]` Detail), `my-regularization-request` (Self-Service List + `[id]` Detail)
> - **Overtime & Holiday Hubs (Arch B Multi-CRUD Tabbed Hubs):** `overtime` (`overtime-type` + `overtime-record` + `[id]`), `holiday` (`company-holiday` + `employee-specific-holiday`)
> - **Analytics & Reporting:** `attendance-reports` (Arch C `ReportHubPage` — Register, Summary, Exception)
>
> **HRM Backend (`TCL-HRM-API` :8000):** `attendance/` (`models.py`, `urls.py`, `consumers.py` [`ws/attendance/`], `biotime_service.py`, `attendance_engine.py`, `attendance_calculator.py`, `attendance_lock.py`, `shift_resolver.py`, `holiday_calendar.py`, `ingest_coverage.py`, `ingest_health.py`, `tasks.py`, `viewset/*`, `reports/*`), `business_company.models.Holiday`, `service_payroll.models` (`OvertimeType`, `OvertimeRecord`)  
> **Downstream Consumers:** Day 6 (`service_leave_management` — leave vs attendance status sync), Day 9 (`service_payroll` — locked attendance days, late penalties, overtime hours/payouts, holiday pay)

---

## 1. Big Picture: What Day 5 Solves & How It Powers Time-to-Pay

If Day 4 (`Employees`) establishes **who** works for the company and their baseline work schedule (`EmployeeWorkSchedule`), **Day 5 (`Attendance`)** captures **when** employees actually worked—turning raw biometric/card/mobile/manual punches into auditable, payroll-ready daily attendance records:

1. **Company & Location Punch Rules:** `AttendanceSettings` defines company-wide tracking methods, working days, standard work hours, `day_start_time`, and punch windows (`punch_before_shift_minutes`, `punch_after_shift_minutes`), while `LocationAttendanceSettings` overrides punch windows per physical `CompanyLocation`.
2. **Shift & Night-Shift Resolution:** `WorkShift` (with `grace_period_minutes`, `is_night_shift`, `repeat_late_schedule`) pairs with `EmployeeWorkSchedule` so `shift_resolver.py` and `attendance_engine.py` accurately classify `present`, `late`, `half_day`, `absent`, `on_leave`, `exchanged_leave`, and `holiday`.
3. **BioTime Ingestion, Confidence & Live WebSocket:** `BiotimePunch` + `BiotimeFetchWindow` + `AttendanceRecomputeQueue` track punch completeness (`confidence`: `confirmed` vs `provisional`), prevent automated sync from overwriting `is_locked=True` or `is_regularized=True` rows (`AttendanceRecordQuerySet.mutable()`), and push thin `attendance.updated` events over `ws/attendance/`.
4. **Human Exceptions, Overtime & Holidays:** Handles manual overrides/bulk uploads (`manual-attendance`), employee-to-HR regularization workflows (`my-regularization-request` → `employee-regularization`), overtime calculation/approvals (`overtime`), and company/employee holidays (`holiday`) before locking periods for Day 9 Payroll.

### View 1: Upstream Dependencies → Day 5 Attendance → Downstream Consumers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–4)                        │
  │  • Day 1–2: Auth JWT, RBAC Roles & Extended Company/Location Scope      │
  │  • Day 3: Company, CompanyLocation, CompanyDepartment, Designation      │
  │  • Day 4: EmployeeBasicInformation, EmployeeWorkSchedule,               │
  │           EmployeeReportingHierarchy (Line Manager approvals)           │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                   DAY 5: ATTENDANCE CORE (TCL-HRM-API)                  │
  │                                                                         │
  │  [Settings & Shifts]       [Punch & Recompute]      [Exceptions & OT]   │
  │  • AttendanceSettings      • BioTime Sync / WS      • Manual / Bulk     │
  │  • LocationSettings        • attendance_engine      • Regularization    │
  │  • WorkShift (Day/Night)   • Lock / Unlock            (My & Admin)      │
  │  • Holiday Calendar          (is_locked guard)      • Overtime Hub      │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 6: Leave     │      │ Day 9: Payroll   │      │ Reports & Analytics │
  │ • Approved leave │      │ • Present/Absent │      │ • Attendance        │
  │   marks on_leave │      │   & Late deducts │      │   Register/Summary/ │
  │ • Exchanged      │      │ • Overtime pay   │      │   Exception (Arch C)│
  │   leave on       │      │ • Locked period  │      │ • Live Analytics    │
  │   holidays       │      │   enforcement    │      │   & Daily/Monthly   │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: BioTime Punch → Recompute → Regularization → Payroll Lock Pipeline

```text
  [ BioTime Device / API ] ──► [ BiotimePunch + BiotimeFetchWindow ]
                                          │
                                          ▼
                            [ attendance_engine.py ]
                   (skips rows where is_locked=True or is_regularized=True)
                                          │
         ┌────────────────────────────────┼────────────────────────────────┐
         ▼                                ▼                                ▼
  [ AttendanceRecord ]          [ ws/attendance/ ]              [ IngestHealthBanner ]
  • status (AttendanceStatus)   • attendance.updated            • confirmed vs provisional
  • confidence / source_count     {company_id, dates}             coverage warnings
         │
         ├──► [ Regularization ] (draft → pending → approved/rejected)
         │          └─► On approve: sets is_regularized=True + AttendanceRecordRevision
         │
         └──► [ Lock Attendance ] (is_locked=True) ──► Frozen for Day 9 Payroll Run
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Attendance Settings & Location Punch Windows (`attendance-settings`)

**Business Problem Solved:** Configures company-wide attendance rules (tracking methods, working days, standard hours, day rollover time, overtime enablement, default punch windows) and per-location punch window overrides.

- **Backend (`TCL-HRM-API/attendance/`):**
  - Models: `AttendanceSettings` (`OneToOneField` to `Company`; `tracking_methods`, `working_days`, `standard_work_hours`, `overtime_enabled`, `punch_before_shift_minutes`, `punch_after_shift_minutes`, `day_start_time`) and `LocationAttendanceSettings` (per-`CompanyLocation` punch window override).
  - ViewSets (`attendance/urls.py`): `attendance-settings/` (`AttendanceSettingsViewSet`) and `attendance-location-settings/` (`LocationAttendanceSettingsViewSet`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/attendance-settings/`):**
  - Custom Dashboard (`AttendanceSettingsDashboard.jsx`, `AttendanceSettingsToolbar.jsx`, `SettingsCard.jsx`, `EmptyAttendanceSettings.jsx`, `LocationPunchWindows.jsx`, `PunchWindowFields.jsx`) + `CreateAttendanceSettingsModal`, `EditAttendanceSettingsModal`, `LocationPunchWindowModal` + `attendanceSettingsSchema.js` + `attendanceSettingsApi.js`.
  - Guidance: `src/guidance/content/attendance/attendance-settings.guide.js`
  - Unit tests: `attendance-settings/__tests__/attendanceSettings.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **1-per-Company Singleton** | Creating a second `AttendanceSettings` for the same company is rejected (`400`); UI shows `EmptyAttendanceSettings` when unconfigured and `SettingsCard` when configured. |
| 2 | **Location Punch Window Override** | When `LocationAttendanceSettings` exists for a location, all 3 window fields apply together; `null` minutes means "any time" for that location. |
| 3 | **Validation Boundaries** | `standard_work_hours` enforces `1..24`; `punch_before_shift_minutes` and `punch_after_shift_minutes` enforce `0..1440`. |

---

### Part 2 — Workshifts & Assigned Employees (`workshifts`, `workshifts/[id]`)

**Business Problem Solved:** Defines shift start/end times, grace periods, night-shift rollover flags, and repeat-late schedules, and shows which employees are assigned to each shift.

- **Backend (`TCL-HRM-API/attendance/`):**
  - Model: `WorkShift` (`grace_period_minutes` `0..120`, `is_night_shift`, `repeat_late_schedule`).
  - ViewSet: `WorkShiftViewSet` (`workshifts/`: `utils/`, `get-workshifts/`, `fetch-all/`, `<pk>/details/`, `<pk>/fetch-workshift-employees/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `fetch-employees-workschedule/`, `bulk-employee-workshift/`, `<pk>/history/`, `model-history/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/workshifts/`):**
  - Arch A (`CrudListPage` + `[id]/page.jsx` with `useAssignedEmployeesTableConfig` sub-table + `CreateWorkShiftModal` / `EditWorkShiftModal` + `workShiftApi.js`).
  - Guidance: `workshifts.guide.js`, `workshifts.detail.guide.js`
  - Unit tests: `workshifts/__tests__/workshifts.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Night Shift Crossing Midnight** | `is_night_shift=True` routes `shift_resolver.py` and `attendance_engine.py` across `day_start_time` without splitting a single shift into two absent/incomplete days. |
| 2 | **Grace Period Bounds** | `grace_period_minutes` outside `0..120` is rejected (`400`) via Zod + DRF validation. |
| 3 | **Bulk Shift Assignment** | `bulk-employee-workshift/` updates `EmployeeWorkSchedule` for selected employees and reflects in `[id]` `fetch-workshift-employees/`. |

---

### Part 3 — Attendance Records, BioTime Sync, Analytics & Lock (`record-attendance`)

**Business Problem Solved:** Central daily attendance command center—displays raw and computed attendance, BioTime sync status & ingest health, analytics charts, manual status updates, period locking for payroll, and PDF/Excel/CSV reports.

- **Backend (`TCL-HRM-API/attendance/`):**
  - Models: `AttendanceRecord` (`AttendanceStatus`: `present`, `absent`, `late`, `half_day`, `on_leave`, `exchanged_leave`, `holiday`; `confidence`: `confirmed` | `provisional`; `is_locked`, `is_regularized`, `source_punch_count`), `BiotimePunch`, `BiotimeFetchWindow`, `BiotimeSyncState`, `AttendanceRecomputeQueue`, `AttendanceRecomputeRun`, `AttendanceRecordRevision`.
  - ViewSet: `AttendanceRecordViewSet` (`attendance-records/`: `utils/`, `list-attendance-records/`, `<pk>/detail/`, `analytics/`, `list-by-date/`, `lock-attendance/`, `unlock-attendance/`, `sync-biotime/`, `<pk>/update-status/`, plus daily/weekly/monthly/custom-range JSON, PDF, and Excel report endpoints).
  - WebSocket: `ws/attendance/` (`AttendanceConsumer` broadcasts `attendance.updated` per `attendance_company_<id>`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/record-attendance/`):**
  - Arch A (`CrudListPage` + `DetailedAttendanceTable`, `IngestHealthBanner`, `AttendanceAnalyticsSection`, `SyncModal`, `LockModal`, `NotesModal`, `CompanyExportModal`, `CompanyReportSelectionModal`, `CustomRangeExportModal`, `EmployeeReportModal`, `ReportSelectionModal`).
  - Guidance: `record-attendance.guide.js`
  - Unit tests: `record-attendance/__tests__/recordAttendance.test.js`, `companyExportModal.test.jsx`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Mutable QuerySet Guard** | `AttendanceRecordQuerySet.mutable()` ensures BioTime sync / recompute never overwrites rows where `is_locked=True` or `is_regularized=True`. |
| 2 | **Provisional vs Confirmed Confidence** | `IngestHealthBanner` surfaces `provisional` records when `BiotimeFetchWindow` coverage is incomplete for a date. |
| 3 | **Lock / Unlock Guard** | `lock-attendance/` freezes records for payroll (`is_locked=True`); locked records block status edits and manual/sync overwrites until unlocked. |
| 4 | **Live WebSocket Refresh** | Receiving `attendance.updated` on `ws/attendance/` triggers a scoped REST refetch if the active view includes any changed date. |

---

### Part 4 — Manual Attendance & Bulk Upload (`manual-attendance`)

**Business Problem Solved:** Lets HR/Attendance Admins enter or inline-edit attendance for employees without biometric devices, or bulk-import attendance sheets via Excel/CSV.

- **Backend (`TCL-HRM-API/attendance/`):**
  - ViewSets: `ManualAttendanceViewSet` (`manual-attendance/`) and `ManualAttendanceBulkUploadViewSet` (`manual-attendance/bulk/`, registered before `manual-attendance` so `bulk/...` is not parsed as a `<pk>`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/manual-attendance/`):**
  - Arch A/B (`CrudListPage` + `useManualAttendanceInlineEdit` + `CreateManualAttendanceModal` + `BulkAttendanceResultModal` + `manualAttendanceApi.js`).
  - Guidance: `manual-attendance.guide.js`
  - Unit tests: `manual-attendance/__tests__/manualAttendance.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Locked Record Protection** | Attempting inline edit or bulk upload on an `is_locked=True` attendance date returns a clear validation error without mutating the locked row. |
| 2 | **Canonical Status Normalization** | Statuses resolve through `AttendanceStatus` (`half_day`, `on_leave`, `exchanged_leave`, etc.) rather than legacy space-separated strings. |
| 3 | **Bulk Upload Result Summary** | `BulkAttendanceResultModal` displays created/updated/failed row counts and row-level errors returned by `manual-attendance/bulk/`. |

---

### Part 5 — Attendance Regularization: Admin & Self-Service (`employee-regularization`, `my-regularization-request`)

**Business Problem Solved:** Enables employees to submit correction requests for missed punches or wrong statuses (`my-regularization-request`) and lets Line Managers / HR review, approve, or reject them (`employee-regularization`).

- **Backend (`TCL-HRM-API/attendance/`):**
  - Model: `AttendanceRegularizationRequest` (`STATUS_CHOICES`: `draft`, `pending`, `approved`, `rejected`, etc.; at most one live request per `AttendanceRecord`).
  - ViewSets: `EmployeeRegularizationViewSet` (`employee-regularization/`) and `MyRegularizationRequestViewSet` (`my-regularization-request/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/`):**
  - `employee-regularization/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `EditEmployeeRegularizationModal` + `employeeRegularizationApi.js`).
  - `my-regularization-request/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `CreateMyRegularizationRequestModal` + `EditMyRegularizationRequestModal` + `myRegularizationRequestApi.js`).
  - Guidance: `attendance-regularization.{guide,detail.guide}.js`, `attendance-regularization-request.{guide,detail.guide}.js`
  - Unit tests: `employee-regularization/__tests__/employeeRegularization.test.js`, `my-regularization-request/__tests__/myRegularizationRequest.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Single Live Request per Record** | Creating a second `draft`/`pending` request for the same `AttendanceRecord` is rejected (`400`). |
| 2 | **Approve → Record Sync & Revision** | Approving updates `AttendanceRecord` with the requested status/times, sets `is_regularized=True`, and writes an `AttendanceRecordRevision` audit entry. |
| 3 | **Self-Service Scope & `can_*` Flags** | `/attendance/my-regularization-request` scopes to the logged-in employee; action buttons follow backend `can_*` flags; locked records cannot be regularized. |

---

### Part 6 — Overtime Hub (`overtime`, `overtime-type`, `overtime-record`, `overtime-record/[id]`)

**Business Problem Solved:** Manages overtime rate/multiplier rules (`OvertimeType`) and tracks/approves employee overtime hours (`OvertimeRecord`) for payroll integration.

- **Backend (`TCL-HRM-API/attendance/urls.py` + `service_payroll.models`):**
  - Models: `OvertimeType`, `OvertimeRecord` (in `service_payroll.models`).
  - ViewSets: `OvertimeTypeViewSet` (`overtime-type/`) and `OvertimeRecordViewSet` (`overtime-record/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/`):**
  - `overtime/page.jsx`: `CrudTabs` Hub (`?tab=overtime-type` | `overtime-record`, preserving `company_id`/`company`) with independent per-tab RBAC.
  - `overtime-type/`: `OvertimeTypeTab.jsx` (`CrudListPage` + `CreateEditOvertimeTypeModal` + `ViewOvertimeTypeModal`).
  - `overtime-record/`: `OvertimeRecordTab.jsx` (`CrudListPage` + `[id]/page.jsx` + `CreateEditOvertimeRecordModal` + `OvertimeApprovalModal`).
  - Guidance: `overtime.guide.js`, `overtime.detail.guide.js`
  - Unit tests: `overtime/__tests__/overtime.test.js`, `overtime-type/__tests__/overtimeType.test.js`, `overtime-record/__tests__/overtimeRecord.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Overtime Enabled Gate** | Respects `AttendanceSettings.overtime_enabled` per company; overtime records link to a valid `OvertimeType` and employee. |
| 2 | **Approval Workflow** | `OvertimeApprovalModal` and `[id]` detail view transition overtime records through approval/rejection using backend `can_*` flags. |
| 3 | **Tab URL Sync & RBAC** | Switching tabs updates `?tab=` and preserves `company_id`/`company`; `CrudTabs` hides tabs the user lacks permission to view. |

---

### Part 7 — Holiday Hub (`holiday`, `company-holiday`, `employee-specific-holiday`)

**Business Problem Solved:** Maintains company-wide public/gazetted holidays and employee-specific holidays/rostered off-days used by `holiday_calendar.py` during attendance calculation and leave exchange.

- **Backend (`TCL-HRM-API/attendance/urls.py` + `business_company.models`):**
  - Model: `Holiday` (in `business_company.models`), `holiday_calendar.py`.
  - ViewSets: `CompanyHolidayViewSet` (`company-holiday/`) and `EmployeeSpecificHolidayViewset` (`employee-specific-holiday/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/`):**
  - `holiday/page.jsx`: `CrudTabs` Hub (`?tab=company-holiday` | `employee-specific-holiday`, preserving `company_id`/`company`).
  - `company-holiday/`: `CompanyHolidayTab.jsx` (`CrudListPage` + Create/Edit/View modals).
  - `employee-specific-holiday/`: `EmployeeSpecificHolidayTab.jsx` (`CrudListPage` + Create/Edit/View/`BulkUpdateEmployeeSpecificHolidayModal`).
  - Guidance: `holiday.guide.js`
  - Unit tests: `holiday/__tests__/holiday.test.js`, `company-holiday/__tests__/companyHoliday.test.js`, `employee-specific-holiday/__tests__/employeeSpecificHoliday.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Holiday Calendar Precedence** | Dates matching `Holiday` or `EmployeeSpecificHoliday` mark `AttendanceStatus.HOLIDAY` (or `EXCHANGED_LEAVE` when combined with leave exchange). |
| 2 | **Bulk Employee-Specific Holiday** | `BulkUpdateEmployeeSpecificHolidayModal` assigns/updates holidays across multiple selected employees in one request. |

---

### Part 8 — Attendance Reports Hub (`attendance-reports`)

**Business Problem Solved:** Provides filterable, exportable (JSON Preview, PDF, Excel) attendance reports aligned with `hr_reports` catalogue standards.

- **Backend (`TCL-HRM-API/attendance/reports/`):**
  - Catalogue: `reports/attendance-reports/catalogue/list/`, `catalogue/utils/`.
  - 3 Report ViewSets (`REPORT_VIEWSETS` in `attendance/reports/urls.py`):
    1. `attendance-register` (`AttendanceRegisterReportViewSet`)
    2. `attendance-summary` (`AttendanceSummaryReportViewSet`)
    3. `attendance-exception` (`AttendanceExceptionReportViewSet`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/attendance/attendance-reports/`):**
  - Arch C (`ReportHubPage` + `ATTENDANCE_REPORTS_CONFIG` + `attendanceReportApi.js`).
  - Guidance: `attendance-reports.guide.js`
  - Unit tests: `attendance-reports/__tests__/attendanceReports.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Registry ↔ Route Parity** | Every slug in `catalogue/list/` (`attendance-register`, `attendance-summary`, `attendance-exception`) resolves `<slug>/preview/`, `<slug>/pdf/`, `<slug>/excel/` without 404s. |
| 2 | **Date Range & Company Scoping** | Filters enforce company/location permissions; Excel/PDF exports preserve active date/department/employee filters. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Settings, Workshifts, Records & Manual Attendance

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Attendance Settings** | Open `/attendance/attendance-settings` → inspect `SettingsCard` → open Edit Settings modal tabs and Location Punch Windows modal. | `GET /api/attendance/attendance-settings/` & `attendance-location-settings/` return `200`; modal tabs switch cleanly; dark mode contrast passes. |
| **A2. Workshifts & Assigned Employees** | Open `/attendance/workshifts` → open Create modal → click a workshift to open `/attendance/workshifts/<id>`. | `GET /api/attendance/workshifts/` returns `200`; `[id]` displays shift details and assigned employees sub-table (`fetch-workshift-employees/`). |
| **A3. Record Attendance** | Open `/attendance/record-attendance` → filter by Company/Date → toggle Analytics, open Sync/Report modals, inspect `IngestHealthBanner`. | `list-attendance-records/`, `utils/`, and `analytics/` return `200`; `ws/attendance/` connects cleanly; zero console errors. |
| **A4. Manual Attendance** | Open `/attendance/manual-attendance` → search, test inline edit, open Bulk Upload modal. | `GET /api/attendance/manual-attendance/` returns `200`; locked dates reject edits; bulk modal renders upload result summary. |

---

### Suite B — Regularization, Overtime, Holidays & Reports

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Regularization (Admin & Self-Service)** | Open `/attendance/employee-regularization` and `/attendance/my-regularization-request` → open `[id]` detail view and record history. | Lists and `[id]` detail pages return `200`; `can_*` flags control Approve/Reject/Edit buttons; Create modal validates required fields. |
| **B2. Overtime Hub** | Open `/attendance/overtime` → switch `?tab=overtime-type` ↔ `?tab=overtime-record` → open modals and `/attendance/overtime-record/<id>`. | Both tabs load with `200`; URL `?tab=` syncs and preserves company params; `[id]` detail renders approval state. |
| **B3. Holiday Hub** | Open `/attendance/holiday` → switch `?tab=company-holiday` ↔ `?tab=employee-specific-holiday` → open Create/Bulk modals. | Both tabs load with `200`; modals validate dates and employee selection. |
| **B4. Attendance Reports Hub** | Open `/attendance/attendance-reports` → select `attendance-register`, `attendance-summary`, `attendance-exception` → click **Preview**, **PDF**, **Excel**. | Catalogue loads all 3 reports; Preview renders JSON sections; PDF/Excel return `200`. |

---

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 5 Frontend Unit Tests (all 13 attendance sub-modules + Day 5 TDD Fixes + Architecture & Menu Guards)
npx vitest run "src/app/(admin)/attendance/" src/__tests__/day05AttendanceFixes.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/attendance" --file "src/__tests__/day05AttendanceFixes.test.jsx"

# 3. CodeRabbit CLI Review (after any Day 5 fixes)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs (set E2E_USERNAME & E2E_PASSWORD when refreshing .auth/user.json)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/attendance-core.spec.js tests/attendance-config-reports.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 5 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Unit Tests (`attendance/` + `day05AttendanceFixes` + architecture/menu guards):** ✅ **442/442 passed** (17 test files)
- **TypeScript (`tsc --noEmit`) & ESLint (`src/app/(admin)/attendance` + `src/__tests__/day05AttendanceFixes.test.jsx`):** ✅ **0 errors, 0 warnings**
- **CodeRabbit CLI Review & TDD Fixes:**
  - **Baseline Review (`--committed --base-commit d715c768e --dir "src/app/(admin)/attendance"`, 49 files reviewed):** `status: review_completed`, **0 confirmed findings**, **24 unverified findings triaged** (**3 confirmed real issues fixed**, **21 verified & refuted** against frontend `@/core` primitives and `TCL-HRM-API` backend export views).
  - **Day 5 Fixes (verified via Red → Green TDD in `src/__tests__/day05AttendanceFixes.test.jsx` — 4/4 passed):**
    - `overtime-type/hooks/useOvertimeTypeTableConfig.jsx`: Replaced `getValue` label mutation with `makeBadgeColumn` `labelMap` so `variant(value)` receives raw `calculation_type` keys (`HOURLY` → `primary`, `DAILY` → `info`, `MULTIPLIER` → `warning`, unknown → `secondary`) instead of pre-formatted labels (which previously forced every badge to gray `secondary`), and empty values render a muted `—` cell instead of a badge.
    - `workshifts/config/form.config.js`: Replaced `zRequiredNumber(...).default(n)` on non-required numeric shift fields (`break_duration_minutes`, `grace_period_minutes`, `repeat_late_schedule`) with `optionalShiftNumber` so cleared empty-string inputs (`""` / `null`) coerce to `0`, omitted values keep schema defaults (`60`, `15`, `0`), and non-numeric strings / out-of-range numbers still fail validation.
    - `record-attendance/modals/CompanyExportModal.jsx`: Removed unused `monthlyExportSubtype` prop (zero callers across `src/`) so mode resolution (`reportMode || exportReportType || 'daily'`) cannot be overridden by a stale subtype prop.
  - **Follow-up Verification Review (`--uncommitted --include-untracked`, 5 files reviewed):** `status: review_completed`, **0 confirmed findings** (1 unverified caller check on `CompanyExportModal.jsx` refuted — `record-attendance/page.jsx` passes `reportMode` directly and zero callers pass `monthlyExportSubtype`).
- **Playwright E2E (`Desktop-1920x1080` with fresh auth setup — 12/12 passed):**
  - **Spec Modernization (`tests/attendance-core.spec.js`, `tests/attendance-config-reports.spec.js`):** Scoped table search selector to `input.table-search-input` (avoiding collision with the Topbar Quick Page Finder `combobox`) and switched `beforeAll` auth bootstrap from `/dashboards/analytics` to `/settings` so Day 20 `/api/dashboard/*` 500s do not pollute Attendance hygiene gates.
  - **Local Backend DB Reconciliation (`TCL-HRM-API` Postgres):** Aligned `service_leave_management_companyleavepolicy` column drift (`max_carry_forward_percentage` → `max_carry_forward_days integer NOT NULL DEFAULT 0`), unblocking `GET /api/service_attendance/manual-attendance/list-employees/`.
  - `tests/attendance-config-reports.spec.js`: ✅ **5/5 passed** (`holiday` tabs/modals/guide, `overtime` tabs/modals/detail/guide, `attendance-settings` tabs/dark-mode/guide, `attendance-reports` catalogue/preview/guide, and Strict Hygiene Gate: 0 page errors, 0 Attendance API errors, 0 React warnings).
  - `tests/attendance-core.spec.js`: ✅ **6/6 passed** (`record-attendance` fetch/utils/analytics/search/modals/reports/guide, `manual-attendance` fetch/utils/search/bulk update modal/guide, `employee-regularization` list/guide/detail/history, `my-regularization-request` list/guide/create modal/detail, `workshifts` list/guide/create modal/detail/assigned employees sub-table, and Strict Hygiene Gate: 0 page errors, 0 Attendance API errors, 0 React warnings).
- **Ship Status:** ✅ **Day 5 Complete & Ready to Ship** (Next: Day 6 — `Leave Management & Mess/Fooding`)
