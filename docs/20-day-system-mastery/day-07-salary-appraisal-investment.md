# Day 7 — Salary Architecture, Bonuses, Promotion & Appraisal, and Tax Investment Management

> **Date:** 2026-12-14 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 13 Day 7 modules across `salary/`, `salary-appraisal/`, and `investment/`):**
> - **Salary Architecture & Bonuses (`src/app/(admin)/salary/` — 6 modules):** `salary-grades` (Arch B + Clone & Extra Filters), `salary-allowance-type` (Arch B), `salary-deduction-type` (Arch B), `salary-structures` (Arch A + `[id]` + Analytics/Summary, Compare, Clone, Breakdown, Validate, Manage Components, Assign/Remove Employees), `bonus-types` (Arch B), `bonus-records` (Arch A + `[id]` + `BonusBreakdownCard`, Live `calculate-amount`, Bulk Actions & Enterprise Bulk Upload) *(Note: Salary Advance & Early Payout routes under `salary/` belong to Day 8)*
> - **Promotion & Appraisal (`src/app/(admin)/salary-appraisal/` — 5 modules):** `company-salary-appraisal-settings` (Arch A + `[id]` + Exempt Employees sub-table), `employee-salary-increment-request` (Self-Service Arch A + `[id]`), `employee-salary-increment-management` (HR Arch A + `[id]`), `hr-salary-appraisal` (HR Promotion/Demotion/Salary Change Arch A + `[id]` + `AppraisalTransitionCard`), `automated-salary-appraisal` (Auto-Created Appraisals Arch A + `[id]` + `AutomatedAppraisalTransitionCard` + `ApproveSalaryAppraisalModal`)
> - **Tax Investment Declarations (`src/app/(admin)/investment/` — 2 modules):** `employee-investment-management` (HR Arch A + `[id]` + ERP Signatory), `my-investment-requests` (Self-Service Arch A + `[id]`)
>
> **HRM Backend (`TCL-HRM-API` :8000):**
> - `service_payroll/` (`models.py`, `urls.py`, `views/salary/`, `views/allowance/`, `views/deduction/`, `views/bonus/`)
> - `salary_appraisal/` (`models.py`, `urls.py`, `views/*`)
> - `employee/` (`models.py` [`EmployeeInvestments`], `urls.py`, `employee_investment_*`, `utils_signatory_handler.py` [`EmployeeInvestmentSignatoryHandler`])
>
> **Downstream Consumers:** Day 4 (`employees` — `EmployeeSalaryStructure`, `EmployeeBasicInformation` designation/salary updates on appraisal execution), Day 9 (`service_payroll` — Monthly Payroll gross/net calculation, approved `BonusRecord` payouts, approved `EmployeeInvestments` tax rebate deductions)

---

## 1. Big Picture: What Day 7 Solves & How It Shapes Compensation & Tax

Day 7 establishes the **Compensation Master Architecture, Career/Salary Progression Engine, and Tax Rebate Declarations** that feed directly into Day 9's Monthly Payroll & Tax engine:

1. **Composable Compensation Architecture (`service_payroll`):** Defines `SalaryGrade` pay bands, reusable `AllowanceType` and `DeductionType` catalogs, and `SalaryStructure` templates (with live breakdown calculation, structure validation, side-by-side comparison, cloning, and bulk employee assignment), plus `BonusType` rules and `BonusRecord` calculation/approval/bulk-upload workflows.
2. **Controlled Career & Salary Progression (`salary_appraisal`):** Configures company appraisal cycles and exempt employees (`CompanySalaryAppraisalSettings`), routes employee/HR `SalaryIncrementRequest` workflows (`draft → pending → approved/rejected/cancelled`), executes scheduled HR `SalaryAppraisal` transitions (`promotion`, `demotion`, `salary_change`), and approves auto-generated annual `SalaryAppraisal` batches—recording every transition in `SalaryChangeHistory`.
3. **Statutory Tax Investment Rebates (`employee.EmployeeInvestments`):** Lets employees submit investment proofs (`my-investment-requests`) and HR/signatories verify and approve them (`employee-investment-management` via `EmployeeInvestmentSignatoryHandler`), reducing monthly TDS/income tax in Day 9 Payroll.

### View 1: Upstream Dependencies → Day 7 Compensation, Appraisal & Investment → Downstream Consumers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–4)                        │
  │  • Day 1–2: Auth JWT, RBAC Permissions & Unified ERP Signatory Engine   │
  │  • Day 3: Company, CompanyLocation, CompanyDepartment, Designation      │
  │  • Day 4: EmployeeBasicInformation, EmployeeSalaryStructure,            │
  │           EmployeeReportingHierarchy (Signatory routing)                │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │       DAY 7: SALARY, PROMOTION/APPRAISAL & INVESTMENT (TCL-HRM-API)     │
  │                                                                         │
  │  [Compensation Masters]     [Promotion & Appraisal]   [Tax Investment]  │
  │  • SalaryGrade              • AppraisalSettings       • Employee        │
  │  • Allowance/DeductionType    (+ Exempt Employees)      Investments     │
  │  • SalaryStructure          • SalaryIncrementRequest    (Self & HR)     │
  │    (Breakdown/Validate/Cmp) • HRSalaryAppraisal       • ERP Signatory   │
  │  • BonusType & BonusRecord  • AutoSalaryAppraisal       Handler         │
  │    (Bulk Upload & Calc)     • SalaryChangeHistory                       │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 4: Employees │      │ Day 9: Payroll   │      │ Day 9: Income Tax   │
  │ • Assigned       │      │ • Base/Allow/Ded │      │ • Approved          │
  │   SalaryStructure│      │   from Structure │      │   EmployeeInvestments│
  │ • Updated Desig/ │      │ • Approved Bonus │      │   reduce annual     │
  │   Salary on      │      │   Record payouts │      │   taxable liability │
  │   Appraisal exec │      │ • Arrears/New Pay│      │   & monthly TDS     │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Compensation Structure, Appraisal & Investment Lifecycles

```text
  [ Salary Architecture ]
  SalaryGrade + AllowanceType + DeductionType ──► SalaryStructure (Validate / Breakdown / Compare)
                                                        │
                                                        ▼ (assign-employees)
                                              EmployeeSalaryStructure (Day 4 / Day 9)

  [ Bonus Record Lifecycle ]
  BonusType ──(calculate-amount / Bulk Upload)──► BonusRecord (Pending) ──► Approved / Rejected ──► Paid (mark-as-paid)

  [ Appraisal & Increment Lifecycles ]
  • Increment Request: draft ──► pending (Signatory) ──► approved / rejected / cancelled
  • HR Appraisal:      Created directly as Scheduled/Approved (Promotion / Demotion / Salary Change) ──► SalaryChangeHistory
  • Auto Appraisal:    Generated by CompanySalaryAppraisalSettings cycle ──► Pending ──► Approved / Rejected

  [ Investment Request Lifecycle (ERP Signatory) ]
  Draft ──(submit)──► Pending Signatory Layers ──► Approved (feeds Day 9 Tax Rebate) / Rejected / Cancelled
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Salary Grades, Allowance Types & Deduction Types (`salary-grades`, `salary-allowance-type`, `salary-deduction-type`)

**Business Problem Solved:** Defines the reusable building blocks for every pay structure: pay bands (`SalaryGrade`), recurring earning heads (`AllowanceType`), and recurring deduction heads (`DeductionType`).

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `SalaryGrade`, `AllowanceType`, `DeductionType` (`service_payroll/models.py`).
  - Routes (`service_payroll/urls.py`):
    - `salary-grades/` (`utils/`, `fetch-all/`, `create/`, `<pk>/update/`, `<pk>/clone/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
    - `allowance-types/` (`utils/`, `fetch-all/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
    - `deduction-types/` (`utils/`, `fetch-all/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary/`):**
  - `salary-grades/`: Arch B (`CrudListPage` + `SalaryGradeExtraFilters`, `CreateSalaryGradeModal`, `EditSalaryGradeModal`, `CloneSalaryGradeModal`, `SalaryGradeDetailsModal`). Guidance: `salary-grade.guide.js`. Tests: `salaryGrade.test.js`.
  - `salary-allowance-type/`: Arch B (`CrudListPage` + Create/Edit/Details modals). Guidance: `salary-allowance-type.guide.js`. Tests: `salaryAllowance.test.js`.
  - `salary-deduction-type/`: Arch B (`CrudListPage` + Create/Edit/Details modals). Guidance: `salary-deduction-type.guide.js`. Tests: `salaryDeduction.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Grade Min/Max Salary Band** | `max_salary < min_salary` or negative/blank required numeric inputs fail Zod v4 validation cleanly without `NaN` coercion. |
| 2 | **Clone Salary Grade** | `CloneSalaryGradeModal` calls `<pk>/clone/` with a unique target name/code; duplicate names within the same company return `400`. |
| 3 | **In-Use Protection on Delete** | Deleting a `SalaryGrade`, `AllowanceType`, or `DeductionType` referenced by an active `SalaryStructure` or employee assignment is rejected (`400`) with a clear error message. |

---

### Part 2 — Salary Structures (`salary-structures`, `salary-structures/[id]`)

**Business Problem Solved:** Composes `SalaryGrade` + `AllowanceType` + `DeductionType` rules into complete pay templates, with analytics summary cards, structure validation, live salary breakdown preview, side-by-side comparison, cloning, and bulk employee assignment/removal.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Model: `SalaryStructure` (`service_payroll/models.py`).
  - Routes (`salary-structures/`): `utils/`, `fetch-all/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/clone/`, `<pk>/breakdown/`, `<pk>/validate/`, `compare/`, `summary/`, `<pk>/employees/`, `<pk>/assign-employees/`, `<pk>/remove-employees/`, `<pk>/history/`, `model-history/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary/salary-structures/`):**
  - Arch A (`CrudListPage` + `[id]/page.jsx` + `SalaryStructureSummaryCards`, `SalaryStructureComponentsCard`, `useAssignedEmployeesTableConfig`, and 9 domain modals: `Create`, `Edit`, `Clone`, `Compare`, `ManageStructureComponents`, `SalaryBreakdown`, `Validate`, `AssignEmployees`, `RemoveEmployees`).
  - Guidance: `salary-structures.{guide,detail.guide}.js`. Tests: `salaryStructure.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Percentage Allocation & Validation** | `<pk>/validate/` flags invalid component totals (e.g., percentage sum mismatch or missing basic salary rule) before assigning to employees. |
| 2 | **Breakdown & Comparison** | `SalaryBreakdownModal` (`<pk>/breakdown/`) calculates exact earning/deduction splits for a sample gross/basic; `CompareSalaryStructuresModal` (`compare/`) diffs 2+ structures side-by-side. |
| 3 | **Bulk Assign / Remove Employees** | `AssignEmployeesModal` (`<pk>/assign-employees/`) and `RemoveEmployeesModal` (`<pk>/remove-employees/`) update `EmployeeSalaryStructure` and refresh `[id]` assigned employees sub-table. |

---

### Part 3 — Bonus Types & Bonus Records (`bonus-types`, `bonus-records`, `bonus-records/[id]`)

**Business Problem Solved:** Configures festival/performance/attendance bonus schemes (`BonusType`) and manages individual or bulk-uploaded employee bonus payouts (`BonusRecord`) with live backend calculation (`calculate-amount/`), approve/reject/bulk actions, and paid tracking.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `BonusType`, `BonusRecord` (`service_payroll/models.py`).
  - Routes (`service_payroll/urls.py`):
    - `bonus-types/` (`utils/`, `fetch-all/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
    - `bonus-records/` (`utils/`, `fetch-all/`, `<pk>/details/`, `calculate-amount/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/approve/`, `<pk>/reject/`, `bulk-action/`, `<pk>/mark-as-paid/`, `bulk/*` [Excel/CSV/JSON upload engine], `<pk>/history/`, `model-history/`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary/`):**
  - `bonus-types/`: Arch B (`CrudListPage` + Create/Edit/Details modals). Guidance: `bonus-types.guide.js`. Tests: `bonusTypes.test.js`.
  - `bonus-records/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `BonusBreakdownCard`, `bulkAction.config.jsx`, `CreateBonusRecordModal`, `EditBonusRecordModal`, single Bulk dropdown). Guidance: `bonus-records.{guide,detail.guide}.js`. Tests: `bonusRecords.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Live `calculate-amount/` Preview** | Selecting Company + Employee + Bonus Type in `CreateBonusRecordModal` calls `calculate-amount/` to pre-fill computed bonus amount and breakdown. |
| 2 | **Single Bulk Actions Dropdown & Enterprise Bulk Upload** | Only one Bulk dropdown renders (no duplicate toolbar buttons); `bulk-action/` approves/rejects selected rows; `bulk/*` handles Excel/CSV/JSON upload. |
| 3 | **Approval & Mark-As-Paid Guards** | Only `Pending` bonuses can be edited/approved/rejected; only `Approved` bonuses can transition to `Paid` (`mark-as-paid/`); paid records lock mutations. |

---

### Part 4 — Company Salary Appraisal Settings (`company-salary-appraisal-settings`, `[id]`)

**Business Problem Solved:** Configures each company's automatic annual appraisal schedule (cycle month/day, default percentage/rules) and maintains the list of employees exempt from automated appraisals.

- **Backend (`TCL-HRM-API/salary_appraisal/`):**
  - Model: `CompanySalaryAppraisalSettings` (`salary_appraisal/models.py`).
  - ViewSet: `company-salary-appraisal-settings/` (`CompanySalaryAppraisalSettingsViewSet`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary-appraisal/company-salary-appraisal-settings/`):**
  - Arch A (`CrudListPage` + `[id]/page.jsx` + `useExemptEmployeesTableConfig` + `AddExemptEmployeesModal`, `CreateSalaryAppraisalSettingsModal`, `EditSalaryAppraisalSettingsModal`).
  - Guidance: `company-salary-appraisal-settings.{guide,detail.guide}.js`. Tests: `companySalaryAppraisalSettings.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Month-Day Calendar Validation** | Zod v4 rejects impossible month-day combinations (e.g., Feb 30, Apr 31) before hitting the API. |
| 2 | **Exempt Employees Management** | `AddExemptEmployeesModal` adds/removes employees exempt from scheduled auto-appraisals and refreshes `[id]` sub-table. |

---

### Part 5 — Salary Increment Requests: Self-Service & HR Management (`employee-salary-increment-request`, `employee-salary-increment-management`)

**Business Problem Solved:** Separates employee self-service increment requests (`employee-salary-increment-request`) from HR/approver management (`employee-salary-increment-management`) with live increment calculation, ERP signatory approval routing, and automatic `SalaryChangeHistory` capture.

- **Backend (`TCL-HRM-API/salary_appraisal/`):**
  - Model: `SalaryIncrementRequest` (`status`: `draft`, `pending`, `approved`, `rejected`, `cancelled`; `created_by_hr`, `current_salary`, `increment_percentage`, `final_salary_structure`, `final_designation`).
  - ViewSets: `salary-appraisal/` (`EmployeeSalaryIncrementViewSet` — self-service) and `salary-increment-management/` (`SalaryIncrementManagementViewSet` — HR admin).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary-appraisal/`):**
  - `employee-salary-increment-request/`: Arch A (`CrudListPage` + `[id]/page.jsx` + Create/Edit modals; intentionally omits dead model-history button). Guidance: `employee-salary-increment-request.{guide,detail.guide}.js`. Tests: `employeeSalaryIncrementRequest.test.js`.
  - `employee-salary-increment-management/`: Arch A (`CrudListPage` + `[id]/page.jsx` + Create/Edit modals with employee salary lookup). Guidance: `employee-salary-increment-management.{guide,detail.guide}.js`. Tests: `employeeSalaryIncrementManagement.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Live Percentage ↔ Amount Calculation** | Entering increment percentage or target amount recalculates projected salary cleanly without floating-point display artifacts. |
| 2 | **Draft → Submit → Signatory Workflow** | Draft requests allow edit/submit/delete; submitted (`pending`) requests route through signatory layers; approved/rejected/cancelled requests lock edits. |
| 3 | **Self-Service Scope** | `/salary-appraisal/employee-salary-increment-request` strictly scopes records to the logged-in employee and hides HR-only model history controls. |

---

### Part 6 — HR & Automated Salary Appraisals (`hr-salary-appraisal`, `automated-salary-appraisal`)

**Business Problem Solved:** Manages HR-initiated career/pay changes (`hr-salary-appraisal`: `promotion`, `demotion`, `salary_change`) and reviews/approves system-generated annual appraisal batches (`automated-salary-appraisal`), writing immutable audit records to `SalaryChangeHistory`.

- **Backend (`TCL-HRM-API/salary_appraisal/`):**
  - Models: `SalaryAppraisal` (`action_type`: `promotion` | `demotion` | `salary_change`; `status`: `Pending` | `Approved` | `Rejected`), `SalaryChangeHistory`.
  - ViewSets: `hr-salary-appraisal/` (`HRSalaryAppraisalViewSet`) and `company-salary-appraisal/` (`CompanySalaryAppraisalViewSet`), plus `generate-report/` (`SalaryAppraisalReportViewSet`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary-appraisal/`):**
  - `hr-salary-appraisal/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `AppraisalTransitionCard`, `actionTypes.js`, `CreateSalaryAppraisalModal`, `EditSalaryAppraisalModal`). Guidance: `hr-salary-appraisal.{guide,detail.guide}.js`. Tests: `hrSalaryAppraisal.test.js`.
  - `automated-salary-appraisal/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `AutomatedAppraisalTransitionCard`, `ApproveSalaryAppraisalModal`). Guidance: `auto-created-appraisals.{guide,detail.guide}.js`. Tests: `automatedSalaryAppraisal.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **HR Appraisal Direct Scheduling** | HR-created appraisals enter `Scheduled` / `Approved` directly (no Approve/Reject buttons on `[id]` detail view), displaying before/after designation, structure, and salary in `AppraisalTransitionCard`. |
| 2 | **Action-Type Specific Validation** | `promotion` / `demotion` require a distinct target designation; `salary_change` updates salary/structure while keeping designation unchanged. |
| 3 | **Automated Appraisal Approval** | `ApproveSalaryAppraisalModal` allows approving/rejecting pending auto-generated appraisals and persists final salary/designation into `SalaryChangeHistory`. |

---

### Part 7 — Tax Investment Management & Self-Service Requests (`employee-investment-management`, `my-investment-requests`)

**Business Problem Solved:** Tracks employee statutory tax-saving investment declarations (DPS, Sanchaypatra, Insurance, Provident Fund, etc.) with document evidence and ERP Signatory approval so Day 9 Tax Management computes accurate tax rebates.

- **Backend (`TCL-HRM-API/employee/`):**
  - Model: `EmployeeInvestments` (`employee/models.py:935`).
  - Signatory Handler: `EmployeeInvestmentSignatoryHandler` (`employee/utils_signatory_handler.py`).
  - ViewSets (`employee/urls.py:242-243`):
    - `/api/employee/employee/employee-investment-management/` (`EmployeeInvestmentManagementViewSet_`, permission `employee-investment-management`)
    - `/api/employee/employee/employee-investment-requests/` (`EmployeeInvestmentRequestViewSet_`, permission `employee-investment-request`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/investment/`):**
  - `employee-investment-management/`: Arch A (`CrudListPage` + `[id]/page.jsx` + Create/Edit modals). Guidance: `employee-investment-management.{guide,detail.guide}.js`. Tests: `employeeInvestmentManagement.test.js`.
  - `my-investment-requests/`: Arch A (`CrudListPage` + `[id]/page.jsx` + Create/Edit modals). Guidance: `employee-investment-request.{guide,detail.guide}.js`. Tests: `myInvestmentRequest.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Fiscal Year & Amount Validation** | Negative/zero investment amounts or invalid fiscal year bounds fail Zod + `WriteValidationMixin` (`400`). |
| 2 | **ERP Signatory Approval & Deep Link** | Submitting an investment request triggers `EmployeeInvestmentSignatoryHandler`, routing approvers to `investment/employee-investment-management/<pk>?company=<id>`. |
| 3 | **Self-Service Scope** | `/investment/my-investment-requests` scopes records to the logged-in employee and gates edit/submit/cancel via backend `can_*` flags. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Salary Architecture & Bonuses (`tests/salary.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Salary Grades, Allowances, Deductions & Bonus Types** | Visit `/salary/salary-grades`, `/salary/salary-allowance-type`, `/salary/salary-deduction-type`, and `/salary/bonus-types` → test blank Zod v4 validation, Create → Details → Edit → Clone (Grades) → Delete, Model History, and Guidance. | All `/fetch-all/`, `/utils/`, `/create/`, `/update/`, `/clone/`, `/delete/`, `/model-history/` calls return `200`/`201`/`204`; zero nested `<form>` warnings. |
| **A2. Salary Structures** | Open `/salary/salary-structures` → inspect Analytics Summary & Compare modal → Create → open `[id]` → test Breakdown, Validate, Manage Components, Edit, Record History, and Delete cleanup. | `summary/`, `compare/`, `breakdown/`, `validate/`, `employees/` all return `200`; `[id]` displays component breakdown & assigned employees cleanly. |
| **A3. Bonus Records** | Open `/salary/bonus-records` → verify single Bulk dropdown → open Create modal and verify live `calculate-amount/` → open `[id]` detail view (`BonusBreakdownCard`, single KPI strip). | `calculate-amount/` returns `200` with live computed amount; detail page renders cleanly with zero overflow. |

---

### Suite B — Promotion & Appraisal + Investment (`tests/salary-appraisal.spec.js`, `tests/investment.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Appraisal Settings & Increment Requests** | Open `/salary-appraisal/company-salary-appraisal-settings`, `/salary-appraisal/employee-salary-increment-request`, and `/salary-appraisal/employee-salary-increment-management` → test Zod month-day check, Create modal calc/lookup, `[id]` detail, and Exempt Employees modal. | All `/details/` and `/history/` endpoints return `200`; self-service increment request hides dead model-history button. |
| **B2. HR & Automated Appraisals** | Open `/salary-appraisal/hr-salary-appraisal` and `/salary-appraisal/automated-salary-appraisal` → test Create → `[id]` Detail (`AppraisalTransitionCard`, no Approve/Reject on Scheduled HR appraisal) → Edit → History → Delete, and inspect `AutomatedAppraisalTransitionCard`. | Full CRUD lifecycle succeeds with `200`/`201`/`204`; transition cards display old → new salary/designation accurately. |
| **B3. Tax Investment Management & My Requests** | Open `/investment/employee-investment-management` and `/investment/my-investment-requests` → test Create modal validation, History, Dark Mode, and `[id]` detail view. | `employee-investment-management/` and `employee-investment-requests/` return `200`; zero console/DOM warnings. |

---

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 7 Frontend Unit Tests (6 salary + 5 salary-appraisal + 2 investment modules + Day 7 TDD fixes + Guards)
npx vitest run "src/app/(admin)/salary/salary-grades/" "src/app/(admin)/salary/salary-structures/" "src/app/(admin)/salary/salary-allowance-type/" "src/app/(admin)/salary/salary-deduction-type/" "src/app/(admin)/salary/bonus-types/" "src/app/(admin)/salary/bonus-records/" "src/app/(admin)/salary-appraisal/" "src/app/(admin)/investment/" src/__tests__/day07SalaryAppraisalInvestmentFixes.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/salary/salary-grades" --dir "src/app/(admin)/salary/salary-structures" --dir "src/app/(admin)/salary/salary-allowance-type" --dir "src/app/(admin)/salary/salary-deduction-type" --dir "src/app/(admin)/salary/bonus-types" --dir "src/app/(admin)/salary/bonus-records" --dir "src/app/(admin)/salary-appraisal" --dir "src/app/(admin)/investment" --file "src/components/form/UniversalSearchableDropdown.jsx" --file "src/__tests__/day07SalaryAppraisalInvestmentFixes.test.jsx"

# 3. CodeRabbit CLI Review (baseline + follow-up on any Day 7 fixes)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/salary.spec.js tests/salary-appraisal.spec.js tests/investment.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 7 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-07-salary-appraisal-investment.md` created from `20-DAY-PLAN.md` and verified against `TCL-HRM-SITE` + `TCL-HRM-API`.
- **Unit Tests (`salary/` [6] + `salary-appraisal/` [5] + `investment/` [2] + Day 7 TDD fixes + guards):** ✅ **573/573 passed** across 16 test files (`salaryGrade`, `salaryStructure`, `salaryAllowance`, `salaryDeduction`, `bonusTypes`, `bonusRecords`, `companySalaryAppraisalSettings`, `employeeSalaryIncrementRequest`, `employeeSalaryIncrementManagement`, `hrSalaryAppraisal`, `automatedSalaryAppraisal`, `employeeInvestmentManagement`, `myInvestmentRequest`, `day07SalaryAppraisalInvestmentFixes`, `erpArchitectureGuard`, `menuRegistryConsistency`), plus **71/71 passed** across multi-timezone matrix (`UTC`, `Asia/Kolkata`, `Asia/Tokyo`) and **28/28 passed** on dropdown regression suites (`universalSearchableDropdown`, `day04EmployeeFixes`, `phase11CoreUpgrade`).
- **TypeScript (`tsc --noEmit`) & ESLint:** ✅ `0` TypeScript errors · `0` ESLint warnings/errors across all 13 Day 7 modules and touched shared files.
- **CodeRabbit CLI Review & TDD Fixes:** ✅ **135 files reviewed** across all 13 Day 7 modules (`investment` [16], `salary-appraisal` [51], `salary-structures` [20], `bonus-records` [14], `salary-grades` [10], `salary-allowance-type` [8], `salary-deduction-type` [8], `bonus-types` [8]); **54 unverified findings triaged**; **3 root-cause defects + 1 follow-up minor catch fixed via Red-Green-Refactor TDD** (`src/__tests__/day07SalaryAppraisalInvestmentFixes.test.jsx`):
  1. **Asia/Dhaka Future-Date Validation (`investment/`):** Replaced browser-local `new Date()` future-date comparisons in `employee-investment-management/config/form.config.js` and `my-investment-requests/config/form.config.js` with `todayDhaka()` so default dates created between `18:00–23:59 UTC` are accepted regardless of viewer timezone; aligned both test fixtures to `todayDhaka()`.
  2. **Stale `initialOption` Leakage on Dependent Reset (`UniversalSearchableDropdown.jsx` + 6 `salary-appraisal/` Modals):** Restricted `UniversalSearchableDropdown` menu seeding to only inject `mappedInitialOption` when its value matches the active single-select `value` (preferring `matchingInitialOpt || selected` to preserve label updates), and gated `final_department`'s `initialOption` across all 6 `salary-appraisal` create/edit modals (`CreateSalaryIncrementModal`, `EditSalaryIncrementModal`, `CreateSalaryIncrementRequestModal`, `EditSalaryIncrementRequestModal`, `CreateSalaryAppraisalModal`, `EditSalaryAppraisalModal`) on the seeded `final_working_location`.
  3. **HR Appraisal Table Badge Raw Enum Derivation (`hr-salary-appraisal/hooks/useHrSalaryAppraisalTableConfig.js`):** Derived `appraisal_type` badge `variant` and `icon` from raw `row?.appraisal_type` ahead of the post-`getValue` formatted display string.
  - **Follow-Up CodeRabbit CLI Recheck (`--uncommitted --include-untracked`, 18 files):** ✅ **`0` confirmed findings · `0` unverified findings**.
- **Playwright E2E (`tests/salary.spec.js`, `tests/salary-appraisal.spec.js`, `tests/investment.spec.js`, `--project=Desktop-1920x1080`):** ✅ **17/17 passed** (`auth.setup` 1/1 · `tests/investment.spec.js` 3/3 · `tests/salary-appraisal.spec.js` 6/6 · `tests/salary.spec.js` 7/7) with zero page errors, zero 4xx/5xx API errors, and zero React DOM/nesting warnings. Spec modernizations applied: `/settings` auth bootstrap & `input.table-search-input` selector (avoiding Topbar Quick Page Finder collision), empty-table placeholder `td > 1` guards, `Save as Draft`/`Draft|Scheduled` matching, `.auth/user.json` rotated refresh-cookie persistence in `afterAll`, search reset after clone API cleanup in `salary.spec.js`, and temporary `FIXED` `BonusType` seed for live `/calculate-amount/` verification.
- **Ship Status:** ✅ **Shipped / Ready** (Next: Day 8 — `Loan, Salary Advance & Employee Offboarding`)
