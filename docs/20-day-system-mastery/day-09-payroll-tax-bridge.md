# Day 9 — Payroll Processing, Disbursement, Bank Advice, Tax & Payroll Accounting Bridge

> **Date:** 2026-12-15 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 15 modules under `src/app/(admin)/payroll/`):**
> - **Payroll Configuration & Governance:** `payroll-settings` (General Payroll Settings + `attendance-rules` tab), `pay-period` (Arch A + `[id]/page.jsx` period dashboard + Generate Periods + Bulk Status Update), `payroll-groups` (Arch B Modal Quick View + member management), `payroll-signatory` (Signatory layer configuration)
> - **Payroll Run, Approval & Records:** `payroll-run-management` (Arch A + `[id]/page.jsx` + `[id]/records/page.jsx` fullscreen records sheet, simulation, calculation skips, deduction waterfall, accrual GL posting & pipeline strip), `payroll-approval` (Signatory approval queue), `payroll-record-management` (Runs grid + fullscreen employee payroll record sheet, holds, line-item overrides, location changes)
> - **Disbursement, Bank Advice & Reporting:** `payroll-disbursement` (Arch A + `[id]/page.jsx` disbursement workspace, payment methods, part-payment guard, Hold Register modal, cheque/bank/cash GL posting), `bank-advice` (Arch A + `[id]/page.jsx` advice batch generation & export), `bank-advice-templates` (Arch B template designer), `payroll-reports` (Arch C `ReportHubPage`)
> - **Tax Management Suite:** `tax-management` (Hub hosting `tax-summary`, `tax-brackets`, and `manual-tax` tabs/submodules)
>
> **HRM Backend (`TCL-HRM-API` :8000):**
> - `service_payroll/` (`models.py`, `urls.py`, `views/payroll/*` [`payroll_settings.py`, `attendance_payroll_rule.py`, `pay_period.py`, `payroll_run.py`, `payroll_run_simulation.py`, `payroll_calculation_skip.py`, `payroll_record.py`, `payroll_disbursement.py`, `payment_method.py`, `bank_advice.py`, `payroll_sync_issue.py`], `views/salary/payroll_group.py`, `views/tax/tax_viewset.py`, `views/tax_bracket/tax_bracket.py`, `views/tax_manual/tax_manual.py`)
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `sync_consumer/hrm_payroll_views.py` (`HRMPayrollPostAccrualView`, `HRMPayrollPostCostCenterReclassView`, `HRMPayrollPostDisbursementView`, `HRMPayrollReverseVoucherView`, `HRMPayrollBankAccountsView`, `HRMPayrollCashAccountsView`, `HRMPayrollChequeBooksView`, `HRMPayrollChequeLeavesView`, `HRMPayrollCostCentersView`, `HRMPayrollConfigStatusView`, `HRMPayrollRunVouchersView`, `HRMPayrollCostCenterCoverageView`)
> - `accounting/payroll_accounting/` (`PayrollAccountingConfig`, `payroll_accrual_posting_service`, `payroll_disbursement_posting_service`, `payroll_cost_center_reclass_service`, `posting_reversal_service`, `config_resolver`)
>
> **Downstream Consumers:** Day 10 (`accounting` — `payroll-accounting-config` [Arch F], Chart of Accounts, Journal Entries, Bank/Cash/Cheque ledgers & Statutory Financial Reports) and Day 20 (`dashboards` — HR & Finance Analytics)

---

## 1. Big Picture: What Day 9 Solves & How HRM Connects to the General Ledger

Day 9 is the **financial culmination of the entire HRM domain (Days 3–8)** and the **direct bridge into the ERP Accounting General Ledger (Day 10)**:

1. **Time-to-Gross-to-Net Engine (`service_payroll` Run & Tax Suite):** Pulls active employees (Day 4), attendance & overtime logs converted via `AttendancePayrollRule` (Day 5), leave/encashment/mess deductions (Day 6), salary structures/bonuses/investments (Day 7), and loan EMIs, salary advance recoveries, early/emergency payout offsets & offboarding exit cutoffs (Day 8) into a `PayrollRun` for a `PayPeriod`, applies `TaxBracket` / `EmployeeTax` / `TaxDetails` rules, and routes through `PayrollSignatoryLayer` / `PayrollSignatoryApprovalLayer`.
2. **Disbursement & Bank Advice Execution (`payroll-disbursement` + `bank-advice`):** Splits approved net pay into disbursable batches (Bank Transfer, Cheque, Cash), honors `PayrollRecordHold` holds and part-payment guards, generates printable/exportable `BankAdvice` files from `BankAdviceTemplate`, and tracks `PayrollRecordPayment` settlements.
3. **Service-Authenticated Payroll Accounting GL Bridge (`TCL-HRM-API` ↔ `TCL-NEXORA-ERP-API`):** Preflights `PayrollAccountingConfig`, cost-center coverage, ERP bank/cash accounts, and cheque books/leaves via HMAC service-signed endpoints in `sync_consumer/hrm_payroll_views.py`, then idempotently posts **Salary Accrual**, **Cost-Center Reclass**, **Salary Disbursement**, and **Voucher Reversals** into `JournalEntry` using deterministic `external_id` keys.

### View 1: Upstream Dependencies (Days 1–8) → Day 9 Payroll & Tax → Downstream ERP GL (Day 10)

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–8)                        │
  │  • Day 1–2: Auth JWT, RBAC Permissions & ERP Signatory Engine           │
  │  • Day 3–4: Company, Locations, Departments & Active Employee Dossiers  │
  │  • Day 5–6: Attendance, Overtime, Leave, Encashment & Mess Deductions   │
  │  • Day 7:   Salary Structures, Allowances, Deductions, Bonus, Tax Relief│
  │  • Day 8:   Loan EMIs, Advance Recoveries, Early/Emergency Payouts,     │
  │             Resignation/Termination Exit-Date Cutoffs                   │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │        DAY 9: PAYROLL PROCESSING, TAX, DISBURSEMENT & GL BRIDGE         │
  │                                                                         │
  │  [Setup & Governance]       [Run, Tax & Approval]   [Payout & GL Bridge]│
  │  • PayrollSettings +        • PayrollRun (+ Sim &   • PayrollDisburse-  │
  │    AttendancePayrollRule      Calculation Skips)      ment & Holds      │
  │  • PayPeriod (Generate/     • PayrollRecord &       • BankAdvice &      │
  │    Bulk Status)               LineItems / Overrides   Templates         │
  │  • PayrollGroup             • TaxBracket / Manual / • ERP GL Bridge:    │
  │  • PayrollSignatory           Summary                 Accrual / Reclass │
  │                             • PayrollApproval         / Disburse / Rev  │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │         DOWNSTREAM ERP ACCOUNTING & ANALYTICS (Days 10–11, 20)          │
  │  • Day 10: PayrollAccountingConfig (id: "-1"), JournalEntry Accrual &   │
  │            Disbursement Vouchers, COA Salary/Tax/Payable Ledgers        │
  │  • Day 11: Bank Accounts, Cheque Books/Leaves, Bank Reconciliation      │
  │  • Day 20: HR Payroll Cost & Executive Finance Dashboards               │
  └─────────────────────────────────────────────────────────────────────────┘
```

### View 2: Payroll Run, Disbursement & GL Posting Lifecycle

```text
  PayPeriod (Open) ──► PayrollRun (Draft / Simulated)
                             │
                             ▼ (calculate: Attendance + Leave + Salary + Tax + Loan/Advance + Skips)
                       Calculated (PayrollRecord & PayrollLineItem)
                             │
                             ▼ (submit to PayrollSignatoryApprovalLayer)
                       Pending Approval ──► Approved
                             │                 │
                             │                 ├──► [ERP GL Bridge] Post Salary Accrual
                             │                 │    (Idempotent JournalEntry via external_id)
                             ▼                 ▼
                       PayrollDisbursement (Excludes PayrollRecordHold; Part-Payment Guard)
                             ├──► Bank Transfer ──► BankAdvice Batch (BankAdviceTemplate)
                             ├──► Cheque        ──► ERP Cheque Book / Leaf Selection
                             └──► Cash          ──► ERP Cash Account
                                                        │
                                                        ▼
                                            [ERP GL Bridge] Post Disbursement Voucher
                                            (Reversible via HRMPayrollReverseVoucherView)
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Payroll Settings, Attendance Rules, Pay Periods, Payroll Groups & Signatory (`payroll-settings`, `pay-period`, `payroll-groups`, `payroll-signatory`)

**Business Problem Solved:** Establishes company-level payroll computation rules (including attendance-status pay multipliers), generates and manages fiscal `PayPeriod` cycles, groups employees into `PayrollGroup` batches, and configures multi-layer `PayrollSignatoryLayer` approval chains.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `PayrollSettings` (`models.py:21`), `AttendancePayrollRule` (`models.py:128`), `PayPeriod` (`models.py:311`), `PayrollGroup` (`models.py:379`), `PayrollGroupMember` (`models.py:410`), `PayrollSignatoryLayer` (`models.py:2978`).
  - Views: `PayrollSettingsViewSet` (`views/payroll/payroll_settings.py`), `AttendancePayrollRuleViewSet` (`views/payroll/attendance_payroll_rule.py`), `PayPeriodViewSet` (`views/payroll/pay_period.py`), `PayrollGroupViewSet` (`views/salary/payroll_group.py`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/payroll/`):**
  - `payroll-settings/`: General Settings + `Attendance Pay Rules` tab (with live preview). Tests: `payrollSettings.test.js`.
  - `pay-period/`: Arch A (`CrudListPage` + `[id]/page.jsx` period dashboard + Generate Periods & Bulk Status Update). Tests: `payPeriod.test.js`.
  - `payroll-groups/`: Arch B Modal Quick View (`fetch-all`, `create`, `update`, `delete`, member assignment). Tests: `payrollGroups.test.js`.
  - `payroll-signatory/`: Signatory layer configuration. Tests: `payrollSignatory.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Company-Scoped Settings & Cloning** | `PayrollSettings` enforces one active config per company; cloning copies frequency/currency/rules cleanly without mutating source company. |
| 2 | **Attendance Payroll Rule Multipliers** | `AttendancePayrollRule` maps attendance statuses to pay factors and previews day-rate impact before a `PayrollRun` is calculated. |
| 3 | **Pay Period Overlap & Bulk Status** | Generating or creating overlapping `PayPeriod` date ranges returns `400`; bulk status transitions respect open/closed/locked period rules. |

---

### Part 2 — Payroll Run Management, Approval & Record Management (`payroll-run-management`, `payroll-approval`, `payroll-record-management`)

**Business Problem Solved:** Executes monthly/periodic payroll calculations (with dry-run `PayrollRunSimulation`, `PayrollRunCalculationSkip` exclusions, and deduction waterfall ordering), routes runs through `payroll-approval`, and allows authorized HR/Finance users to inspect, hold, or adjust individual `PayrollRecord` sheets.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `PayrollRun` (`models.py:1983`), `PayrollRecordSystemGenerated` (`models.py:2084`), `PayrollRecord` (`models.py:2314`), `PayrollRecordHold` (`models.py:2711`), `PayrollLineItemSystemGenerated` (`models.py:2810`), `PayrollLineItem` (`models.py:2852`), `PayrollSignatoryApprovalLayer` (`models.py:3085`), `PayrollRecordLocationChange` (`models.py:3895`), `PayrollSyncIssue` (`models.py:4665`), `PayrollRunCalculationSkip` (`models.py:4741`), `PayrollRunSimulation` (`models.py:4782`), `PayrollRunSimulationRecord` (`models.py:4835`).
  - Views: `views/payroll/payroll_run.py`, `payroll_run_simulation.py`, `payroll_calculation_skip.py`, `payroll_record.py`, `payroll_sync_issue.py`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/payroll/`):**
  - `payroll-run-management/`: Arch A + `[id]/page.jsx` + `[id]/records/page.jsx` (pipeline strip, deduction waterfall, employee export selection, simulation & GL accrual status). Tests: `payrollRunManagement.test.js`, `deductionWaterfall.test.js`, `exportEmployeeSelection.test.js`.
  - `payroll-approval/`: Signatory approval queue and decision actions. Tests: `payrollApproval.test.js`.
  - `payroll-record-management/`: Runs grid + fullscreen employee payroll record sheet, holds, and adjustments. Tests: `payrollRecordManagement.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Deduction Waterfall & Net-Pay Floor** | Statutory tax, loan EMIs, salary advance recoveries, early/emergency payout offsets, and mess/other deductions apply in deterministic priority without producing unguarded negative net pay. |
| 2 | **Calculation Skips & Exit-Date Cutoff** | Employees in `PayrollRunCalculationSkip` or separated before period end (`employee/tasks.py`) are excluded or prorated accurately with audit reasons. |
| 3 | **Hold & Post-Approval Immutability** | Placing a `PayrollRecordHold` blocks disbursement of that record; approved/disbursed runs lock system-generated line items against silent edits. |

---

### Part 3 — Payroll Disbursement, Bank Advice, Templates & Reports (`payroll-disbursement`, `bank-advice`, `bank-advice-templates`, `payroll-reports`)

**Business Problem Solved:** Disburses approved net salaries via Bank Transfer, Cheque, or Cash (with Hold Register awareness and part-payment guards), generates bank-specific advice sheets (`BankAdvice` + `BankAdviceTemplate`), and provides statutory/management `payroll-reports`.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `PayrollDisbursementSettings` (`models.py:3961`), `PayrollRecordPayment` (`models.py:2635`), `BankAdviceTemplate` (`models.py:4092`), `BankAdvice` (`models.py:4170`), `BankAdviceLine` (`models.py:4298`).
  - Views: `views/payroll/payroll_disbursement.py`, `payment_method.py`, `bank_advice.py`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/payroll/`):**
  - `payroll-disbursement/`: Arch A + `[id]/page.jsx` (awaiting-payment KPI strip, cross-page employee selection, part-payment guard, Hold Register modal, cheque page sizing, bank advice attach/detach, ERP GL disbursement posting). Tests: `payrollDisbursement.test.js`.
  - `bank-advice/` & `bank-advice-templates/`: Advice batch lifecycle (`[id]/page.jsx`) and reusable bank template definitions. Tests: `bankAdvice.test.js`, `bankAdviceTemplates.test.js`.
  - `payroll-reports/`: Arch C `ReportHubPage` for payroll register, payslips, deductions, and statutory summaries. Tests: `payrollReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Awaiting-Payment Queue & Hold Register** | Disbursement queue filters to runs awaiting payment; held employees appear in the Hold Register and cannot be included in payout batches. |
| 2 | **Cross-Page Selection & Part-Payment Guard** | Selecting employees across paginated tables persists selections cleanly; part-payment guard prevents over-disbursing beyond remaining payable balance. |
| 3 | **Bank Advice Window & Cheque Pagination** | Creating/canceling a bank advice swaps windows cleanly, attaching/detaching updates the batch, and cheque printing renders exact page counts (`1` consolidated vs `N` per-employee). |

---

### Part 4 — Tax Management Hub (`tax-management`, `tax-brackets`, `manual-tax`, `tax-summary`)

**Business Problem Solved:** Configures progressive `TaxBracket` slabs, computes/overrides employee income tax (`EmployeeTax`, `TaxDetails`, `manual-tax`), and surfaces annual/monthly `tax-summary` projections and deductions.

- **Backend (`TCL-HRM-API/service_payroll/`):**
  - Models: `TaxBracket` (`models.py:781`), `EmployeeTax` (`models.py:815`), `TaxDetails` (`models.py:3198`).
  - Views: `views/tax/tax_viewset.py`, `views/tax_bracket/tax_bracket.py`, `views/tax_manual/tax_manual.py`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/payroll/`):**
  - `tax-management/`: Unified hub hosting `tax-summary`, `tax-brackets`, and `manual-tax` views. Tests: `taxManagement.test.js`, `taxBrackets.test.js`, `manualTax.test.js`, `taxSummary.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Progressive Tax Bracket Validation** | Overlapping or inverted slab bounds (`min_amount >= max_amount`) return `400` cleanly; slab order recalculates tax accurately. |
| 2 | **Manual Tax Override & Investment Rebate** | Manual tax overrides (`tax_manual`) and Day 7 investment tax rebates flow into `PayrollRun` tax deductions without double-counting. |

---

### Part 5 — Payroll Accounting GL Bridge (`TCL-HRM-API` ↔ `TCL-NEXORA-ERP-API/sync_consumer/hrm_payroll_views.py`)

**Business Problem Solved:** Bridges HRM payroll events into double-entry ERP `JournalEntry` vouchers idempotently, ensuring Finance never double-posts on network retries and gets actionable configuration errors before posting.

- **ERP Backend (`TCL-NEXORA-ERP-API/sync_consumer/hrm_payroll_views.py`):**
  - **Preflight & Lookups:** `HRMPayrollConfigStatusView`, `HRMPayrollCostCenterCoverageView`, `HRMPayrollBankAccountsView`, `HRMPayrollCashAccountsView`, `HRMPayrollChequeBooksView`, `HRMPayrollChequeLeavesView`, `HRMPayrollCostCentersView`, `HRMPayrollVoucherStatusView`, `HRMPayrollRunVouchersView`.
  - **GL Posting & Reversal:** `HRMPayrollPostAccrualView`, `HRMPayrollPostCostCenterReclassView`, `HRMPayrollPostDisbursementView`, `HRMPayrollReverseVoucherView` (plus loan/advance disbursement & opening-balance endpoints).
  - **Guidance (`TCL-HRM-SITE`):** `src/guidance/content/accounting/payroll-accounting.guide.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Idempotent Retry via `external_id`** | Re-sending an accrual or disbursement request after a timeout returns the existing `JournalEntry` rather than creating a duplicate voucher. |
| 2 | **Atomic Rollback & Verbatim Resolver Errors** | `with transaction.atomic()` wraps only the posting call; missing `PayrollAccountingConfig` accounts or unassigned employee cost centers return verbatim actionable `400` messages via `flatten_error`. |
| 3 | **Company Snapshot Resolution** | `_get_company` resolves `company_reference_id` (or `company_id`) against `CompanyModelSnapShot(reference_source='hrm')` or ERP UUID, failing clearly if company has not synced. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Payroll Core Suite (`tests/payroll-suite.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Settings, Pay Period & Groups** | Visit `/payroll/payroll-settings` (General & Attendance Pay Rules), `/payroll/pay-period` (list, create/generate modals, `[id]` dashboard), and `/payroll/payroll-groups`. | All settings, period generation, and group endpoints return `200`/`201`; zero nested `<form>` warnings. |
| **A2. Reports & Tax Management Hub** | Visit `/payroll/payroll-reports` and `/payroll/tax-management` (exercise Tax Summary, Tax Brackets, and Manual Tax tabs). | Report hub and all 3 tax tabs load cleanly with `200` responses. |
| **A3. Bank Advice, Disbursement, Records & Runs** | Visit `/payroll/bank-advice` (`[id]`), `/payroll/bank-advice-templates`, `/payroll/payroll-disbursement` (queue, Hold Register, `[id]`), `/payroll/payroll-record-management` (fullscreen sheet), and `/payroll/payroll-run-management` (pipeline strip, modals, `[id]`, `[id]/records`). | Zero uncaught page errors, zero 4xx/5xx API errors, zero React DOM/key warnings, and Dark Mode parity. |

### Suite B — Payroll Disbursement, Bank Advice & Cheque Workflows (`tests/payroll-disbursement*.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Queue, Tabs & Cross-Page Selection** | Run `tests/payroll-disbursement.spec.js` flows: verify KPI strip, awaiting-payment filter, workspace tabs, part-payment guard, cross-page selection, and navigation from Run/Records sheets. | Selection persists across pagination; part-payment guard blocks invalid amounts; navigation hands off run context cleanly. |
| **B2. Bank Advice & Cheque Page Sizing** | Run `tests/payroll-disbursement-advice.spec.js` (Create/Cancel swap, attach/detach draft) and `tests/payroll-disbursement-cheque.spec.js` (single consolidated vs N per-employee cheque pages). | Advice attach/detach updates batch immediately; cheque print layout matches `1` vs `N` pages. |

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 9 Frontend Unit Tests (all 17 payroll test files + Architecture/Menu Guards)
npx vitest run "src/app/(admin)/payroll" src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/payroll"

# 3. CodeRabbit CLI Review
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs (process env credentials only — never commit)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/payroll-suite.spec.js tests/payroll-disbursement.spec.js tests/payroll-disbursement-advice.spec.js tests/payroll-disbursement-cheque.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 9 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-09-payroll-tax-bridge.md` created from `20-DAY-PLAN.md` and mapped against `TCL-HRM-SITE`, `TCL-HRM-API`, and `TCL-NEXORA-ERP-API`.
- **Stage 2 (Backend + Frontend Deep Dive):** ✅ Verified Day 9 frontend routes/APIs (`15` payroll modules) and `service_payroll` / `sync_consumer/hrm_payroll_views.py` contracts against live tests and CodeRabbit diffs.
- **Stage 3 (Code Review & TDD Fixes — `src/__tests__/day09PayrollFixes.test.jsx`):** ✅ **11/11 passing** (RED verified before each fix → GREEN verified after):
  1. **Payroll Approval Error & Cache Semantics (`payroll-approval/page.jsx` — F1 + U4):** Rethrows transient/5xx/timeout errors instead of rendering misleading `404 - Approval Not Found` (shows 404 only on HTTP `404`/`403` or empty result), scopes `singleNotFoundId` to the active `singleApprovalId`, and replaces `ensureQueryData` with `fetchQuery` so post-mutation invalidation returns fresh rows.
  2. **Payroll Signatory Cache Semantics (`payroll-signatory/page.jsx` — U21):** Replaced `ensureQueryData` with `fetchQuery` so invalidation + refetch never returns stale signatory layers.
  3. **Summary Tab Save-Barrier & Abort Cancellation (`PayrollRunSummaryTab.jsx` — F2 + F2b):** Added mount `refetch({ cancelRefetch: true })` when `pendingSaveRef.current` is pending and checked `signal?.aborted` on every iteration inside `queryFn` so a cancelled fetch never consumes a newer save or lets pre-save totals overwrite a post-save visit.
  4. **Bank Advice Eligibility Cache Invalidation (`GenerateBankAdviceModal.jsx` — F3):** Invalidates `['bank-advice-eligible', payrollRun.id]` after successful `bankAdviceApi.generate` so reopening within 15s refetches fresh eligibility.
  5. **Cost Center Refetch Error Guard (`AssignCostCentersModal.jsx` — F4):** Checks `unassignedRes?.isError` in both `handleSubmit` and `handleRemoveAssignment`; avoids reading stale `data.count`, avoids auto-closing on unknown remaining count, and still invokes `onAssigned()` (no stale count) so parent coverage refreshes.
  6. **Disbursement Settings Dirty-Form Protection (`DisbursementSettingsCard.jsx` — F5):** Set `refetchOnWindowFocus: false`, switched `loading` from `isFetching` to `isLoading`, and preserved dirty edits across background refetches while resetting cleanly on company switch or save.
  7. **Verify Error Surfacing (`useRunEmployeeSelection.js` — U17):** Surfaces `payrollRunApi.verify` failures via `showToast(..., 'danger')` deduplicated by `errorUpdatedAt`.
  8. **Attendance Pay Rules Duplicate Filter Fix (`dropdownRegistry.js` + `payroll-settings/config/module.config.js`):** Registered `attendance_pay_rule_status` (`responseKey: 'status_choices'`, `label: 'Attendance Status'`, `placeholder: 'All Attendance Statuses'`, `queryParamKey: 'status'`) so Attendance Pay Rules no longer renders two `Status` dropdowns and actually maps `status_choices`.
  9. **Playwright E2E Spec Hardening (`tests/payroll-disbursement.spec.js`, `tests/payroll-suite.spec.js`):** Updated menu test for the `Payroll sub-navigation` topbar (with `href` assertion) and added `hrm_refresh` cookie persistence in `payroll-suite.spec.js` `afterAll`.
- **Stage 4 (Vitest, `tsc`, ESLint):** ✅ **20/20 test files, 307/307 tests passed** (17 payroll module tests + `day09PayrollFixes.test.jsx` [11/11] + `erpArchitectureGuard.test.js` [165/165] + `menuRegistryConsistency.test.js` [7/7]) · **0 TypeScript errors** · **0 ESLint warnings/errors**.
- **Secret Scan:** ✅ **Clean** (`0` real secret hits across `src/app/(admin)/payroll`, `src/__tests__/day09PayrollFixes.test.jsx`, and modified diffs; `52` regex matches in `dropdownRegistry.js` were verified to be benign `apiKey:` lookup property names outside our 8-line diff).
- **Stage 5 (CodeRabbit CLI Review):** ✅ **Baseline `--committed --base-commit 77d5dd46f --dir "src/app/(admin)/payroll"`:** 74/74 files reviewed (`0 critical`, `0 major`, `5 minor` confirmed + 22 unverified triaged down to 2 real fixes). **Recheck 1 `--uncommitted --include-untracked`:** 12 files reviewed (`0 critical`, `0 major`, `1 minor` caught in `PayrollRunSummaryTab.jsx`, fixed via TDD `F2b`). **Final Recheck `--uncommitted --include-untracked`:** 12 files reviewed, `status: review_completed`, **`0` confirmed findings remaining** (`0 critical`, `0 major`, `0 minor`).
- **Stage 6 (Playwright E2E — `Desktop-1920x1080`):** ✅ **19 passed, 2 expected skips, 0 failed** (`auth.setup` 1/1 · `payroll-disbursement.spec.js` 7/7 · `payroll-disbursement-advice.spec.js` 1/1 pass + 1 skip [`E2E_ALLOW_WRITES=1`] · `payroll-disbursement-cheque.spec.js` 1 skip [DB needs cheque book with ≥3 free leaves & ≥2 payable employees] · `payroll-suite.spec.js` 11/11 pass in `1.2m` after updating `visibleText`, `waitForURL` timeouts, `role="tab"` locators, and `afterAll` `hrm_refresh` cookie persistence) with **0 page errors, 0 React warnings, and 0 5xx API failures**. Live snapshot also confirmed distinct `Attendance Status` and `Status` filters render on `Attendance Pay Rules`.
- **Ship Status:** ✅ **Shipped / Ready** (Next: Day 10 — `Accounting` Part 1: Config, Payroll Bridge, COA, Vouchers)
