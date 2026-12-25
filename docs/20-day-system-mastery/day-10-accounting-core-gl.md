# Day 10 — Accounting Core & General Ledger (Config Hub, Payroll GL Bridge, COA, Voucher Types & Vouchers)

> **Date:** 2026-12-15 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 6 routes across 5 submodules under `src/app/(admin)/accounting/`):**
> - `accounting-configuration` (Arch E Mega-Hub: `SetupOverview`, `CurrencyTab`, `FxRateTab`, `FiscalYearTab`, `FiscalPeriodTab`, `AccountingConfigTab`, `CostCenterStep`, `SubLedgerPolicyStep`, `SubsidiaryEntityStep`, `TaxCodeStep`, `ModuleGLStep` [`AssetGLConfigPanel`, `ProcurementConfigPanel`, `TreasuryConfigForm`])
> - `payroll-accounting-config` (Arch F Company-Singleton Config: `PayrollReadinessBanner`, `ComponentAccountMapTab`, `usePayrollComponentCoverage`, `id: "-1"` sentinel aware)
> - `chart-of-accounts` (Arch G Tree: `AccountModal`, `useChartOfAccountsTableConfig`, `chart-of-accounts.css`, `coa_entity_type` required)
> - `voucher-type-management` (Arch B Master Data / Quick View: `JournalCustomFieldsEditor`, `detail.config.js`, `form.config.js`, `useVoucherTypeTableConfig`)
> - `voucher-management` (Arch D Multi-Line Document: `JournalEntryModal`, `useCompanyFormData`, `useVoucherTableConfig`, `voucherApi`, `voucherAttachmentApi`)
> - `voucher-details/[entryId]` (Arch D Detail View: `EntryInfoSection`, `JournalDetailsTab`, `LineRow`, `ReviseVoucherModal`, `VoucherAttachmentsSection`, `useJournalLinesTableConfig`)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/accounting/`):**
> - `payroll-accounting.guide.js`, `chart-of-accounts.guide.js`, `voucher-type-management.guide.js`, `voucher-management.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `accounting/models.py` (`Currency`, `FxRate`, `FiscalYear`, `FiscalPeriod`, `CompanyAccountingConfig`, `Account`, `AccountTemplate`, `TemplateAccount`, `Journal`, `JournalSequence`, `JournalEntry`, `JournalEntryDraftUpdateInfo`, `JournalEntrySubmittedBy`, `JournalLine`)
> - `accounting/payroll_accounting/models.py` (`PayrollComponentKind`, `PayrollAccountingConfig`, `PayrollComponentAccountMap`, `PayrollEmployeeCostCenter`, `HRMVoucherSourceLink`, `HRMVoucherDocumentLink`)
> - `accounting/journal/` (`posting_engine.py`, `serializers.py`)
> - `accounting/subsidiary_ledger_management/models.py`, `accounting/tax_management/models.py`, `accounting/configuration/`, `accounting/accounts/`, `accounting/voucher_attachments/`
> - `cost_center/models.py` (`CostCenterType`, `CostCenter`)
>
> **Intentional Backend Spellings/Contracts to Preserve (`20-DAY-PLAN.md` §2.4):**
> - `accouting_configuration_info`, `accounting_condigurations`, `coa_entity_type` required, `payroll-accounting-config` (`id: "-1"` sentinel)
>
> **Downstream Consumers:** Day 11 (`accounting/` Part 2: Payments, Receipts, Bank/Cash/Cheque, Electronic Banking, Bank Recon, Reports & GL Drill-Down), Day 13–14 (`procurement` & `inventory` automated GL postings), Day 16–17 (`sales` & `production` GL postings), Day 18–19 (`project` & Construction/WIP ledgers)

---

## 1. Big Picture: What Day 10 Solves & How Core GL Powers Every ERP Module

Day 10 builds the **double-entry Record-to-Report backbone** of Nexora ERP. No payment, receipt, payroll accrual, GRN, vendor bill, sales invoice, production receipt, or WIP journal can post to the ledger until Day 10's configuration, Chart of Accounts, and Journal/Voucher infrastructure are in place:

1. **Multi-Company Accounting Setup (`accounting-configuration` — Arch E Mega-Hub):** Centralizes currencies & FX rates (`Currency`, `FxRate`), fiscal calendars (`FiscalYear`, `FiscalPeriod`), company accounting defaults (`CompanyAccountingConfig`), cost centers (`CostCenterType`, `CostCenter`), sub-ledger policies & subsidiary entities (`subsidiary_ledger_management`), tax codes (`tax_management`), and cross-module GL defaults (`Asset`, `Procurement`, `Treasury`) with live readiness tracking (`SetupOverview` + `useSetupStatus`).
2. **HRM-to-ERP Payroll GL Bridge Config (`payroll-accounting-config` — Arch F):** Maps company payroll control accounts (`PayrollAccountingConfig`), individual HRM salary/allowance/deduction/bonus component mappings (`PayrollComponentAccountMap`, `usePayrollComponentCoverage`), and fallback employee cost centers (`PayrollEmployeeCostCenter`) so Day 9's HRM payroll accrual, disbursement, loan, and advance endpoints (`sync_consumer/hrm_payroll_views.py`) post balanced vouchers automatically via `HRMVoucherSourceLink` and `HRMVoucherDocumentLink`.
3. **Hierarchical Chart of Accounts (`chart-of-accounts` — Arch G Tree):** Manages the multi-level Assets / Liabilities / Equity / Income / Expense ledger tree (`Account`, `AccountTemplate`, `TemplateAccount`), enforcing entity classification (`coa_entity_type`), parent/child posting rules, and company-scoped templates.
4. **Voucher Types & Double-Entry Journal Vouchers (`voucher-type-management` + `voucher-management` + `voucher-details/[entryId]`):** Defines voucher series, numbering sequences, and custom fields (`Journal`, `JournalSequence`, `JournalCustomFieldsEditor`), then runs the balanced multi-line double-entry voucher lifecycle (`JournalEntry`, `JournalLine`, `posting_engine.py`, `JournalEntryDraftUpdateInfo`, `JournalEntrySubmittedBy`, `VoucherAttachmentsSection`, and `ReviseVoucherModal`).

### View 1: Upstream Dependencies → Day 10 Core GL → Downstream Consumers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │               UPSTREAM DEPENDENCIES (Days 1–9)                          │
  │  • Day 1–2: HRM JWT Bridge (hrm_bridge), ERP Signatory & Permissions    │
  │  • Day 3:   Synced CompanyModelSnapShot & Locations (business_company)  │
  │  • Day 9:   HRM Payroll Runs, Disbursements, Loans & Advances           │
  │             (sync_consumer/hrm_payroll_views.py)                        │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │          DAY 10: ACCOUNTING CORE & GENERAL LEDGER (ERP :4000)           │
  │                                                                         │
  │  [Setup Mega-Hub (Arch E)]    [GL Backbone (Arch G/F)]  [Vouchers (B/D)]│
  │  • Currency & FxRate          • Chart of Accounts Tree  • Voucher Types │
  │  • FiscalYear & FiscalPeriod    (Account & Templates)     & Sequences   │
  │  • CompanyAccountingConfig    • PayrollAccountingConfig • JournalEntry  │
  │  • CostCenterType/CostCenter    (id:"-1" sentinel,        & JournalLine │
  │  • SubLedger / Subsidiary /     Component Map,          • Attachments & │
  │    TaxCode / Module GL          Readiness Banner)         Revise Flow   │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 11: Treasury │      │ Days 13–17: Ops  │      │ Day 18–20: Projects │
  │ • Payments &     │      │ • P2P, GRN, Bill │      │ • WIP / IPC / RevRec│
  │   Receipts       │      │ • O2C, AR, Inv   │      │ • Trial Balance,    │
  │ • Bank/Cheque    │      │ • Production     │      │   P&L, Balance Sheet│
  │ • GL Drill-Down  │      │   WIP & Costing  │      │ • Exec Dashboards   │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Double-Entry Voucher Lifecycle (`accounting/journal/posting_engine.py`)

```text
  Journal (Voucher Type + JournalSequence) + Open FiscalPeriod + Posting Accounts (COA)
                                      │
                                      ▼
                          JournalEntry (Draft)
                    (JournalLine[] — Total DR == Total CR)
                                      │
                ┌─────────────────────┼─────────────────────┐
                ▼                     ▼                     ▼
      Edit / Attachments      Submit / Signatory       Delete Draft
    (JournalEntryDraftUpdate) (JournalEntrySubmittedBy)
                                      │
                                      ▼
                         Posted to General Ledger
                 (Immutable; Cost Center & Subledger Tagged)
                                      │
                         ┌────────────┴────────────┐
                         ▼                         ▼
               Revise / Reversal Entry     GL Reports & Drill-Down
              (ReviseVoucherModal /        (Day 11 Trial Balance,
               posting_reversal_service)    General Ledger [accountId])
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Accounting Configuration Mega-Hub (`accounting-configuration` — Arch E)

**Business Problem Solved:** Gives Finance a single guided setup workspace for every company-level prerequisite before accounting transactions can be posted, surfacing incomplete steps visually in `SetupOverview` via `useSetupStatus`.

- **ERP Backend (`TCL-NEXORA-ERP-API`):**
  - Models: `Currency` (`accounting/models.py:18`), `FxRate` (`models.py:38`), `FiscalYear` (`models.py:58`), `FiscalPeriod` (`models.py:144`), `CompanyAccountingConfig` (`models.py:244`), `CostCenterType` (`cost_center/models.py:9`), `CostCenter` (`cost_center/models.py:23`), plus `accounting/subsidiary_ledger_management/models.py` and `accounting/tax_management/models.py`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/accounting-configuration/`):**
  - Arch E Workspace Hub (`page.jsx`, `config/steps.jsx`, `hooks/useSetupStatus.js`).
  - Steps/Tabs: `SetupOverview`, `CurrencyTab`, `FxRateTab`, `FiscalYearTab`, `FiscalPeriodTab`, `AccountingConfigTab`, `CostCenterStep`, `SubLedgerPolicyStep`, `SubsidiaryEntityStep`, `TaxCodeStep`, `ModuleGLStep` (`AssetGLConfigPanel`, `ProcurementConfigPanel`, `TreasuryConfigForm`).
  - Tests: `accountingConfigurationHub.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Company Scoping & Intentional Contract Spellings** | Every tab scopes strictly to the active company; API adapters preserve backend keys `accouting_configuration_info` and `accounting_condigurations` without renaming. |
| 2 | **Fiscal Year & Period Overlap / Lock** | Creating overlapping `FiscalYear` or `FiscalPeriod` ranges returns `400`; closed/locked periods reject new journal postings cleanly. |
| 3 | **Setup Overview Readiness Sync** | Completing any prerequisite step (currency, fiscal year, config, cost center, tax code, module GL) updates `useSetupStatus` progress accurately. |
| 4 | **Multi-Currency FX Rate Bounds** | `FxRate` validates positive exchange rates, effective dates, and currency pair uniqueness per company. |

---

### Part 2 — Payroll Accounting Configuration (`payroll-accounting-config` — Arch F)

**Business Problem Solved:** Wires Day 9 HRM payroll runs, disbursements, loans, and advances to ERP General Ledger accounts and tracks unmapped payroll components before posting fails at month-end.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/payroll_accounting/models.py`):**
  - Models: `PayrollComponentKind` (`:39`), `PayrollAccountingConfig` (`:62`), `PayrollComponentAccountMap` (`:286`), `PayrollEmployeeCostCenter` (`:357`), `HRMVoucherSourceLink` (`:440`), `HRMVoucherDocumentLink` (`:534`).
  - Consumed by `sync_consumer/hrm_payroll_views.py` (`HRMPayrollConfigStatusView`, `HRMPayrollPostAccrualView`, `HRMPayrollPostDisbursementView`, `HRMPayrollPostCostCenterReclassView`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/payroll-accounting-config/`):**
  - Arch F (`CrudConfigPage` + `useCompanySolver`): `PayrollReadinessBanner`, `ComponentAccountMapTab`, `usePayrollComponentCoverage`, `payrollAccountingConfigApi.js`, `payrollMapApi.js`.
  - Guidance: `payroll-accounting.guide.js`. Tests: `payrollAccountingConfig.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **`id: "-1"` Sentinel Handling** | Unconfigured companies return the backend sentinel `id: "-1"`; Arch F displays the initialization/sentinel warning alert cleanly instead of issuing a `PATCH /-1/` request. |
| 2 | **Component Account Coverage Gate** | `usePayrollComponentCoverage` flags unmapped HRM salary/allowance/deduction/bonus components in `PayrollReadinessBanner` before a run attempts to post. |
| 3 | **Company Accounting Config Prerequisite** | Blocks GL account pickers cleanly when the company's base accounting configuration or COA has not been initialized yet. |

---

### Part 3 — Chart of Accounts Tree (`chart-of-accounts` — Arch G)

**Business Problem Solved:** Provides a hierarchical, lazy/expandable tree of posting and group GL accounts per company, supporting template seeding and enforcing `coa_entity_type` classification.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/models.py`):**
  - Models: `Account` (`:416`), `AccountTemplate` (`:965`), `TemplateAccount` (`:1004`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/chart-of-accounts/`):**
  - Arch G (`CrudTreeListPage` / `CrudTreeTable` + `useChartOfAccountsTableConfig`, `AccountModal`, `detail.config.js`, `form.config.js`, `accountApi.js`, `chart-of-accounts.css`).
  - Guidance: `chart-of-accounts.guide.js`. Tests: `src/__tests__/phase42ArchGRollout.test.jsx`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Required `coa_entity_type` Contract** | Creating or updating an `Account` sends `coa_entity_type` as required by the backend; missing or invalid values map server errors cleanly into form fields. |
| 2 | **Group vs Posting Account Rules** | Only leaf/posting accounts allow direct `JournalLine` postings; group/header accounts aggregate children cleanly without circular parent links. |
| 3 | **Template Seeding & Delete Protection** | Accounts referenced by posted `JournalLine` rows or `PayrollAccountingConfig` cannot be deleted (`400` surfaced clearly). |

---

### Part 4 — Voucher Type Management (`voucher-type-management` — Arch B)

**Business Problem Solved:** Configures company voucher/journal types (e.g., Journal, Payment, Receipt, Contra, Payroll), automatic numbering sequences, and dynamic custom fields used by `voucher-management`.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/models.py`):**
  - Models: `Journal` (`:1067`), `JournalSequence` (`:1146`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/voucher-type-management/`):**
  - Arch B (`CrudListPage (isNavigation=false)` + modal quick view, `JournalCustomFieldsEditor`, `detail.config.js`, `form.config.js`, `useVoucherTypeTableConfig`, `voucherTypeApi.js`).
  - Guidance: `voucher-type-management.guide.js`. Tests: `voucherType.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Sequence Uniqueness & Prefix Rules** | `JournalSequence` prefixes and fiscal-year sequence formats validate uniqueness per company/journal without duplicate voucher numbers. |
| 2 | **Custom Fields Editor** | `JournalCustomFieldsEditor` adds/reorders/removes custom field schemas cleanly and preserves types in saved payloads. |
| 3 | **In-Use Journal Protection** | Deleting a `Journal` with posted `JournalEntry` rows returns `400` cleanly. |

---

### Part 5 — Voucher Management & Voucher Details (`voucher-management`, `voucher-details/[entryId]` — Arch D)

**Business Problem Solved:** Enables double-entry multi-line journal voucher entry, draft editing, supporting document attachments, submission/posting via `posting_engine.py`, and controlled revisions/reversals with exact BigInt fixed-point totals (`erpMoney`).

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/`):**
  - Models: `JournalEntry` (`models.py:1222`), `JournalEntryDraftUpdateInfo` (`:1312`), `JournalEntrySubmittedBy` (`:1347`), `JournalLine` (`:1383`), plus `accounting/voucher_attachments/`.
  - Posting Engine: `accounting/journal/posting_engine.py`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/`):**
  - `voucher-management/`: Arch D (`page.jsx`, `JournalEntryModal`, `useCompanyFormData`, `useVoucherTableConfig`, `helper.js`, `voucherApi.js`, `voucherAttachmentApi.js`). Guidance: `voucher-management.guide.js`.
  - `voucher-details/[entryId]/`: Arch D Detail View (`EntryInfoSection`, `JournalDetailsTab`, `LineRow`, `ReviseVoucherModal`, `VoucherAttachmentsSection`, `useJournalLinesTableConfig`).
  - Contract & Schema Tests: `accountingPr6a/6b/6cContracts.test.js`, `accountingPr6a/6b/6cSchemasAndPages.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Balanced Double-Entry Invariant (`erpMoney`)** | Total Debit must equal Total Credit using fixed-point BigInt math (zero floating-point `0.0000001` drift); unbalanced drafts cannot submit/post. |
| 2 | **Open Fiscal Period & Cost Center Rules** | Posting date inside a closed/locked `FiscalPeriod`, or missing required cost center / sub-ledger entity, returns verbatim `400` error mapped cleanly to form fields or toast. |
| 3 | **Draft vs Posted Immutability & Revision Flow** | Draft vouchers allow line edits and attachment uploads; posted vouchers are immutable and corrections go through `ReviseVoucherModal` / reversal entries. |
| 4 | **Attachment Upload & Cleanup** | `VoucherAttachmentsSection` uploads, previews/downloads, and deletes attachments cleanly with proper error handling and cache invalidation. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Accounting Core GL Smoke Flows (Target for New Playwright E2E Spec `tests/accounting-core-gl.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Accounting Configuration Mega-Hub** | Visit `/accounting/accounting-configuration` → inspect `SetupOverview`, switch through Currency, FX Rate, Fiscal Year, Fiscal Period, Accounting Config, Cost Centers, Sub-Ledger, Subsidiary Entity, Tax Code, and Module GL tabs. | All tabs load with `200` responses, company switch scopes data cleanly, and backend keys (`accouting_configuration_info`, `accounting_condigurations`) remain intact. |
| **A2. Payroll Accounting Config (Arch F)** | Visit `/accounting/payroll-accounting-config` → verify unconfigured sentinel (`id: "-1"`) banner vs configured GL account form + `ComponentAccountMapTab` coverage banner. | Zero `PATCH /-1/` calls; `PayrollReadinessBanner` reflects real component coverage accurately. |
| **A3. Chart of Accounts Tree (Arch G)** | Visit `/accounting/chart-of-accounts` → expand/collapse nodes, search accounts, open Create Account modal and verify `coa_entity_type` validation. | Tree renders cleanly with zero React key/DOM warnings; `coa_entity_type` is sent and validated. |
| **A4. Voucher Types & Vouchers (Arch B / D)** | Visit `/accounting/voucher-type-management` (list + modal + custom fields editor), `/accounting/voucher-management` (list + `JournalEntryModal` DR/CR balance check), and drill into `/accounting/voucher-details/[entryId]` (lines, attachments, revise button visibility). | Balanced DR/CR validated with `erpMoney`; zero 5xx/uncaught errors; Dark Mode & responsive layout pass. |

### Suite B — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 10 Frontend Unit Tests (accounting + Arch G rollout + Architecture/Menu Guards)
npx vitest run "src/app/(admin)/accounting/accounting-configuration" "src/app/(admin)/accounting/payroll-accounting-config" "src/app/(admin)/accounting/voucher-type-management" "src/app/(admin)/accounting/_shared" src/__tests__/phase42ArchGRollout.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/accounting/accounting-configuration" --dir "src/app/(admin)/accounting/payroll-accounting-config" --dir "src/app/(admin)/accounting/chart-of-accounts" --dir "src/app/(admin)/accounting/voucher-type-management" --dir "src/app/(admin)/accounting/voucher-management" --dir "src/app/(admin)/accounting/voucher-details"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit review --usage`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (once `tests/accounting-core-gl.spec.js` is added; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/accounting-core-gl.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 10 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-10-accounting-core-gl.md` created from `20-DAY-PLAN.md` and mapped against `TCL-HRM-SITE` and `TCL-NEXORA-ERP-API`.
- **Stage 2 (Backend + Frontend Deep Dive):** ✅ Verified Day 10 frontend routes/configs (`accounting-configuration`, `payroll-accounting-config`, `chart-of-accounts`, `voucher-type-management`, `voucher-management`, `voucher-details/[entryId]`) and ERP models/contracts.
- **Stage 3 (Code Review & TDD Fixes — `src/__tests__/day10AccountingCoreFixes.test.jsx`):** ✅ **9/9 passing** (RED verified before each fix → GREEN verified after):
  1. **Cross-Company `keepPreviousData` Isolation (`normalize.js`, `CurrencyTab.jsx`, `FiscalPeriodTab.jsx`, `FiscalYearTab.jsx`, `FxRateTab.jsx`, `SubLedgerPolicyStep.jsx`, `SubsidiaryEntityStep.jsx` — F1 + F4 `major`):** Added `keepSameCompanyData(companyId)` so switching to an uncached company never exposes or edits/deletes the previous company's rows while preserving same-company pagination.
  2. **Non-Cached Lookup Failure (`AccountingConfigModal.jsx` — F2 `minor`):** Removed the silent catch that returned `{ currencies: [], entityTypes: [] }` (which TanStack Query cached as a successful empty result for 5 minutes) and set `retry: false`.
  3. **Displayed-Page Pagination Links (`SubsidiaryEntityStep.jsx` — F3 `minor`):** Derived `previousPage`/`nextPage` from `Number(entitiesRes?.pagination?.current_page) || 1` instead of requested `page` so `keepPreviousData` never skips pages or concatenates string page numbers.
  4. **Voucher Form Background Refetch Guard (`useCompanyFormData.js` — F10 `minor`):** Switched `companyLoading`/`coaLoading` from `isFetching` to `isLoading` and set `refetchOnWindowFocus: false` so tab switches never disable Voucher Type / Period dropdowns or Submit.
  5. **Bonus Day 11 Confirmed Fixes Caught in Same Accounting Review (`BankAccountModal.jsx`, `AccountDetailsModal.jsx`, `AllocationModal.jsx`, `ReceiptModal.jsx` — F5 `major`, F6–F9 `minor`):** Fixed `toArray(...).catch?.()` discarding every bank branch and let branch lookup failures reject cleanly (`retry: false`); cleared stale GL balances on failed balance refresh; replaced inline `initialAllocations = []` with `EMPTY_ALLOCATIONS` (preventing an infinite render loop), kept the table mounted via `isLoading`, and disabled `Apply` during `isFetching` (`refreshing`); restored `bankAccounts` prop fallback while preferring fresh non-empty lookup results.
- **Stage 4 (Vitest, `tsc`, ESLint):** ✅ **16/16 test files, 438/438 tests passed** (all accounting suites + `day10AccountingCoreFixes.test.jsx` [9/9] + `phase42ArchGRollout.test.jsx` [6/6] + `erpArchitectureGuard.test.js` [165/165] + `menuRegistryConsistency.test.js` [7/7]) · **0 TypeScript errors** · **0 ESLint warnings/errors**.
- **Secret Scan:** ✅ **Clean** (`0` hits across all 79 changed accounting files and 13 uncommitted accounting diffs).
- **Stage 5 (CodeRabbit CLI Review):** ✅ **Baseline `--committed --base-commit 77d5dd46f --dir "src/app/(admin)/accounting"`:** 79/79 files reviewed (`3 major`, `7 minor` confirmed + 22 unverified). **Recheck `--uncommitted --dir "src/app/(admin)/accounting"`:** 13 modified files reviewed (`status: review_completed`): **`0` confirmed findings on all 8 Day 10 Core GL files**; 2 `minor` findings caught on bonus Day 11 modals (`BankAccountModal.jsx` & `AllocationModal.jsx`) plus 1 numeric coercion hardening (`SubsidiaryEntityStep.jsx`) — all 3 fixed and verified via Vitest/`tsc`/`next lint`.
- **Stage 6 (Playwright E2E — `Desktop-1920x1080`):** ✅ **7/7 passed** in [accounting-core-gl.spec.js](../../tests/accounting-core-gl.spec.js) (`Accounting Configuration Mega-Hub`, `Payroll Accounting Config`, `Chart of Accounts Tree`, `Voucher Type Management`, `Voucher Management`, `Dark mode & responsive checks`, `Strict Hygiene Gate`) with **0 page errors, 0 React warnings, 0 5xx API failures, and 0 `PATCH /-1/` sentinel requests**. Live E2E also caught & fixed a **repo-wide P0 infinite request loop** in `src/core/hooks/useCompanySolver.js` (`71` duplicate `account/utils/?static=true` calls in 8s on `/accounting/chart-of-accounts` when callers pass inline `utilsApi: () => ...`, dropping load from a 60s timeout to **`2.2s`**; verified via RED→GREEN TDD in `src/__tests__/useCompanySolver.test.jsx` [9/9 pass], `erpArchitectureGuard.test.js` [165/165 pass], `tsc` `0`, ESLint `0` warnings/errors).
- **Stage 7 (Commit `5f5a4a955` Follow-Up CodeRabbit, TDD & Live E2E Verification — 2026-12-20):**
  - **CodeRabbit Committed Review (`37e4b44cf..5f5a4a955`, 29/29 files, `status: review_completed`):** Caught **1 `major` + 4 `minor`** confirmed findings (plus 5 unverified: 4 refuted against current code/backend contracts; 1 latent Playwright `.or(...)` strict-mode risk hardened via trailing `.first()`):
    1. `CrudWorkspaceHub.jsx` (`major`): kept single-company selector visible when `isClearable` is set or when manual selection is required (`!companyId && !autoSelectsSingle`).
    2. `useCompanySolver.js` (`minor`): removed stale `applyResolvedFromList(list)` call inside `.then()` so effect A resolves fetched companies using the latest `autoSelectFirst`/`autoSelectSingle` options.
    3. `day10AccountingCoreFixes.test.jsx` (`minor`): replaced F3 source-regex assertion with a rendered `<SubsidiaryEntityStep />` test asserting numeric `currentPage: 2`, `previousPage: 1`, `nextPage: 3` from string `'2'` while page 3 is pending and `3/2/4` after resolve.
    4. `tests/accounting-core-gl.spec.js` (`minor`): replaced narrow regex console filter with an explicit benign allowlist (global shell logo aspect-ratio warning + `[PERF WARN] Slow page|API`) so all other console errors/warnings (incl. 404s and uncontrolled→controlled warnings) fail the hygiene gate; moved `.first()` outside `.or(...)` unions.
    5. `tests/payroll-suite.spec.js` (`minor`): asserted `aria-selected="true"`, `tabpanel`, `Tax Brackets List`, and `Manual Tax List` after tab clicks, and recorded `test.info()` annotation when create buttons are hidden for view-only roles.
  - **Bonus Live 404 Fix Caught by Expanded Hygiene Gate (`payrollMapApi.js`):** Switching off the narrow console filter exposed two real `404` responses on `/accounting/payroll-accounting-config` (`allowance-types/fetch-by-company/` and `deduction-types/fetch-by-company/` do not exist in HRM `service_payroll/urls.py:106,119`). Updated `hrmComponentCatalogueApi` to call `fetch-all/` with `{ company_id, is_active: 'true', page_size: 200 }` and updated `accountingPr6aContracts.test.js` via RED→GREEN TDD.
  - **CodeRabbit Uncommitted Recheck (9/9 modified files, `status: review_completed`):** **`0` confirmed findings** (`2` unverified triaged: `CrudWorkspaceHub.jsx:786` clear persistence refuted via `userChangedRef.current = true` at `useCompanySolver.js:266`; `payrollMapApi.js:40,47` `page_size: 200` cap noted for companies with >200 active allowance/deduction types).
  - **Automated Verification Totals:** Vitest **18/18 files, 463/463 tests passed** (`crudWorkspaceHub` 15/15, `useCompanySolver` 10/10, `day10AccountingCoreFixes` 9/9, `accountingPr6aContracts` 50/50, `erpArchitectureGuard` 165/165 standalone) · `tsc --noEmit` **`0` errors** · `next lint` **`0` warnings/errors** · Secret scan **clean** (`0` hits) · Playwright `Desktop-1920x1080`: `accounting-core-gl.spec.js` **8/8 passed** (1 setup + 7 smoke tests, 35.4s, **0 page errors, 0 console errors/404s, 0 React warnings, 0 5xx API failures, 0 `PATCH /-1/`**) + `payroll-suite.spec.js` `Tax Management hub` **2/2 passed** (12.2s).
- **Ship Status:** ✅ **Shipped / Ready** (Next: Day 11 — `Accounting` Part 2: Payments, Receipts, Bank, Recon, Cheques, Reports)
