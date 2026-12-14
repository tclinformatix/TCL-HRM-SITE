# Day 8 — Employee Loans, Salary Advances, Early/Emergency Payouts & Employee Offboarding

> **Date:** 2026-12-14 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 20 Day 8 modules across `loan/`, `salary/`, and `offboarding/`):**
> - **Employee Loans (`src/app/(admin)/loan/` — 7 modules):** `loan-settings` (Arch F `SettingsPage` + Application Templates), `loan-types` (Arch A + `[id]`), `loan-management` (Arch A + `[id]` + `AmortizationScheduleTab`, `RepaymentScheduleTab`, `EmployeeLoanHistoryTab`, Policy Limits & Bulk Upload), `my-loans` (Self-Service Portfolio + `[id]` + `ActiveLoanSelector`, `PendingRequestsTab`), `loan-repayments` (Arch B Modal Quick View — immutable full-balance settlements), `loan-calculator` (Arch E `CrudWorkspaceHub` — Installment, Amortization, Eligibility & Settlement calculators), `loan-reports` (Arch C `ReportHubPage`)
> - **Salary Advances, Early Payouts & Emergency Advance Payouts (`src/app/(admin)/salary/` — 8 modules):** `salary-advance-settings` (Arch F `SettingsPage` + Templates), `salary-advance-management` (Arch A + `[id]` + `RecoveryScheduleTab`, `EmployeeAdvanceHistoryTab`, Bulk Upload & `bulkRows`), `my-advances` (Self-Service Portfolio + `[id]` + single-period headroom modal), `salary-advance-reports` (Arch C `ReportHubPage`), `early-payout-settings` (Arch F `SettingsPage` + Templates), `employee-early-payouts` (Arch A + `[id]` + Mark as Paid + Application PDF), `my-early-payouts` (Self-Service Arch A + `[id]` + prefill redirect + Application PDF), `emergency-advance-payouts` (Arch A/H Hybrid + `[id]` + `EmergencySummaryStrip`, `PayoutHero`, `ResolutionStepper`, `NextStepPanel`, `PayrollPayableCard`, `ActivityTimeline`, `BulkEmergencyForm`, `StartAdvanceModal`)
> - **Employee Offboarding (`src/app/(admin)/offboarding/` — 5 modules):** `resignation-policy` (Arch A + `[id]`), `termination-policy` (Arch A + `[id]`), `employee-resignation-management` (Arch A + `[id]` + ERP Signatory), `my-resignation-requests` (Self-Service Arch A + `[id]`, no company gate / no dead model-history button), `employee-termination-management` (Arch A + `[id]` + ERP Signatory)
>
> **HRM Backend (`TCL-HRM-API` :8000):**
> - `service_payroll/` (`models.py`, `urls.py`, `views/loan/*`, `views/salary_advance/*`, `views/payroll_payment_collection/*`, `views/emergency_advance_payout/*`, Signatory Handlers: `EmployeeLoanSignatoryHandler`, `SalaryAdvanceSignatoryHandler`, `PayrollPaymentCollectionSignatoryHandler`)
> - `employee/` (`models.py` [`CompanyResignationPolicySettings`, `EmployeeResignation`, `CompanyTerminationPolicySettings`, `CompanyTermination`], `urls.py`, `views/employee_resignation_*`, `views/company_resignation_policy_*`, `views/employee_termination_*`, `views/company_termination_policy_*`, `tasks.py` [exit-date status transitions], Signatory Handlers: `EmployeeResignationSignatoryHandler`, `EmployeeTerminationSignatoryHandler`)
>
> **Downstream Consumers:** Day 9 (`service_payroll` — Monthly Payroll automated loan EMI deductions via `LoanInstallmentSchedule`, salary advance recoveries via `AdvanceRecovery`, early/emergency payout offsets, and offboarding final settlement & active-status cutoff), Day 10 (`accounting` — Payroll & Disbursement Accounting Bridge)

---

## 1. Big Picture: What Day 8 Solves & How It Connects Payroll Deductions & Exit Lifecycle

Day 8 governs **all pre-payroll employee receivables/liquidity flows and the Hire-to-Retire exit lifecycle**, directly constraining Day 9's Monthly Payroll and Final Settlement runs:

1. **Structured Employee Lending (`service_payroll` Loan Suite):** Configures company loan policy & printable application templates (`LoanSettings`), defines interest/repayment rules (`LoanType`), simulates EMI/amortization/eligibility/settlement (`loan-calculator`), manages HR and self-service `EmployeeLoan` lifecycles via `EmployeeLoanSignatoryHandler` (`draft → submitted → approved → disbursed → active → completed`), records full-balance `LoanRepayment` settlements, and surfaces portfolio reporting (`loan-reports`).
2. **Salary Advances, Early Payouts & Emergency Bridge Payouts (`service_payroll` Advance & Payout Suite):** Enforces company salary-advance caps & headroom (`SalaryAdvanceSettings`, `SalaryAdvance`, `AdvanceDisbursement`, `AdvanceRecovery` via `SalaryAdvanceSignatoryHandler`), handles scheduled early payroll collections (`PayrollPaymentCollectionSettings`, `PayrollPaymentCollection` via `PayrollPaymentCollectionSignatoryHandler` + printable Application PDFs), and runs the urgent **Emergency Advance Payout** resolution pipeline (`EmergencyAdvancePayout`, `EmergencyAdvancePayoutEvent` with `StartAdvanceModal` and payroll payable tracking).
3. **Policy-Driven Employee Offboarding (`employee` Resignation & Termination Suite):** Configures company notice-period and exit rules (`CompanyResignationPolicySettings`, `CompanyTerminationPolicySettings`), manages self-service and HR resignations (`EmployeeResignation` via `EmployeeResignationSignatoryHandler`) and involuntary terminations (`CompanyTermination` via `EmployeeTerminationSignatoryHandler`), and coordinates exit dates (`lastWorkingDayFor` / `exitDateFor` in `dhakaDate.js` mirroring `employee/tasks.py`) so separated employees stop accruing attendance/payroll cleanly after their last working day.

### View 1: Upstream Dependencies → Day 8 Loans, Advances & Offboarding → Downstream Consumers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–7)                        │
  │  • Day 1–2: Auth JWT, RBAC Permissions & Unified ERP Signatory Engine   │
  │  • Day 3–4: Company, Employees, Reporting Hierarchy (Signatory Layers)  │
  │  • Day 7:   EmployeeSalaryStructure & Base/Gross Salary (Headroom,      │
  │             Loan Eligibility, Advance Caps & Notice/Settlement Basis)   │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │    DAY 8: LOANS, SALARY ADVANCES, EARLY PAYOUTS & OFFBOARDING (HRM)     │
  │                                                                         │
  │  [Loan Engine]              [Advance & Early Payout]  [Offboarding]     │
  │  • LoanSettings & Templates • AdvanceSettings         • Resignation     │
  │  • LoanType                 • SalaryAdvance (HR/My)     Policy & Mgmt   │
  │  • EmployeeLoan (HR/My)     • EarlyPayout Settings &    (+ My Requests) │
  │  • LoanInstallmentSchedule    Requests (HR/My + PDF)  • Termination     │
  │  • LoanRepayment            • EmergencyAdvancePayout    Policy & Mgmt   │
  │  • Calculator & Reports       (+ Events & Stepper)    • Exit Date Tasks │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 9: Payroll   │      │ Day 9: Payroll   │      │ Day 4 & Day 9:      │
  │ • Monthly EMI    │      │ • Advance &      │      │ • Employee Status   │
  │   auto-deducted  │      │   Early/Emergency│      │   transition on     │
  │   from Net Pay   │      │   Payout offsets │      │   exit date         │
  │ • Settlement     │      │   & recoveries   │      │ • Final Settlement  │
  │   reconciliation │      │ • GL Accounting  │      │   (Loans/Advances   │
  │                  │      │   Bridge (Day 10)│      │   cleared on exit)  │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Loan, Advance/Payout & Offboarding Lifecycles

```text
  [ Employee Loan Lifecycle (EmployeeLoanSignatoryHandler) ]
  Draft ──(submit)──► Pending Signatories ──► Approved ──(disburse)──► Active (EMI Schedule)
                                                                            │
                                                   ┌────────────────────────┴──────────────────────┐
                                                   ▼                                               ▼
                                    Payroll EMI Deductions (Day 9)                 Full Settlement (LoanRepayment)
                                                   └────────────────────────┬──────────────────────┘
                                                                            ▼
                                                                        Completed

  [ Salary Advance & Early Payout Lifecycles ]
  • SalaryAdvance:            Draft ──(submit)──► Signatory Approval ──► Disbursed ──► AdvanceRecovery (Payroll)
  • PayrollPaymentCollection: Draft ──(submit)──► Signatory Approval ──► Mark as Paid (+ Application PDF)
  • EmergencyAdvancePayout:   Logged / Open ──► Start Advance / Resolve ──► PayrollPayableCard ──► Settled (Events)

  [ Offboarding Lifecycles (Resignation & Termination Signatory Handlers) ]
  • Resignation: Draft ──(submit)──► Signatory Approval ──► Approved ──► Last Working Day ──► Exit Date (Inactive)
  • Termination: Draft ──(submit)──► Signatory Approval ──► Approved ──► Exit Date Transition (employee/tasks.py)
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Loan Settings, Loan Types & Loan Calculator (`loan-settings`, `loan-types`, `loan-calculator`)

**Business Problem Solved:** Establishes company-wide lending policies and printable loan application templates (`LoanSettings`), defines reusable loan products with interest methods and caps (`LoanType`), and provides an interactive 4-tab simulation hub (`loan-calculator`) before creating real loans.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `LoanSettings` (`models.py:1162`), `LoanType` (`models.py:1215`).
  - Routes (`service_payroll/urls.py`):
    - `loan/settings/` (general settings & application templates)
    - `loan-types/` (`utils/`, `fetch-all/`, `<pk>/details/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/history/`, `model-history/`)
    - `calculator/` (installment, amortization schedule, eligibility, settlement simulation endpoints)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/loan/`):**
  - `loan-settings/`: Arch F (`SettingsPage` with General Settings & Application Templates tabs). Guidance: `loan-settings.guide.js`. Tests: `loanSettings.test.js`.
  - `loan-types/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateLoanTypeModal`, `EditLoanTypeModal`, `LoanTypeFormFields`). Guidance: `loan-types.{guide,detail.guide}.js`. Tests: `loanTypes.test.js`.
  - `loan-calculator/`: Arch E (`CrudWorkspaceHub` + `CalculatorShared` — Installment, Amortization, Eligibility, Settlement tabs). Guidance: `loan-calculator.guide.js`. Tests: `loanCalculator.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Loan Type Calculation Rules** | Switching `max_loan_calculation_type` (`FIXED` vs `PERCENTAGE`) and `interest_method` validates required cap/rate fields cleanly without allowing negative rates or >100% caps. |
| 2 | **Calculator 4-Tab Parity** | Installment, Amortization, Eligibility, and Settlement tabs compute live backend schedules without mutating any DB records. |
| 3 | **In-Use Loan Type Protection** | Deleting a `LoanType` linked to existing `EmployeeLoan` records returns `400` cleanly. |

---

### Part 2 — Loan Management, My Loans, Repayments & Loan Reports (`loan-management`, `my-loans`, `loan-repayments`, `loan-reports`)

**Business Problem Solved:** Runs the full employee loan lifecycle for both HR administrators (`loan-management`) and employees (`my-loans`), processes full-balance manual settlements (`loan-repayments`), and delivers executive loan analytics and exportable reports (`loan-reports`).

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `EmployeeLoan` (`models.py:1316`), `LoanInstallmentSchedule` (`models.py:1528`), `LoanDisbursement` (`models.py:1698`), `LoanRepayment` (`models.py:2785`), `SalaryAdvanceLoanAdjustment` (`models.py:1958`), `LoanSignatoryLayer` (`models.py:3450`).
  - Signatory Handler: `EmployeeLoanSignatoryHandler`.
  - Routes (`service_payroll/urls.py`): `loan/`, `loan/employee/`, `loan-repayments/`, `loan/reports/`, `loan/dashboard/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/loan/`):**
  - `loan-management/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateLoanModal`, `EditLoanModal`, `AmortizationScheduleTab`, `RepaymentScheduleTab`, `EmployeeLoanHistoryTab`, overview toggle, Policy Limits & suggestive recommendations, Bulk Upload). Guidance: `loan-management.{guide,detail.guide}.js`. Tests: `loanManagement.test.js`.
  - `my-loans/`: Self-Service Portfolio + `[id]/page.jsx` (`ActiveLoanSelector`, `PendingRequestsTab`, `CreateMyLoanModal`, `EditMyLoanModal`). Guidance: `my-loans.{guide,detail.guide}.js`. Tests: `myLoans.test.js`.
  - `loan-repayments/`: Arch B (`ModuleGuard` + `SmartTableSection` + `CreateLoanRepaymentModal`, read-only `LoanRepaymentDetailsModal` with no submit button). Guidance: `loan-repayments.guide.js`. Tests: `loanRepayments.test.js`.
  - `loan-reports/`: Arch C (`ReportHubPage` — live catalogue & preview/export). Guidance: `loan-reports.guide.js`. Tests: `loanReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Policy Limits & Suggestive Recommendations** | Selecting Company + Employee + Loan Type in `CreateLoanModal` loads eligibility caps and recommends permissible amount/tenure without 404/400 errors. |
| 2 | **Immutable Full-Balance Settlements (`loan-repayments`)** | Eligible loans load with zero 404s; `LoanRepaymentDetailsModal` is strictly read-only (no bogus Submit button); recorded repayments update remaining balance and schedule status. |
| 3 | **Self-Service Portfolio Scope (`my-loans`)** | Scopes active loans and pending requests strictly to the logged-in employee; detail page displays installment schedule and signatory workflow without HR-only mutations. |

---

### Part 3 — Salary Advance Settings, Management, My Advances & Reports (`salary-advance-settings`, `salary-advance-management`, `my-advances`, `salary-advance-reports`)

**Business Problem Solved:** Controls short-term salary advances against earned/upcoming pay with live single-period headroom calculation, signatory approvals, bulk uploads, recovery schedule tracking, and reporting.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `SalaryAdvanceSettings` (`models.py:1768`), `SalaryAdvance` (`models.py:1781`), `AdvanceDisbursement` (`models.py:1733`), `AdvanceRecovery` (`models.py:2894`), `SalaryAdvanceSignatoryLayer` (`models.py:3210`).
  - Signatory Handler: `SalaryAdvanceSignatoryHandler`.
  - Routes (`service_payroll/urls.py`): `salary-advances/settings/`, `salary-advances/`, `salary-advances/employee/`, `salary-advances/reports/`, `salary-advances/dashboard/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary/`):**
  - `salary-advance-settings/`: Arch F (`SettingsPage` + General Rules & Application Templates). Guidance: `salary-advance-settings.guide.js`. Tests: `salaryAdvanceSettings.test.js`.
  - `salary-advance-management/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateSalaryAdvanceModal`, `EditSalaryAdvanceModal`, `SalaryAdvanceFormModal`, `RecoveryScheduleTab`, `EmployeeAdvanceHistoryTab`, Enterprise Bulk Upload + `bulkRows`). Guidance: `salary-advance-management.{guide,detail.guide}.js`. Tests: `salaryAdvanceManagement.test.js`, `utils/__tests__/bulkRows.test.jsx`.
  - `my-advances/`: Self-Service Portfolio + `[id]/page.jsx` (`CreateMyAdvanceModal`, `EditMyAdvanceModal`, `MyAdvanceFormModal` with single-period headroom preview). Guidance: `my-advances.{guide,detail.guide}.js`. Tests: `myAdvances.test.js`.
  - `salary-advance-reports/`: Arch C (`ReportHubPage`). Guidance: `salary-advance-reports.guide.js`. Tests: `salaryAdvanceReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Live Advance Headroom Guard** | Requesting an advance exceeding the employee's permissible headroom for the pay period surfaces clear headroom feedback and rejects invalid amounts. |
| 2 | **Bulk Upload Row Fixing (`bulkRows`)** | Enterprise Bulk Upload validates rows cleanly and preserves server validation feedback for partial failures. |
| 3 | **Signatory & Disbursement Lifecycle** | Draft advances support edit/submit; approved advances support disbursement and populate `AdvanceRecovery` schedules consumed by Day 9 Payroll. |

---

### Part 4 — Early Payouts & Emergency Advance Payouts (`early-payout-settings`, `employee-early-payouts`, `my-early-payouts`, `emergency-advance-payouts`)

**Business Problem Solved:** Enables controlled early payroll payment collection requests (`PayrollPaymentCollection`) with printable PDF applications and signatory approval, plus an urgent HR **Emergency Advance Payout** queue (`EmergencyAdvancePayout`) with stepper resolution and payroll payable reconciliation.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `PayrollPaymentCollectionSettings` (`models.py:4454`), `PayrollPaymentCollection` (`models.py:4333`), `EmergencyAdvancePayout` (`models.py:4468`), `EmergencyAdvancePayoutEvent` (`models.py:4601`).
  - Signatory Handler: `PayrollPaymentCollectionSignatoryHandler`.
  - Routes (`service_payroll/urls.py`):
    - `payroll-payment-collection/settings/`
    - `payroll-payment-collection/` (`utils/`, `fetch-all/`, `<pk>/fetch/`, `create/`, `<pk>/update/`, `<pk>/delete/`, `<pk>/submit/`, `<pk>/mark-as-paid/`, `<pk>/history/`, `model-history/`, `<pk>/application/pdf/`, `<pk>/application/templates/`)
    - `my-payroll-payment-collection/` (self-service subset + PDF/templates)
    - `emergency-advance-payouts/` (queue KPIs, create/edit, bulk emergency entry, start-advance conversion, resolution actions, activity timeline)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/salary/`):**
  - `early-payout-settings/`: Arch F (`SettingsPage` + Templates). Tests: `earlyPayoutSettings.test.js`.
  - `employee-early-payouts/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateEarlyPayoutModal`, `EditEarlyPayoutModal`, cascading filters with zero `400`s). Tests: `employeeEarlyPayouts.test.js`.
  - `my-early-payouts/`: Self-Service Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateMyEarlyPayoutModal`, `EditMyEarlyPayoutModal`, prefill redirect support). Tests: `myEarlyPayouts.test.js`.
  - `emergency-advance-payouts/`: Arch A/H Hybrid (`CrudListPage` + `[id]/page.jsx` + `EmergencySummaryStrip`, `EmergencyRecordCards`, `PayoutHero`, `ResolutionStepper`, `NextStepPanel`, `NextActionChip`, `PayrollPayableCard`, `EmployeeContextPanels`, `ActivityTimeline`, `BulkEmergencyForm`, `CreateEmergencyAdvancePayoutModal`, `EditEmergencyAdvancePayoutModal`, `StartAdvanceModal`). Guidance: `emergency-advance-payout.{guide,detail.guide}.js`. Tests: `emergencyAdvancePayouts.test.js`, `utils/__tests__/payout.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Cascading Early-Payout Filters** | Filtering by Company → Pay Period → Employee never sends stale cross-company IDs (`0` HTTP 400 responses). |
| 2 | **My Early Payouts Prefill & Application PDF** | Query-param prefill redirects hydrate create state cleanly; approved/submitted requests generate printable Application PDFs without errors. |
| 3 | **Emergency Payout Resolution Stepper** | `EmergencySummaryStrip` KPIs, responsive cards/table, `StartAdvanceModal` conversion, and `ActivityTimeline` stay synchronized across status transitions. |

---

### Part 5 — Employee Offboarding: Resignation & Termination Policies and Workflows (`resignation-policy`, `termination-policy`, `employee-resignation-management`, `my-resignation-requests`, `employee-termination-management`)

**Business Problem Solved:** Codifies company resignation and termination policies (notice period, severance/clearance rules), enables self-service and HR resignation workflows, manages involuntary terminations, and drives signatory approval and exit-date status transitions.

- **Backend (`TCL-HRM-API/employee/`):**
  - Models: `CompanyResignationPolicySettings` (`models.py:514`), `EmployeeResignation` (`models.py:530`), `CompanyTerminationPolicySettings` (`models.py:655`), `CompanyTermination` (`models.py:671`).
  - Signatory Handlers: `EmployeeResignationSignatoryHandler`, `EmployeeTerminationSignatoryHandler`.
  - Routes (`employee/urls.py:240-246`):
    - `employee/company-resignation-policy-settings/` (`CompanyResignationPolicySettingsViewSet_`)
    - `employee/company-termination-policy-settings/` (`CompanyTerminationPolicySettingsViewSet_`)
    - `employee/employee-resignation-management/` (`EmployeeResignationManagementViewSet_`)
    - `employee/employee-resignation-requests/` (`EmployeeResignationRequestViewSet_`)
    - `employee/employee-termination-management/` (`EmployeeTerminationManagementViewSet_`)
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/offboarding/`):**
  - `resignation-policy/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateResignationPolicyModal`, `EditResignationPolicyModal`). Guidance: `company-resignation-policy-settings.{guide,detail.guide}.js`. Tests: `resignationPolicy.test.js`.
  - `termination-policy/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateTerminationPolicyModal`, `EditTerminationPolicyModal`). Guidance: `company-termination-policy-settings.{guide,detail.guide}.js`. Tests: `terminationPolicy.test.js`.
  - `employee-resignation-management/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateResignationModal`, `EditResignationModal`). Guidance: `employee-resignation-management.{guide,detail.guide}.js`. Tests: `resignation.test.js`.
  - `my-resignation-requests/`: Self-Service Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateMyResignationRequestModal`, `EditMyResignationRequestModal`, no company gate and no dead model-history button). Guidance: `employee-resignation-request.{guide,detail.guide}.js`. Tests: `myResignationRequest.test.js`.
  - `employee-termination-management/`: Arch A (`CrudListPage` + `[id]/page.jsx` + `CreateTerminationModal`, `EditTerminationModal`). Guidance: `employee-termination-management.{guide,detail.guide}.js`. Tests: `termination.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Last Working Day vs Exit Date Semantics** | Exit date is the first day the employee is gone (`exitDateFor(lastWorkingDay)` / `lastWorkingDayFor(exitDate)` in `dhakaDate.js`), mirroring backend `_exit_date_after` in `employee/tasks.py`. |
| 2 | **Self-Service Resignation Isolation (`my-resignation-requests`)** | Loads without requiring a company filter selection and never fires a 404 model-history call; gates edit/submit/cancel via backend `can_*` flags. |
| 3 | **Policy Uniqueness & Signatory Routing** | Company resignation/termination policies validate notice-period bounds cleanly; submitted resignations and terminations route through their respective ERP Signatory handlers. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Employee Loans (`tests/loan.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Loan Types & Settings** | Visit `/loan/loan-types` (Create → Detail → Edit → Record History → Delete + Guide + Model History) and `/loan/loan-settings` (General Settings & Application Templates tabs). | All `/loan-types/*` and `/loan/settings/*` endpoints return `200`/`201`/`204`; zero nested `<form>` warnings. |
| **A2. Loan Management & Repayments** | Visit `/loan/loan-management` (list, overview toggle, Create modal validation + Policy Limits + suggestive recommendations, detail tabs) and `/loan/loan-repayments` (zero 404 eligible loans, read-only details modal without Submit, Record modal). | Eligibility & recommendations return `200`; details modal renders cleanly without Submit button. |
| **A3. Loan Calculator, My Loans & Loan Reports** | Exercise all 4 tabs in `/loan/loan-calculator` (Installment, Amortization, Eligibility, Settlement), verify `/loan/my-loans` portfolio & Apply modal validation, and preview live reports in `/loan/loan-reports`. | Zero 4xx/5xx API errors, zero page errors, zero React DOM warnings across all 7 Loan modules. |

---

### Suite B — Salary Advances, Early Payouts & Emergency Payouts (`tests/salary-advance.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Salary Advance Management, My Advances, Settings & Reports** | Visit `/salary/salary-advance-management` (overview, headroom, detail), `/salary/my-advances` (portfolio, single-period headroom modal, detail), `/salary/salary-advance-settings`, and `/salary/salary-advance-reports`. | All headroom, recovery schedule, and report preview calls return `200`; zero console/DOM warnings. |
| **B2. Early Payout Settings, My Early Payouts & Employee Early Payouts** | Visit `/salary/early-payout-settings`, `/salary/my-early-payouts` (validation, prefill redirect, detail), and `/salary/employee-early-payouts` (cascading filters with zero 400s, create modal, detail). | Cascading dropdown filters send clean scoped query params (`0` HTTP 400s); Application PDF endpoint returns `200`. |
| **B3. Emergency Advance Payouts & Dark Mode Hygiene** | Visit `/salary/emergency-advance-payouts` (KPIs, responsive cards/table, model history, modal, detail stepper) and verify Dark Mode parity & zero-error hygiene across all 8 Salary Advance modules. | Zero uncaught errors, zero 4xx/5xx API responses, zero React key/DOM warnings. |

---

### Suite C — Employee Offboarding (`tests/offboarding.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **C1. Resignation & Termination Policies** | Visit `/offboarding/resignation-policy` and `/offboarding/termination-policy` → test list, utils, model history, full Create → Detail KPI → Edit → Delete cleanup. | Policy CRUD endpoints return `200`/`201`/`204`; detail KPIs render accurately. |
| **C2. Resignation & Termination Management + Self-Service** | Visit `/offboarding/employee-resignation-management`, `/offboarding/my-resignation-requests` (no company gate, no 404 history), and `/offboarding/employee-termination-management` → verify search, create modals, and detail pages. | Zero uncaught page errors or 5xx API failures across all 5 offboarding modules. |

---

### Suite D — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 8 Frontend Unit Tests (20 Day 8 modules + Day 8 TDD fixes + Workspace Hub + Architecture/Menu Guards)
npx vitest run "src/app/(admin)/loan" "src/app/(admin)/offboarding" "src/app/(admin)/salary/salary-advance-settings" "src/app/(admin)/salary/salary-advance-management" "src/app/(admin)/salary/my-advances" "src/app/(admin)/salary/salary-advance-reports" "src/app/(admin)/salary/early-payout-settings" "src/app/(admin)/salary/employee-early-payouts" "src/app/(admin)/salary/my-early-payouts" "src/app/(admin)/salary/emergency-advance-payouts" src/__tests__/day08LoanAdvanceOffboardingFixes.test.jsx src/__tests__/crudWorkspaceHub.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/loan" --dir "src/app/(admin)/offboarding" --dir "src/app/(admin)/salary/salary-advance-settings" --dir "src/app/(admin)/salary/salary-advance-management" --dir "src/app/(admin)/salary/my-advances" --dir "src/app/(admin)/salary/salary-advance-reports" --dir "src/app/(admin)/salary/early-payout-settings" --dir "src/app/(admin)/salary/employee-early-payouts" --dir "src/app/(admin)/salary/my-early-payouts" --dir "src/app/(admin)/salary/emergency-advance-payouts" --file "src/core/components/workspace/CrudWorkspaceHub.jsx" --file "src/core/utils/applyServerErrors.js" --file "src/core/utils/handleFormError.js" --file "src/components/payroll/advance/useAdvanceHeadroom.js" --file "src/__tests__/day08LoanAdvanceOffboardingFixes.test.jsx"

# 3. CodeRabbit CLI Review (baseline across all 9 changed Day 8 dirs + uncommitted follow-up recheck)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs (process env credentials only — never commit)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/loan.spec.js tests/salary-advance.spec.js tests/offboarding.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 8 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-08-loan-advance-offboarding.md` created from `20-DAY-PLAN.md` and verified against `TCL-HRM-SITE` + `TCL-HRM-API`.
- **Unit Tests (Vitest — 26 Day 8 files + 6 Core/Day 7 regression files):** ✅ **714/714 passed** across all 26 Day 8 test files (20 Day 8 modules + `bulkRows.test.jsx` + `payout.test.js` + `crudWorkspaceHub.test.jsx` [12/12] + `day08LoanAdvanceOffboardingFixes.test.jsx` [19/19] + `erpArchitectureGuard.test.js` [165/165] + `menuRegistryConsistency.test.js` [6/6]) plus **58/58 passed** across core/Day 7 regression suites (`coreUpgrades`, `crudForm`, `crudListPage`, `crudDetailsPage`, `calculateLastWorkingDay`, `day07SalaryAppraisalInvestmentFixes`).
- **TypeScript (`tsc --noEmit`) & ESLint (`next lint`):** ✅ **0 TypeScript errors** · **0 ESLint warnings/errors** across all 20 Day 8 modules and modified core files.
- **Secret Scan:** ✅ **Clean** (`0` hits across all Day 8 diffs, untracked files, and 205 Day 8 files; credentials passed via process env only).
- **CodeRabbit CLI Review (169/169 changed Day 8 files across all 9 changed directories + follow-up rechecks):**
  - Baseline `--committed --base-commit d715c768e` across: `loan/` (51 files: 1 `minor`), `offboarding/` (46 files: 1 `major` refuted against backward-compatible slug+ID tests, plus 2 verified bugs), `salary/salary-advance-management/` (19 files: 1 `minor`), `salary/emergency-advance-payouts/` (17 files: 2 `minor`), `salary/my-advances/` (10 files: 1 `major`, 1 `minor`), `salary/employee-early-payouts/` (10 files: 0 confirmed), `salary/my-early-payouts/` (10 files: 0 confirmed), `salary/salary-advance-settings/` (3 files: 0 confirmed), `salary/early-payout-settings/` (3 files: 0 confirmed).
  - Follow-up `--uncommitted --include-untracked` recheck + targeted rechecks on `src/core/components/workspace/CrudWorkspaceHub.jsx` and `src/app/(admin)/loan/loan-repayments/utils/loanRepaymentApi.js`: ✅ **0 confirmed Day 8 findings remaining** (`0 critical`, `0 major`, `0 minor`).
- **Confirmed Day 8 Bugs Fixed via Red-Green-Refactor TDD (`src/__tests__/day08LoanAdvanceOffboardingFixes.test.jsx` — 19/19 passing):**
  1. **Schedule Status Badge Semantics (`loan-management` + `salary-advance-management`):** Kept raw status keys in `makeBadgeColumn.getValue` and moved human labels to `labelMap` so `variant`/`icon` resolve accurately instead of yellow fallbacks.
  2. **Recoverable Loan Pagination (`loanRepaymentApi.js`):** Replaced single-page 200-item fetch with full `res.next` pagination plus explicit cycle detection so loan #201+ is never silently dropped.
  3. **WAI-ARIA Tabs & Keyboard Navigation (`CrudWorkspaceHub.jsx` + `loan-calculator/page.jsx`):** Added `role="tablist"`, `<button type="button" role="tab">` (`id`, `aria-selected`, `aria-controls`, roving `tabIndex`), `role="tabpanel"` (`aria-labelledby`), and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation.
  4. **Loan Ceiling Error Accessibility (`CreateLoanModal`, `EditLoanModal`, `CreateMyLoanModal`, `EditMyLoanModal`):** Wired `useId()`, `isInvalid`, `aria-invalid`, `aria-describedby`, and `role="alert"` onto ceiling validation messages.
  5. **Offboarding 10 MB File Validation & Infinite Effect Loop Fix:** Enforced 10 MB `resignation_letter` limit in both resignation Zod schemas (`my-resignation-requests` & `employee-resignation-management`) and memoized `handleNoticePolicyResolved` (`useCallback` + equality guard) across all 4 resignation modals to prevent infinite `GlobalDropdown` render loops.
  6. **Detail Page Disbursement Permission Guard & Company Precedence (`salary-advance-management/[id]` & `loan-management/[id]`):** Gated `getDisbursements` queries on `useFeaturePermissions(...).can?.view` and prioritized `record.company_id || record.company` over URL `companyId`.
  7. **Null `remaining_balance` NaN Guard (`salary-advance-management/config/detail.config.js`):** Guarded `remaining_balance` against `null`/empty strings so Outstanding Balance falls back to `advance_amount - total_recovered` instead of rendering `৳NaN`.
  8. **Emergency Advance Payout Accessibility, Retry, Error Surfacing & Stale Cursor Cleanup (`EmergencyRecordCards`, `EditEmergencyAdvancePayoutModal`, `CreateEmergencyAdvancePayoutModal`, `page.jsx`):** Moved `NextActionChip` outside the card `<button>` as a sibling control; added a `Retry` button to failed `getCreationState` alerts; surfaced server `pay_period` and `amount` validation errors; reset stale `periodsNext`/`employeesNext` cursors; extracted scalar `company` ID on redirect.
  9. **Core JSON-Stringified 400 Error Mapping & Non-Field Error Toasts (`applyServerErrors.js` & `handleFormError.js`):** Parsed `Error(JSON.stringify(body))` thrown by `httpClient`'s `handleApiError` so server 400 field errors map into RHF inputs and `non_field_errors`/`__all__` surface readable danger toasts.
  10. **My Advances Edit Session Isolation, Hydration Gate & Zero-Frame Headroom Guard (`my-advances/page.jsx`, `MyAdvanceFormModal.jsx`, `useAdvanceHeadroom.js`):** Added edit-session tracking (`editSessionRef`) to reject late `getById` responses from closed/superseded sessions, gated form editing/saving behind detail hydration, preserved richer resolved option metadata, and eliminated the 1-render stale-cap leak on period change.
  11. **Early Payout Handoff Permission Race & Error Mapping (`employee-early-payouts/page.jsx`, `CreateEarlyPayoutModal.jsx`, `my-early-payouts/page.jsx`):** Waited for `crud.permissionsLoading` before consuming `?early_payout_run=`, aliased `company_id` server errors to `company` via `handleFormError`, supported explicit page `1` in prefill employee lookup, and safely extracted scalar `company` ID on redirect.
  12. **Playwright E2E Multi-Spec Auth Rotation & Selector Hardening (`tests/loan.spec.js`, `tests/salary-advance.spec.js`, `tests/offboarding.spec.js`):** Persisted rotated `hrm_refresh` cookie state in `afterAll`, targeted `input.table-search-input` cleanly, seeded/cleaned temporary termination policy when DB has 0 policies (clearing tracking ID only on `ok()` delete), and accepted undisbursed empty voucher state on pending advances.
- **Playwright E2E (`Desktop-1920x1080`, final post-fix combined sweep):** ✅ **23/23 passed** (`auth.setup` 1/1 · `tests/loan.spec.js` 8/8 · `tests/offboarding.spec.js` 6/6 · `tests/salary-advance.spec.js` 8/8) with zero page errors, zero 4xx/5xx API errors, and zero React DOM/key warnings.
- **Ship Status:** ✅ **Shipped / Ready** (Next: Day 9 — `Payroll` & Payroll Accounting Bridge)
