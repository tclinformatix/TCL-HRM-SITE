# Day 4 — Employees Lifecycle, Dossier, Hierarchy, Compensation & Transfers

> **Date:** 2026-12-14 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — `src/app/(admin)/employees/`):**
> - **Core Directory & Onboarding:** `employee-list`, `[employeeId]` (9-tab Profile Dossier), `add-employee` (11-step Onboarding Wizard)
> - **Compensation Assignments:** `employee-salary-structures`, `employee-benefits` (with legacy `/employee-allowances` redirect), `employee-deductions`
> - **Org & Mobility:** `employee-hierarchy` (Org Graph, Reporting Lines, Analytics, Integrity), `employee-working-location-transfer-management`, `working-location-transfer-requests`
> - **Analytics & Reporting:** `employee-reports` (Arch C Report Hub)
> - *(Legacy redirects also present: `employee-loan-request` → `/loan/my-loans`, `employee-salary-advance-request` → Day 8)*
>
> **Core Frontend Shared Hooks & Components:** `useCurrentEmployee`, `useCrudList`, `DetailsStateGuard`, `useFeaturePermissions`, `useRecordActions`, `CrudListPage`, `ReportHubPage`, `employees/_shared/` (`EmployeeComponentFormModal`, `BulkCreateEmployeeComponentModal`, `LocationTransferFormModal`)  
> **HRM Backend (`TCL-HRM-API` :8000):** `employee/` (`models.py`, `urls.py`, `views/`, `employee_work_schedule_views.py`, `employee_document_file_upload_viewset.py`), `service_payroll/` (`employee-salary-structures`, `employee-allowances`, `employee-deductions`), `hr_reports/` + `employee/reports/`, `bulk_operations/`  
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):** `sync_consumer` (synced employee snapshots & user-company context)

---

## 1. Big Picture: What Day 4 Solves & How It Powers the Entire Enterprise

If Day 3 (`Business & Company`) builds the **empty organizational skeleton** (Companies, Locations, Departments, Designations, Employee ID rules), **Day 4 (`Employees`) populates the living workforce** and establishes the **Single Source of Truth** for every person's identity, reporting chain, work schedule, compensation baseline, and physical work location:

1. **Hire-to-Retire Master Dossier:** Captures the complete employee record—from initial 11-step onboarding (`add-employee`) to the 9-tab `[employeeId]` profile dossier (Basic, Nationality, Contact, Education/Experience, Bank, Salary Structure, Work Schedule, Medical/Police Compliance, Reporting & Status History).
2. **Automated Employee ID & User Account Provisioning:** Consumes Day 3's `EmployeeIDCreationSettings` (`analyze_existing_ids`, prefix/padding/separator rules) to mint collision-free `employee_id` codes and optionally create linked HRM login accounts (`create-employee-user-account`).
3. **Compensation Baseline (`service_payroll` bridge):** Assigns each employee's active `EmployeeSalaryStructure`, recurring `EmployeeAllowance` (`employee-benefits`), and recurring `EmployeeDeduction` (`employee-deductions`)—including Excel/CSV/JSON bulk upload—which directly feed Day 9's Payroll Run.
4. **Reporting Chain & Location Mobility:** Maintains `EmployeeReportingHierarchy` (powering the interactive Org Chart, cycle/orphan integrity checks, and Line Manager approval routing across Attendance, Leave, Loans, and Offboarding) and `EmployeeWorkingLocationTransferRequest` (with HR approval/rejection workflow).

### View 1: Upstream Dependencies → Day 4 Employees → Downstream Consumers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–3)                        │
  │  • Day 1–2: Auth JWT, RBAC Roles & Extended Company/Location Scope      │
  │  • Day 3: Company, CompanyLocation, CompanyDepartment, Designation,     │
  │           EmployeeIDCreationSettings (ID templates & prefix rules)      │
  │  • Day 5/7 Masters: Workshift, SalaryGrade, SalaryStructure,            │
  │           AllowanceType, DeductionType                                  │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                   DAY 4: EMPLOYEES CORE (TCL-HRM-API)                   │
  │                                                                         │
  │   [add-employee (11 Steps)] ──► [EmployeeBasicInformation]              │
  │                                        │                                │
  │         ┌──────────────────────────────┼──────────────────────┐         │
  │         ▼                              ▼                      ▼         │
  │  [9-Tab Dossier]              [Compensation]         [Org & Mobility]   │
  │  • Personal / Contact         • Salary Structure     • Reporting        │
  │  • Nationality / Bank         • Benefits (Allow.)      Hierarchy Graph  │
  │  • Edu / Exp / Medical        • Deductions           • Location         │
  │  • Police / Work Schedule     • Bulk Upload            Transfer Req/Mgmt│
  │  • StatusChangeAudit            (Excel/CSV/JSON)                        │
  └─────────┬──────────────────────────────┬──────────────────────┬─────────┘
            │                              │                      │
            ▼                              ▼                      ▼
  ┌──────────────────┐          ┌──────────────────┐   ┌────────────────────┐
  │ HRM Days 5–9     │          │ HR Reports &     │   │ ERP (Days 10–20)   │
  │ • Attendance &   │          │ Dashboards       │   │ • sync_provider -> │
  │   Workshifts     │          │ • Employee Master│   │   sync_consumer    │
  │ • Leave & Mess   │          │ • Headcount Move │   │ • Project/Asset    │
  │ • Loans/Advances │          │ • Profile Compl. │   │   Assignments      │
  │ • Appraisal/Exit │          │ • Org Structure  │   │ • ERP Signatories  │
  │ • Monthly Payroll│          │ • HR Analytics   │   │   (Line Managers)  │
  └──────────────────┘          └──────────────────┘   └────────────────────┘
```

### View 2: Employee Onboarding & Dossier Lifecycle

```text
  [ /employee-onboarding/add-employee (11-Step Zod Wizard) ]
      Step 1: Basic Info (Company, Dept, Location, Designation, Auto/Manual ID)
      Steps 2–9: Personal, Contact, Nationality, Education, Experience,
                 Medical, Police Case, Bank Info
      Step 10: Work Schedule (Workshift + Effective Date)
      Step 11: Salary Structure (Grade + Structure + Gross/Basic)
                        │
                        ▼
        [ EmployeeBasicInformation Created ]
                        │
        ┌───────────────┴───────────────┐
        ▼                               ▼
  [ /employees/[employeeId] ]    [ Bulk Operations ]
  • 9-tab live edit & retry      • Personal / Contact / Bank
  • Photo upload & Doc files       CSV/Excel templates & upload
  • Payroll & Attendance Export  • Allowances & Deductions
  • StatusChangeAudit trail        bulk-create & bulk/upload/*
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Employee Directory (`employee-list`) & 9-Tab Dossier (`[employeeId]`)

**Business Problem Solved:** Central searchable workforce directory and single-page employee dossier with lazy section loading, inline editing per domain tab, document uploads, photo management, and attendance/payroll exports.

- **Backend (`TCL-HRM-API/employee/`):**
  - Core models in `employee/models.py`:
    - `EmployeeBasicInformation` (company, department, location, designation, `employee_id`, employment status, joining date, user account link)
    - Profile sub-models: `EmployeePersonalInformation`, `EmployeeNationalityInformation`, `EmployeeContactInformation`, `EmployeeEmergencyContactInformation`, `EmployeeEducationalInformation`, `EmployeeWorkExperience`, `EmployeeAdditionalDocuments`, `EmployeeMedicalHistory`, `EmployeePoliceCaseInformation`, `EmployeeBankInformation`, `EmployeeWorkSchedule`, `EmployeeSkill`, `EmployeeStatusChangeAudit`.
  - Endpoints (`employee/urls.py`):
    - Legacy + DRF Router (`employee/`, `employee/personal-information/`, `employee/contact-information/`, `employee/educational-information/`, `employee/work-experience-information/`, `employee/nationality-information/`, `employee/medical-history-information/`, `employee/police-case-information/`, `employee/bank-information/`, `employee/work-schedule/`, `employee/emergency-contact-information/`)
    - `employees/create-employee-user-account/` (provisions login user for employee)
    - `employee-document-uploads/upload-documents/` (`EmployeeDocumentFileViewset`)
    - `employee-export-data/` (`export-formats/`, `export-preview/`, `export-csv/`, `export-excel/`, `export-pdf/`)
    - `employee-information-download/download-employee-all-information/`
    - `employee/bulk/` (`EmployeeBulkUploadViewSet`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/employees/`):**
  - `employee-list/`: Arch A (`CrudListPage` + `config/module.config.js` + `utils/employeeApi.js`), tested in `employee-list/__tests__/employeeDirectory.test.js`.
  - `[employeeId]/`: `page.jsx` + `DetailsStateGuard` + `useEmployeeProfileData` + `useEmployeeAttendanceReports` + `EmployeeProfileCard` + `EmployeeStatusHistoryCard` + `EmployeeInformationTabs.jsx` (9 tabs synced via `?tab=`):
    1. `personal_info` (`BasicInfoTab`)
    2. `nationality` (`NationalityTab`)
    3. `contact` (`ContactInfoTab`)
    4. `education_career` (`EducationTab` + `ExperienceTab`)
    5. `bank` (`BankInfoTab`)
    6. `salary` (`SalaryStructureCard`)
    7. `schedule` (`EmployeeWorkSchedule`)
    8. `compliance_health` (`MedicalHistoryTab` + `PoliceCaseTab`)
    9. `reporting` (`ReportingTab`)
  - Modals: `EmployeePhotoModal`, `PayrollExportModal`, `DeleteConfirmationModal`, plus attendance report modals.
  - Guidance: `src/guidance/content/employees/employee.guide.js` & `employee.detail.guide.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **RBAC Extended Scope on List** | Non-superuser with company/location restrictions only sees employees within their permitted scope; unauthorized `[employeeId]` returns `403`/`404` handled by `DetailsStateGuard`. |
| 2 | **Tab-Level Lazy Fetch & Retry** | Switching `?tab=` triggers section fetch only when needed; if a section fails, `sectionError` renders an inline retry button (`retrySection`) without crashing the whole dossier. |
| 3 | **Bulk Upload (Personal / Contact / Bank)** | Downloading template + uploading valid Excel/CSV creates/updates rows; invalid rows return structured row-level errors. |
| 4 | **Create Employee User Account** | Calling `create-employee-user-account/` links a `User` account to `EmployeeBasicInformation`; duplicate user/email returns `400`. |
| 5 | **Status Change Audit Trail** | Changing employment status records an `EmployeeStatusChangeAudit` entry displayed in `EmployeeStatusHistoryCard`. |

---

### Part 2 — Add Employee Onboarding Wizard (`add-employee`)

**Business Problem Solved:** Guides HR through an 11-step validated onboarding workflow so new hires enter the system with complete identity, compliance, schedule, and salary structure data—without losing progress or submitting half-baked records.

- **Backend:** Calls `employee/create/` (and related section endpoints + `EmployeeIDCreationSettings` sequence generator when auto-ID is enabled).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/employee-onboarding/add-employee/`):**
  - `page.jsx` + `components/AddEmployee.jsx` + `OnboardingSidebar.jsx` + `OnboardingProgressCard.jsx` + `OnboardingFooter.jsx`
  - 11 step components in `components/steps/`: `BasicInfoStep`, `PersonalInfoStep`, `ContactInfoStep`, `NationalityStep`, `EducationInfoStep`, `ExperienceStep`, `MedicalHistoryStep`, `PoliceCaseStep`, `BankInfoStep`, `WorkScheduleStep`, `SalaryStructureStep`
  - Schemas & hooks: `schemas/`, `hooks/`, `utils/`
  - Guidance: `src/guidance/content/employees/add-employee.guide.js`
  - Unit tests: `add-employee/__tests__/addEmployee.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Step Guard Validation** | Attempting to advance past Step 1 (`BasicInfoStep`) with missing required fields (Company, Name, Dept, Designation, Joining Date) is blocked by Zod step validation with inline errors. |
| 2 | **Cascading Company → Dept / Location / Designation / Workshift / Salary Structure** | Changing `company` in Step 1 resets dependent dropdowns across Step 1, Step 10 (`WorkScheduleStep`), and Step 11 (`SalaryStructureStep`). |
| 3 | **Auto-Generated Employee ID** | When `EmployeeIDCreationSettings` is active for the selected company, `employee_id` is generated cleanly without colliding with existing IDs. |
| 4 | **Server Error Mapping** | Backend `400` errors (e.g., duplicate `employee_id` or email) map back to the exact RHF field via `applyServerErrors`. |

---

### Part 3 — Employee Compensation Assignments (`employee-salary-structures`, `employee-benefits`, `employee-deductions`)

**Business Problem Solved:** Connects each employee to their pay structure, recurring allowances/benefits, and recurring deductions—supporting both single-employee assignment and high-volume bulk assignment/upload.

- **Backend (`TCL-HRM-API/service_payroll/urls.py`):**
  - `/api/service_payroll/employee-salary-structures/` (`utils/`, `fetch-all/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
  - `/api/service_payroll/employee-allowances/` (`utils/`, `fetch-all/`, `<pk>/details/`, `fetch-by-employee/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `bulk-create/`, `bulk/options/`, `bulk/template/{excel,csv,json}/`, `bulk/upload/{excel,csv,json}/`)
  - `/api/service_payroll/employee-deductions/` (same CRUD + `bulk-create/` + `bulk/template/*` + `bulk/upload/*` pattern)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/employees/`):**
  - `employee-salary-structures/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `detail.config.js`), tested in `employee-salary-structures/__tests__/employeeSalaryStructures.test.js`.
  - `employee-benefits/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `BulkCreateEmployeeBenefitModal`), consumes `/api/service_payroll/employee-allowances/*`. `/employees/employee-allowances` redirects cleanly to `/employees/employee-benefits`. Tested in `employee-benefits/__tests__/employeeBenefits.test.js`.
  - `employee-deductions/`: Arch A (`CrudListPage` + `[id]/page.jsx`), shares `employees/_shared/EmployeeComponentFormModal.jsx`, `BulkCreateEmployeeComponentModal.jsx`, `employeeComponentSchema.js`. Tested in `employee-deductions/__tests__/employeeDeductions.test.js`.
  - Guidance: `employee-salary-structures.{guide,detail.guide}.js`, `employee-allowances.{guide,detail.guide}.js`, `employee-deductions.{guide,detail.guide}.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Legacy `/employees/employee-allowances` Route** | Immediately redirects to `/employees/employee-benefits` with zero 404s. |
| 2 | **Legacy `bulk_upload` Permission Token** | `employee-benefits` and `employee-deductions` preserve `can.bulk_upload` alongside per-format `bulkUploadExcel` / `bulkUploadCsv` / `bulkUploadJson`. |
| 3 | **Bulk Create & Bulk Upload (Excel/CSV/JSON)** | `BulkCreateEmployeeComponentModal` assigns one allowance/deduction across multiple selected employees; `bulk/upload/*` validates and imports spreadsheets. |
| 4 | **Effective Date & Active Overlap** | Overlapping or invalid effective date ranges / negative amounts are rejected by Zod & backend validation (`400`). |
| 5 | **Audit History** | `employee-salary-structures` supports per-record `<pk>/history/` and `model-history/` audit views when `audit-view` / `audit-view-model` permissions are granted. |

---

### Part 4 — Employee Hierarchy & Org Chart (`employee-hierarchy`)

**Business Problem Solved:** Defines who reports to whom (`EmployeeReportingHierarchy`), visualizes the live organizational tree, detects structural anomalies (cycles, self-reporting, orphan nodes, multi-manager conflicts), and supports bulk manager reassignment when a manager leaves or transfers.

- **Backend (`TCL-HRM-API/employee/`):**
  - Model: `EmployeeReportingHierarchy` (`models.py`)
  - ViewSet: `EmployeeHierarchyViewSet` (`employee/views/employee_hierarchy_viewset.py`)
  - Endpoints (`employee/urls.py`):
    - `utils/`, `fetch-all/`, `<pk>/fetch/`, `fetch-by-employee/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/deactivate/`
    - `fetch-subordinates/`, `employees-by-level/`, `bulk-assign/`, `reassign-manager/`
    - `graph/` (unified org chart endpoint for company, department, and per-employee views)
    - `analytics/`, `integrity/`
    - `<pk>/history/`, `model-history/`
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/employees/employee-hierarchy/`):**
  - `page.jsx` (Arch H / Workspace with `CardTabs`):
    - **Org Chart Graph** (`HierarchyGraphPanel` + `useHierarchyGraph` + `EmployeeGraphModal`)
    - **Reporting Lines Table** (`SmartTableSection` + `useHierarchyTableConfig` + `HierarchyLineModal`)
    - **Analytics** (`HierarchyAnalyticsCards`)
    - **Integrity Checker** (`HierarchyIntegrityPanel`)
    - **Bulk Actions** (`BulkAssignManagerModal`, `ReassignManagerModal`)
  - Guidance: `src/guidance/content/employees/employee-hierarchy.guide.js`
  - Tests: `employee-hierarchy/__tests__/employeeHierarchy.test.js` + `tests/employee-hierarchy.spec.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Self-Reporting & Circular Chain** | Assigning Employee A → Manager A, or creating a cycle (A → B → A), is rejected (`400`) and surfaced via `extractCleanError` / `applyServerErrors`. |
| 2 | **Graph Scoping** | Filtering `graph/` by company, department, or employee renders the exact matching subtree without stale nodes from other companies. |
| 3 | **Bulk Assign & Reassign Manager** | `ReassignManagerModal` transfers all subordinates from an outgoing manager to a new manager in one atomic backend call (`reassign-manager/`). |
| 4 | **Integrity Panel** | `integrity/` flags orphan employees (no manager), circular references, or inactive managers so HR can remediate before approval workflows fail. |

---

### Part 5 — Working Location Transfer Management & Self-Service Requests (`employee-working-location-transfer-management`, `working-location-transfer-requests`)

**Business Problem Solved:** Manages employee transfers across physical `CompanyLocation` sites—separating **HR/Admin Transfer Management** (approve, reject, cancel, execute transfer) from **Employee Self-Service Transfer Requests** (submit, view status, withdraw).

- **Backend (`TCL-HRM-API/employee/`):**
  - Model: `EmployeeWorkingLocationTransferRequest` (`employee/models.py`)
  - ViewSets: `EmployeeWorkingLocationTransferManagementViewSet_`, `EmployeeWorkingLocationTransferRequestViewSet_` (`employee/urls.py`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/employees/`):**
  - `employee-working-location-transfer-management/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `LocationTransferFormModal` from `employees/_shared/`)
  - `working-location-transfer-requests/` (Arch A: `CrudListPage` + `[id]/page.jsx` + `Create`/`Edit` modals)
  - Shared detail/form helpers in `employees/_shared/locationTransferDetail.js`, `LocationTransferFormModal.jsx`, `locationTransferSchema.js`
  - Guidance: `employee-working-location-transfer-management.{guide,detail.guide}.js`, `employee-working-location-transfer-requests.{guide,detail.guide}.js`
  - Unit tests: `__tests__/` in both folders.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Same-Location Transfer** | Requesting transfer to the employee's current `CompanyLocation` is rejected by validation (`400`). |
| 2 | **Admin Approve → Employee Location Sync** | Approving a transfer request updates `EmployeeWorkingLocationTransferRequest` status and updates the employee's active `location` on `EmployeeBasicInformation` (effective date aware). |
| 3 | **Self-Service Scope** | `/employees/working-location-transfer-requests` scopes records to the logged-in employee (`useCurrentEmployee`); user cannot approve their own request. |
| 4 | **Reject / Cancel State Guard** | Already approved/rejected requests cannot be re-edited or re-approved; backend `can_*` flags control visible action buttons. |

---

### Part 6 — Employee Reports Hub (`employee-reports`)

**Business Problem Solved:** Gives HR and executives instant, filterable workforce reports with on-screen JSON preview, inline PDF, and live-formula Excel exports—sharing the unified `hr_reports` vocabulary so dashboard drill-downs map seamlessly.

- **Backend (`TCL-HRM-API/employee/reports/` + `hr_reports/`):**
  - Catalogue endpoints: `reports/catalogue/list/`, `reports/catalogue/utils/`
  - 4 Report ViewSets (`REPORT_VIEWSETS` in `employee/reports/urls.py`), each exposing `<slug>/preview/`, `<slug>/pdf/`, `<slug>/excel/`:
    1. `employee-master` (`EmployeeMasterReportViewSet`)
    2. `headcount-movement` (`HeadcountMovementReportViewSet`)
    3. `profile-completeness` (`ProfileCompletenessReportViewSet`)
    4. `org-structure` (`OrgStructureReportViewSet`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/employees/employee-reports/`):**
  - Arch C (`ReportHubPage` + `EMPLOYEE_REPORTS_CONFIG` + `employeeReportApi.js`)
  - Guidance: `src/guidance/content/employees/employee-reports.guide.js`
  - Unit tests: `employee-reports/__tests__/employeeReports.test.js`

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Slug & Filter Consistency** | Every card in `catalogue/list/` matches `REPORT_VIEWSETS` keys; `department`, `designation`, `location`, `search` keys match `hr_reports.catalogue.COMMON_FILTERS`. |
| 2 | **Preview, PDF & Excel Exports** | Clicking Preview renders JSON sections in-hub; PDF opens inline in new tab; Excel downloads `.xlsx` with active filters applied. |
| 3 | **Company & Location Scoping** | Non-superuser exports only include permitted companies/locations. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Employee Directory, Onboarding & Dossier

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Employee List & Filters** | Open `/employees/employee-list` → filter by Company, Department, Status, and search by name/ID. | `GET /api/employee/employee/` returns `200` with paginated rows; changing Company resets Department filter; zero console errors. |
| **A2. 9-Tab Employee Dossier** | Click any employee → `/employees/<id>`. Switch through all 9 `?tab=` tabs (`personal_info`, `nationality`, `contact`, `education_career`, `bank`, `salary`, `schedule`, `compliance_health`, `reporting`). | URL `?tab=` updates cleanly; each tab loads without layout overflow; `EmployeeStatusHistoryCard` and `EmployeeProfileCard` render accurate data. |
| **A3. 11-Step Add Employee Wizard** | Open `/employee-onboarding/add-employee` → try advancing Step 1 empty (verify Zod block) → fill valid Company/Dept/Location/Designation and step through to Step 11. | Step guards prevent invalid progression; dependent dropdowns (Workshift, Salary Structure) filter by selected Company. |

---

### Suite B — Compensation, Hierarchy, Transfers & Reports

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Salary Structures, Benefits & Deductions** | Visit `/employees/employee-salary-structures`, `/employees/employee-benefits` (also test `/employees/employee-allowances` redirect), and `/employees/employee-deductions`. Open `[id]` detail and Bulk Create modal. | `/employee-allowances` redirects to `/employee-benefits`. Lists, detail pages, and bulk modals render cleanly with `200` responses. |
| **B2. Employee Hierarchy** | Open `/employees/employee-hierarchy` → switch between Org Chart Graph, Reporting Lines table, Analytics, and Integrity tabs. | `graph/`, `fetch-all/`, `analytics/`, and `integrity/` return `200`; Org Chart renders nodes/edges cleanly with zero console errors. |
| **B3. Location Transfers** | Open `/employees/employee-working-location-transfer-management` and `/employees/working-location-transfer-requests` → open Create modal & `[id]` detail view. | Form validates distinct source/target locations; list and detail views respect `can_*` action flags. |
| **B4. Employee Reports Hub** | Open `/employees/employee-reports` → select `employee-master` and `headcount-movement` → click **Preview**, **PDF**, and **Excel**. | Catalogue loads all 4 reports; Preview renders sections; PDF/Excel return `200` binary/inline responses. |

---

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 4 Frontend Unit Tests (all 9 employee sub-modules + useCurrentEmployee + Architecture Guard)
npx vitest run "src/app/(admin)/employees/" src/__tests__/useCurrentEmployee.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/employees"

# 3. CodeRabbit CLI Review (after any Day 4 fixes)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs
npx playwright test tests/employees-suite.spec.js tests/employee-hierarchy.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 4 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Unit Tests (`employees/` + `day04EmployeeFixes` + `universalSearchableDropdown` + `useCurrentEmployee` + guards):** ✅ **339/339 passed** (14 test files)
- **TypeScript (`tsc --noEmit`) & ESLint (modified files):** ✅ **0 errors, 0 warnings** (module-wide `next lint --dir "src/app/(admin)/employees"` has 0 errors and 1 pre-existing `@next/next/no-img-element` warning in `EmployeePhotoModal.jsx:71` for dynamic media preview)
- **CodeRabbit CLI Review & TDD Fixes:**
  - **Baseline Review (`--committed --base-commit 9663067101835c0c405be3b781c76ab74b1a3eb3 --dir "src/app/(admin)/employees"`, 31 files reviewed):** 1 confirmed `minor` finding + 10 unverified findings triaged (2 confirmed real bugs/regressions, 8 verified & refuted against codebase).
  - **Day 4 Fixes (verified via Red → Green TDD in `src/__tests__/day04EmployeeFixes.test.jsx` — 9/9 passed):**
    - `PersonalInfoStep.jsx`: Compute `maxBirthDate` from `todayDhaka()` on render (no stale midnight memoization, preserving Feb 29 → Feb 28 clamp) and connect all 4 dropdowns (`Gender`, `Religion`, `Marital Status`, `Blood Group`) to their visible `<label>` via `aria-labelledby`.
    - `BasicInfoTab.jsx`: Scope `activeCompanyId` to draft `basicForm.employee_company` only while `isEditingBasic` is true and reset `prevCompanyRef.current = null` on Cancel so switching companies and cancelling never corrupts saved department/designation/location lookups.
    - `ReportingTab.jsx`, `HierarchyGraphPanel.jsx` & `UniversalSearchableDropdown.jsx`: Restored explicit accessible names (`Reporting graph direction`, `Graph direction`, `Levels`) and full WAI-ARIA 1.2 combobox/listbox support (`role="combobox"`, `aria-controls`, `aria-expanded`, `aria-labelledby`/`aria-label`, `role="listbox"`, `role="option"`, `aria-selected`, `aria-multiselectable`, Load More outside listbox with keyboard Tab route, loading guard blocking stale keyboard selection, active-descendant on focused search input in searchable mode, and `scrollIntoView` on active option changes).
- **Playwright E2E (`Desktop-1920x1080` with fresh auth setup):**
  - `tests/employees-suite.spec.js`: ✅ **12/12 passed** (Employee List + 9-tab Profile Dossier, 11-step Add Employee Zod wizard, `/employee-allowances` redirect, Salary Structures, Benefits, Deductions, Working Location Transfer Management & Self-Service Requests, Employee Hierarchy, Employee Reports hub, dark mode, Desktop/Tablet/Mobile responsive, plus Strict Hygiene Gate: 0 uncaught page errors, 0 React DOM warnings, 0 5xx API failures).
  - `tests/employee-hierarchy.spec.js`: ✅ **22/22 passed** (modernized spec to shared browser context for refresh-cookie sync, single-company auto-select, and `@/core` `UniversalSearchableDropdown` / `employee_id=` selectors — covering Org Chart, Focus/Direction/Clear, Vertical/Horizontal layout, Reporting Lines table/search/actions/View Graph modal, Analytics & Integrity paging, Profile routing, Duplicate/Self-manager validation, and Employee Detail Reporting tab).
- **Ship Status:** ✅ **Day 4 Complete & Ready to Ship** (Next: Day 5 — `Attendance`)
