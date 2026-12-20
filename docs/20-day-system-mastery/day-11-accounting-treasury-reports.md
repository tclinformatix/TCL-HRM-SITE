# Day 11 — Accounting Part 2: Treasury, Payments, Receipts, Banking, Cheques & Financial Reports

> **Date:** 2026-12-20 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 11 routes across 8 submodules under `src/app/(admin)/accounting/`):**
> - `payment-management` & `payment-management/[paymentId]` (Arch D Multi-Line Document & Detail View: `PaymentModal`, `AllocationModal`, `PaymentDetail`, `BillWaterfall`, `PaymentTrace`, `VendorSettlementPanel`, `usePaymentTableConfig`, `paymentApi`)
> - `receipt-management` & `receipt-management/[receiptId]` (Arch D Maker-Checker Lifecycle: `ReceiptModal`, `ReceiptDetail`, `useReceiptTableConfig`, `receiptApi`)
> - `bank-management` (Arch E Workspace Hub: `BankTab`, `BankAccountTab`, `BankFilters`, `AssetAccountPicker`, `QuickAccountForm`, `BankModal`, `BankAccountModal`, `BranchesModal`, `AccountDetailsModal`, `ChangeStatusModal`, `bankApi`)
> - `bank-reconciliation` (Arch E Workspace Hub: `StatementTableSection`, `ReconciliationTableSection`, `ManualReconcileSection`, `ImportStatementModal`, `StatementDetailModal`, `useReconciliationLookups`, `reconciliationApi`)
> - `cheque-management` (Arch E Workspace Hub: `ChequeTableSection`, `ChequeBookTableSection`, `DepositSlipTableSection`, `PrintTemplatesTab`, `ChequePreview`, `ChequeModal`, `ChequeBookModal`, `ChequeDetailModal`, `ChequeLeavesModal`, `ChequePrintModal`, `ChequeReprintModal`, `ChequeTemplateModal`, `DepositChoiceModal`, `DepositSlipModal`, `DepositSlipChequesModal`, `chequeApi`, `chequePrintApi`)
> - `cash-management` (Arch B Master/Tag List: `cashApi`, `form.config.js`, `detail.config.js`, `useTableConfig`)
> - `electronic-banking` (Arch B EFT Lifecycle: `EftReleasedPaymentsField`, `eftApi`, `form.config.js`, `detail.config.js`, `useTableConfig`)
> - `accounting-reports` & `accounting-reports/general-ledger/[accountId]` (Arch C Report Hub & GL Drill-Down: `ReportFilters`, `TrialBalanceTable`, `AccountMovementTab`, `LedgerTab`, `LedgerTable`, `useReportData`, `accountingReportApi`, `reportApi`)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/accounting/`):**
> - `payment-management.guide.js`, `receipt-management.guide.js`, `bank-management.guide.js`, `bank-reconciliation.guide.js`, `cheque-management.guide.js`, `cash-management.guide.js`, `electronic-banking.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `accounting/payment_management/models.py` (`PaymentType`, `PaymentMethod`, `PaymentStatus`, `Payment`, `PaymentAllocation`, `PaymentBatch`, `PaymentBatchItem`, `PaymentStatusHistory`)
> - `accounting/receipt_management/models.py` (`ReceiptType`, `ReceiptMethod`, `ReceiptStatus`, `Receipt`, `ReceiptAllocation`, `ReceiptStatusHistory`)
> - `accounting/bank_management/models.py` (`BankStatus`, `BankAccountStatus`, `Bank`, `BankBranch`, `BankAccount`, `BankAccountStatusHistory`, `TreasuryAccountingConfig`, `BankTransaction`, `BankTransferPair`, `BankTransactionStatusHistory`)
> - `accounting/bank_reconciliation/models.py` (`StatementFormat`, `StatementStatus`, `LineMatchStatus`, `ReconciliationStatus`, `MatchType`, `BankStatement`, `BankStatementLine`, `Reconciliation`, `ReconciliationMatch`, `ReconciledLine`)
> - `accounting/cheque_management/models.py` (`ChequeDirection`, `ChequeStatus`, `BounceReason`, `ChequeBookStatus`, `ChequeBook`, `ChequeLeafStatus`, `ChequeLeaf`, `Cheque`, `ChequeCostAllocation`, `ChequeStatusHistory`, `DepositSlip`, `DepositSlipItem`, `ChequePrintTemplate`, `ChequePrintLog`)
> - `accounting/cash_management/models.py` (`RestrictedCashTag`, `CashPositionSnapshot`)
> - `accounting/electronic_banking/models.py` (`EFTChannel`, `EFTFileFormat`, `EFTStatus`, `EFTInstruction`, `EFTInstructionItem`)
> - `accounting/reports/` (`catalogue`, `trial_balance`, `income_statement`, `pl_comparative`, `balance_sheet`, `cash_flow_statement`, `equity_changes`, `financial_ratios`, `general_ledger`, `accounting_movement`, `ap_aging`, `gr_ir`, `tax_register`, `voucher_register`, `journal_line_register`, `voucher_pipeline`, `voucher_reversal`, `voucher_sequence_audit`, `bank_treasury`) + `report_engine/` (`renderer.py`, `excel_export_utils.py`, `pdf_export_utils.py`, `charts.py`)
>
> **Downstream Consumers:** Day 14 (`vendor-bill` & `vendor-adjustment` AP settlements), Day 16 (`sales-management` `Collections` & AR receipts), Day 19 (`planning-forecasting` construction IPC/RA billings & collections), Day 20 (Executive Financial Dashboards & 4 Cross-Module Golden Paths)

---

## 1. Big Picture: What Day 11 Solves & How Treasury Closes the Record-to-Report Loop

Day 10 built the General Ledger skeleton (COA, Fiscal Calendar, Tax/Sub-ledger rules, and Double-Entry Vouchers). **Day 11 operationalizes every real cash movement and financial statement** built on top of Day 10:

1. **Outbound & Inbound Cash Execution (`payment-management`, `receipt-management` — Arch D):** Runs maker-checker controlled AP disbursements (`Payment`, `PaymentAllocation`, FIFO `BillWaterfall`, `PaymentTrace`, `VendorSettlementPanel`) and AR/miscellaneous inflows (`Receipt`, `ReceiptAllocation`, `submit → approve → post → reverse`), automatically posting balanced vouchers to the General Ledger.
2. **Bank Accounts, Cash Restrictions & Electronic Banking (`bank-management`, `cash-management`, `electronic-banking` — Arch E / B):** Maintains the master registry of Banks, Branches, and GL-linked Asset Bank Accounts (`Bank`, `BankBranch`, `BankAccount`, `AssetAccountPicker`, `QuickAccountForm`), enforces ring-fenced cash tags (`RestrictedCashTag`, `CashPositionSnapshot`), and packages approved/released payments into bank EFT files (`EFTInstruction`: `GENERATED → TRANSMITTED → ACKED → SETTLED / REJECTED`).
3. **Cheque Lifecycle & Calibration (`cheque-management` — Arch E):** Tracks physical cheque books and individual leaves (`ChequeBook`, `ChequeLeaf`), issued & received cheques (`Cheque`, PDC register, bounce/clear workflows), bank deposit slips (`DepositSlip`, `DepositSlipItem`), and pixel-accurate cheque print templates (`ChequePrintTemplate`, `ChequePreview`, `ChequePrintLog`).
4. **Bank Statement Import & Reconciliation (`bank-reconciliation` — Arch E):** Imports CSV/Excel/MT940/CAMT.053/OFX bank statements (`BankStatement`, `BankStatementLine`), auto-matches and manually reconciles statement lines against GL/bank transactions (`Reconciliation`, `ReconciliationMatch`, `ReconciledLine`).
5. **Financial Reporting & GL Drill-Down (`accounting-reports`, `general-ledger/[accountId]` — Arch C):** Surfaces the complete financial statement suite (`Trial Balance`, `Income Statement`, `Comparative P&L`, `Balance Sheet`, `Cash Flow`, `Equity Changes`, `Financial Ratios`, `AP Aging`, `GR/IR`, `Tax Register`, `Bank & Treasury`, `Voucher Audit Registers`) with PDF/Excel exports via `report_engine` and click-through GL account movement drill-down (`general-ledger/[accountId]`).

### View 1: Day 10 Core GL → Day 11 Treasury & Reports → Downstream ERP

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                     UPSTREAM (Day 10 Core GL)                           │
  │  • CompanyAccountingConfig, Open FiscalPeriods, Currencies & FX Rates   │
  │  • Chart of Accounts (ASSET Bank/Cash, AP/AR Control, Expense/Income)   │
  │  • Journals, Sub-Ledger Policies, Subsidiary Entities, Treasury GL Cfg  │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │          DAY 11: TREASURY, BANKING, CHEQUES & FINANCIAL REPORTS         │
  │                                                                         │
  │  [Cash Flows (Arch D)]    [Banking & Cheques (E/B)]   [Reports (Arch C)]│
  │  • Payments & FIFO Alloc  • Bank/Branch/Account Hub   • Report Catalogue│
  │  • Receipts Maker-Checker • Cheque Books, PDC, Print  • Trial Balance & │
  │    (Draft→Submit→Approve  • Cash Restrictions & EFT     P&L / BS / CF   │
  │     →Post / Reject / Rev) • Bank Statement Recon      • GL [accountId]  │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 14: P2P AP   │      │ Day 16: O2C AR   │      │ Day 20: Release     │
  │ • Vendor Bills   │      │ • Collections &  │      │ • Accounting & CFO  │
  │ • Settlements    │      │   Customer Aging │      │   Dashboards        │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Maker-Checker Treasury Lifecycle (`Payment` / `Receipt` / `EFT` / `Cheque`)

```text
  Draft (editable; allocations validated via erpMoney BigInt math)
    │
    ▼  submit()
  Pending Approval  ─── reject(reason) ───► Rejected
    │
    ▼  approve()  (Maker != Checker enforced on backend)
  Approved  ──► [EFT: Generated → Transmitted → Acked → Settled]
            ──► [Cheque: Issued/Received → Deposited → Cleared / Bounced]
    │
    ▼  post()
  Posted to General Ledger (immutable JournalEntry + BankTransaction)
    │
    ├──► reverse(reversal_date, reason) ──► Reversal JournalEntry
    └──► Reconciled against BankStatementLine (bank-reconciliation)
         & visible in Trial Balance → General Ledger [accountId]
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Payment Management (`payment-management`, `payment-management/[paymentId]` — Arch D)

**Business Problem Solved:** Controls all outbound vendor, employee, advance, and direct GL payments with FIFO payable allocation (`BillWaterfall`), settlement tracing (`PaymentTrace`), and maker-checker approval before GL posting.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/payment_management/`):**
  - Models: `PaymentType` (`:14`), `PaymentMethod` (`:23`), `PaymentStatus` (`:32`), `Payment` (`:51`), `PaymentAllocation` (`:178`), `PaymentBatch` (`:217`), `PaymentBatchItem` (`:237`), `PaymentStatusHistory` (`:245`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/payment-management/`):**
  - Arch D List & Detail (`page.jsx`, `[paymentId]/page.jsx`, `PaymentModal`, `AllocationModal`, `PaymentDetail`, `BillWaterfall`, `PaymentTrace`, `VendorSettlementPanel`, `usePaymentTableConfig`, `paymentApi.js`).
  - Guidance: `payment-management.guide.js`. Tests: `accountingPr6cContracts.test.js`, `accountingPr6cSchemasAndPages.test.js`, `day10AccountingCoreFixes.test.jsx` (F7 & F9).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Allocation Over-Allocation & Background Refresh Guard** | `AllocationModal` uses `erpMoney` fixed-point totals, keeps the table mounted via `isLoading`, disables `Apply` while `refreshing` (`isFetching`), and prevents over-allocating beyond payment amount or open bill balance. |
| 2 | **Cheque vs Bank Transfer Method Dependencies** | Selecting `CHEQUE` requires `bank_account` + `cheque_book` / leaf; switching company clears stale dependent lookups cleanly. |
| 3 | **Maker-Checker & Reversal Immutability** | Posted payments cannot be edited/deleted; reversal requires reason + reversal date via `CrudDetailsPage` (`requiresReason`). |
| 4 | **`payment/lookups/` vs `utils/` Audit Item** | `paymentApi.js` currently uses 12 `/api/accounting/payment/lookups/<resource>/` endpoints (verify stability and track backend `payment/utils/` unification). |

---

### Part 2 — Receipt Management (`receipt-management`, `receipt-management/[receiptId]` — Arch D)

**Business Problem Solved:** Manages inbound customer collections, advances, and miscellaneous receipts under strict maker-checker lifecycle (`DRAFT → SUBMITTED → APPROVED → POSTED`, plus `REJECTED`, `CANCELLED`, `REVERSED`) with AR invoice/IPC allocation.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/receipt_management/`):**
  - Models: `ReceiptType` (`:14`), `ReceiptMethod` (`:26`), `ReceiptStatus` (`:34`), `Receipt` (`:44`), `ReceiptAllocation` (`:133`), `ReceiptStatusHistory` (`:150`).
  - Dedicated `MetadataBuilder` `GET /api/accounting/receipt/utils/` (already live & wired into `receiptApi.js`!).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/receipt-management/`):**
  - Arch D List & Detail (`page.jsx`, `[receiptId]/page.jsx`, `ReceiptModal`, `ReceiptDetail`, `useReceiptTableConfig`, `receiptApi.js`).
  - Guidance: `receipt-management.guide.js`. Tests: `src/__tests__/receiptMakerChecker.test.js`, `accountingPr6cContracts.test.js`, `day10AccountingCoreFixes.test.jsx` (F8).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Maker-Checker State Transitions (`receiptMakerChecker.test.js`)** | `allowedActions` exposes only legal transitions per status (`submit`/`cancel` on Draft, `approve`/`reject` on Submitted, `post` on Approved, `reverse` on Posted); reject/cancel/reverse enforce reason modals. |
| 2 | **`receipt/utils/` Company Scoping & `-1` Sentinel** | All 5 lookup lists (`bank_accounts`, `accounts`, `cost_centers`, `subsidiary_entities`, `cheques`) come from `/api/accounting/receipt/utils/` and filter out `id: "-1"` sentinel rows. |
| 3 | **Cheque Receipt Validation** | Selecting `receipt_method === 'CHEQUE'` requires an incoming cheque (`RECEIVED`, excluding `CANCELLED`/`BOUNCED`) and resets cleanly when switching method. |

---

### Part 3 — Bank Management (`bank-management` — Arch E)

**Business Problem Solved:** Centralizes master Banks, Bank Branches, and Company Bank Accounts linked to `ASSET` GL accounts, including quick GL account creation (`QuickAccountForm`), status lifecycle transitions (`ACTIVE`/`DORMANT`/`FROZEN`/`CLOSED`), and live GL balance inspection.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/bank_management/`):**
  - Models: `Bank` (`:34`), `BankBranch` (`:62`), `BankAccount` (`:85`), `BankAccountStatusHistory` (`:167`), `TreasuryAccountingConfig` (`:187`), `BankTransaction` (`:301`), `BankTransferPair` (`:390`).
  - `bank/utils/`, `bank-branch/utils/`, and `bank-account/utils/` (including `?gl_accounts=true&include_headers=true`, `?currencies=true`, `?branches=true&bank_id=...`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/bank-management/`):**
  - Arch E Workspace Hub (`page.jsx` — `BankTab`, `BankAccountTab`, `BankFilters`, `AssetAccountPicker`, `QuickAccountForm`, `BankModal`, `BankAccountModal`, `BranchesModal`, `AccountDetailsModal`, `ChangeStatusModal`, `bankApi.js`).
  - Guidance: `bank-management.guide.js`. Tests: `accountingPr6bContracts.test.js`, `accountingPr6bSchemasAndPages.test.js`, `day10AccountingCoreFixes.test.jsx` (F5 & F6).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **ASSET-Only GL Account Binding & Quick Create** | `AssetAccountPicker` loads postable leaf `ASSET` accounts from `bank-account/utils/?gl_accounts=true` on open (and header `ASSET` accounts via `include_headers=true` in `QuickAccountForm`), skipping `id: "-1"`. |
| 2 | **Dependent Bank → Branch Loading** | `BankAccountModal` loads active branches scoped to `(companyId, selectedBank)` via `bankApi.getBranches` (`bank-account/utils/?branches=true&bank_id=...`) without silently caching errors. |
| 3 | **GL Balance Error Hygiene** | `AccountDetailsModal` clears stale GL balance state when balance refresh fails so outdated figures are never displayed. |

---

### Part 4 — Bank Reconciliation (`bank-reconciliation` — Arch E)

**Business Problem Solved:** Imports external bank statements and reconciles every statement debit/credit line against ERP `BankTransaction` / GL entries so book cash matches bank cash at period close.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/bank_reconciliation/`):**
  - Models: `BankStatement` (`:48`), `BankStatementLine` (`:74`), `Reconciliation` (`:101`), `ReconciliationMatch` (`:128`), `ReconciledLine` (`:149`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/bank-reconciliation/`):**
  - Arch E Workspace Hub (`page.jsx` — `StatementTableSection`, `ReconciliationTableSection`, `ManualReconcileSection`, `ImportStatementModal`, `StatementDetailModal`, `useReconciliationLookups`, `reconciliationApi.js`).
  - Guidance: `bank-reconciliation.guide.js`. Tests: `accountingPr6bContracts.test.js`, `accountingPr6bSchemasAndPages.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Statement Import Validation (`ImportStatementModal`)** | Validates bank account, statement date/period, source format (`CSV`/`EXCEL`/`MT940`/`CAMT053`/`OFX`), and file upload with clear backend `400` error surfacing. |
| 2 | **Auto-Match vs Manual Reconcile** | `ManualReconcileSection` pairs unmatched `BankStatementLine` rows against book transactions without double-reconciling already-matched lines; reconciled difference reaches `0.00`. |
| 3 | **Security Follow-Up Check** | Track backend gap noted in Day 10 audit: `reconciliation/fetch-statements/` (`reconciliation_viewset.py:85-102`) should enforce `company_accessible(request, company_id)`. |

---

### Part 5 — Cheque Management (`cheque-management` — Arch E)

**Business Problem Solved:** Controls physical cheque inventory (`ChequeBook`/`ChequeLeaf`), issued & received cheques (including post-dated cheques), deposit slips, and bank-specific printable cheque coordinate templates (`ChequePreview`).

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/cheque_management/`):**
  - Models: `ChequeBook` (`:50`), `ChequeLeaf` (`:92`), `Cheque` (`:113`), `ChequeCostAllocation` (`:203`), `ChequeStatusHistory` (`:229`), `DepositSlip` (`:243`), `DepositSlipItem` (`:264`), `ChequePrintTemplate` (`:304`), `ChequePrintLog` (`:348`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/cheque-management/`):**
  - Arch E Workspace Hub (`page.jsx` — `ChequeTableSection`, `ChequeBookTableSection`, `DepositSlipTableSection`, `PrintTemplatesTab`, `ChequePreview` visual calibrator, 10 modals, `chequeApi.js`, `chequePrintApi.js`).
  - Guidance: `cheque-management.guide.js`. Tests: `accountingPr6bContracts.test.js`, `src/components/accounting/__tests__/chequePage.test.jsx`, `src/components/payroll/__tests__/chequeLeaves.test.js`, `tests/payroll-disbursement-cheque.spec.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Dependent Cheque Book → Leaf Allocation** | Creating an issued cheque loads only books for the selected bank account (`bank_account_pk`) and available leaves for the selected book (`cheque_book_id`), preventing duplicate leaf usage. |
| 2 | **Deposit Slip & Cheque Status Lifecycle** | Received cheques can be bundled into a `DepositSlip`, cleared, or marked bounced (with mandatory `BounceReason` and reversal/fee posting). |
| 3 | **Cheque Print Calibrator & Reprint Audit (`ChequePreview`, `ChequeReprintModal`)** | Template coordinates render cleanly in light/dark mode without overflow; reprints require reason via `POST` blob download and log to `ChequePrintLog`. |
| 4 | **Security Follow-Up Check** | Track backend gap noted in Day 10 audit: `cheque/pdc-register/` (`cheque_viewset.py:348-355`) should enforce `company_accessible(request, company)`. |

---

### Part 6 — Cash Management & Electronic Banking (`cash-management`, `electronic-banking` — Arch B)

**Business Problem Solved:** Tracks ring-fenced/restricted cash balances (`RestrictedCashTag`, `CashPositionSnapshot`) and generates bank-ready EFT payment instructions (`EFTInstruction`, `EFTInstructionItem`) for approved/released outbound payments.

- **ERP Backend (`TCL-NEXORA-ERP-API/accounting/`):**
  - `cash_management/models.py`: `RestrictedCashTag` (`:10`), `CashPositionSnapshot` (`:29`).
  - `electronic_banking/models.py`: `EFTChannel` (`:11`), `EFTFileFormat` (`:19`), `EFTStatus` (`:25`), `EFTInstruction` (`:33`), `EFTInstructionItem` (`:67`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/`):**
  - `cash-management/`: Arch B (`page.jsx`, `cashApi.js`, `form.config.js`, `detail.config.js`, `useTableConfig.js`). Guidance: `cash-management.guide.js`. Tests: `cashManagement.test.js`.
  - `electronic-banking/`: Arch B (`page.jsx`, `EftReleasedPaymentsField.jsx`, `eftApi.js`, `form.config.js`, `detail.config.js`, `useTableConfig.js`). Guidance: `electronic-banking.guide.js`. Tests: `electronicBanking.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Cash Restriction Create & Release** | Creating a `RestrictedCashTag` validates bank account + positive amount; releasing a tag updates status and refreshes cash position cleanly. |
| 2 | **EFT Instruction Lifecycle (`eftApi.js`)** | `GENERATED → TRANSMITTED → ACKED (with settlement_ref) → SETTLED (or REJECTED with reason)`; `EftReleasedPaymentsField` pulls eligible payments from `eft/utils/?payments=true`. |
| 3 | **Security Follow-Up Check** | Track backend gap noted in Day 10 audit: `cash-management/group-position/` (`cash_viewset.py:98-104`) should enforce company scoping. |

---

### Part 7 — Accounting Reports & General Ledger Drill-Down (`accounting-reports`, `general-ledger/[accountId]` — Arch C)

**Business Problem Solved:** Delivers statutory financial statements, management & audit registers, and interactive Trial Balance → Account Movement → General Ledger `[accountId]` drill-down with formatted Excel/PDF exports via `report_engine`.

- **ERP Backend (`TCL-NEXORA-ERP-API/`):**
  - `accounting/reports/` (18 report modules incl. `catalogue`, `trial_balance`, `income_statement`, `pl_comparative`, `balance_sheet`, `cash_flow_statement`, `equity_changes`, `financial_ratios`, `general_ledger`, `accounting_movement`, `ap_aging`, `gr_ir`, `tax_register`, `bank_treasury`, `voucher_register`, `journal_line_register`, `voucher_pipeline`, `voucher_reversal`, `voucher_sequence_audit`).
  - `report_engine/` (`renderer.py`, `excel_export_utils.py`, `pdf_export_utils.py`, `charts.py`, `views.py`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/accounting/accounting-reports/`):**
  - Arch C Report Hub (`page.jsx`, `explorer/` [`ReportFilters`, `TrialBalanceTable`, `AccountMovementTab`, `useReportData`, `useTrialBalanceTableConfig`, `useLedgerTableConfig`], `general-ledger/[accountId]/` [`page.jsx`, `LedgerTab`, `LedgerTable`], `accountingReportApi.js`, `reportApi.js`).
  - Tests: `accountingReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Trial Balance Identity & Drill-Down** | Total Debit equals Total Credit across all posted accounts; clicking an account row drills into `/accounting/accounting-reports/general-ledger/[accountId]` with preserved company & date range filters. |
| 2 | **Financial Statement Catalogue & Exports** | Catalogue loads from `/api/accounting/reports/catalogue/utils/`, runs P&L / Balance Sheet / Cash Flow / AP Aging / Tax Register with `200` responses, and triggers Excel/PDF downloads without crashing or returning `500`. |
| 3 | **Running Balance Accuracy & Filter Isolation** | Changing company, fiscal year, or date range clears previous company's statement rows (`keepPreviousData` / query key isolation) and recalculates opening + movement = closing balance cleanly. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Accounting Treasury & Reports Smoke Flows (Target for New Playwright E2E Spec `tests/accounting-treasury-reports.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Payments & Receipts (Arch D)** | Visit `/accounting/payment-management` (verify list, open `New Payment` modal & close cleanly; open first payment detail `[paymentId]` if present) and `/accounting/receipt-management` (verify list, open `New Receipt` modal verifying `/api/accounting/receipt/utils/` `200` responses, close cleanly; check first receipt detail `[receiptId]` if present). | All `/utils/` and list requests return `200`; zero `404`/`500` errors; no nested `<form>` elements or React warnings. |
| **A2. Bank Management & Reconciliation (Arch E)** | Visit `/accounting/bank-management` → switch between Banks & Bank Accounts tabs, open `BankAccountModal` and confirm `AssetAccountPicker` loads active `ASSET` accounts from `bank-account/utils/?gl_accounts=true` on open. Visit `/accounting/bank-reconciliation` → switch between Statements, Reconciliations, and Manual Reconcile tabs. | Single-company selector hidden cleanly where applicable; zero `404`/`500`; responsive & dark mode pass. |
| **A3. Cheque Management, Cash & EFT (Arch E / B)** | Visit `/accounting/cheque-management` → switch across Cheques, Cheque Books, Deposit Slips, and Print Templates tabs. Visit `/accounting/cash-management` and `/accounting/electronic-banking` → verify lists and create modals open/close cleanly. | All `cheque/utils/`, `cash-management/utils/`, and `eft/utils/` calls return `200`; zero overflow in `ChequePreview`. |
| **A4. Accounting Reports & GL Drill-Down (Arch C)** | Visit `/accounting/accounting-reports` → verify Report Catalogue & Trial Balance / Account Movement explorer load cleanly; if a Trial Balance row exists, click through to `/accounting/accounting-reports/general-ledger/[accountId]` and verify ledger table renders cleanly. | Trial Balance renders without `500`/NaN; GL drill-down URL preserves query params; dark mode & responsive viewports (`768px`, `375px`) have zero horizontal overflow. |

### Suite B — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 11 Frontend Unit Tests (Treasury, Banking, Cheques, Receipts, Reports + Architecture/Menu Guards)
npx vitest run "src/app/(admin)/accounting/cash-management" "src/app/(admin)/accounting/electronic-banking" "src/app/(admin)/accounting/accounting-reports" "src/app/(admin)/accounting/_shared" src/__tests__/receiptMakerChecker.test.js src/__tests__/day10AccountingCoreFixes.test.jsx src/components/accounting/__tests__/chequePage.test.jsx src/components/payroll/__tests__/chequeLeaves.test.js src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/accounting/payment-management" --dir "src/app/(admin)/accounting/receipt-management" --dir "src/app/(admin)/accounting/bank-management" --dir "src/app/(admin)/accounting/bank-reconciliation" --dir "src/app/(admin)/accounting/cheque-management" --dir "src/app/(admin)/accounting/cash-management" --dir "src/app/(admin)/accounting/electronic-banking" --dir "src/app/(admin)/accounting/accounting-reports"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit review --usage`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (once `tests/accounting-treasury-reports.spec.js` is added; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/accounting-treasury-reports.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 11 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-11-accounting-treasury-reports.md` created from `20-DAY-PLAN.md` and mapped against all 8 Day 11 frontend submodules in `TCL-HRM-SITE` and ERP models/reports in `TCL-NEXORA-ERP-API`.
- **Pre-Completed Groundwork (Carried Forward from Day 10 & `utils/` Sweep):**
  - Bonus Day 11 CodeRabbit TDD fixes already verified in `src/__tests__/day10AccountingCoreFixes.test.jsx` (`BankAccountModal.jsx`, `AccountDetailsModal.jsx`, `AllocationModal.jsx`, `ReceiptModal.jsx`).
  - Dedicated `MetadataBuilder` `utils/` migrations already wired & unit-tested for `bankApi.js`, `AssetAccountPicker.jsx`, `BankAccountModal.jsx`, `receiptApi.js`, `eftApi.js`, and `chequeApi.js` (matching verified ERP backend `utils/` endpoints & company access checks).
  - Tracked backend items outside Day 11 frontend scope: `payment/lookups/*` → `payment/utils/`, `reportApi.fetchAccounts` (`/movement/fetch-accounts/`), and company-scoping checks on `reconciliation/fetch-statements/`, `cheque/pdc-register/`, and `cash-management/group-position/`.
- **Stage 2 (Day 11 Code Audit & CodeRabbit Review):** ⬜ Pending
- **Stage 3 (TDD Fixes, Vitest, `tsc`, ESLint):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/accounting-treasury-reports.spec.js`):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Run Day 11 CodeRabbit audit, TDD fixes, and live Playwright E2E)
