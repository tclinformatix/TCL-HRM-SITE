# Nexora HRM + ERP — 20-Day Full-Stack System Mastery, Review, Testing & Menu-by-Menu Shipping Plan

> **Frontend Repo:** `d:\Projects\ERP Project\Frontend\TCL-HRM-SITE` (Branch: `refactor/core-architecture`)  
> **HRM Backend Repo:** `d:\Projects\ERP Project\Backend\TCL-HRM-API` (Django `:8000`)  
> **ERP Backend Repo:** `d:\Projects\ERP Project\Backend\TCL-NEXORA-ERP-API` (Django `:4000`)  
> **AI Microservice:** Nexora AI (`:8100`, shares HRM JWT)  
> **Daily Logs Folder:** `docs/20-day-system-mastery/day-XX-<slug>.md`

---

## 1. How Each Day Works (Mandatory 6-Step Daily Ritual)

At the start of every day, **first generate that day's dedicated plan file** (`docs/20-day-system-mastery/day-XX-<slug>.md`) from this master file, then execute all 6 stages in order:

| Stage | Objective | Concrete Activities & Outputs |
|---|---|---|
| **Stage 1 — Generate Day Plan** | Lock exact scope before touching code | Create `day-XX-<slug>.md` from this file with exact Frontend routes, Backend Django apps, upstream/downstream links, known backend quirks, and test targets. |
| **Stage 2 — Combined Backend + Frontend Learning** | Master *why* the module exists and *how* data flows end-to-end | Read Django `models.py`, `urls.py`, `views.py`, `serializers.py`, and `utils` in `TCL-HRM-API` / `TCL-NEXORA-ERP-API` alongside Frontend `src/guidance/content/<module>/`, `featuresRegistry.js`, `module.config.js`, `*Api.js`, `page.jsx`, and `[id]/page.jsx`. Document business problem, DB entities, API contracts, and state machines in `day-XX-*.md`. |
| **Stage 3 — Code Review & TDD Fixes** | Eliminate real bugs & architecture violations | Audit against `@/core` rules (RBAC `ModuleGuard` + backend `can_*`, zero arbitrary fallbacks, `erpMoney`, `todayDhaka()`, `applyServerErrors`, cache invalidation, URL sync, preserving intentional backend contract spellings). Fix P0/P1/P2 issues using **Red-Green-Refactor TDD** (failing reproduction test first → fix → pass). |
| **Stage 4 — Unit, Type & Lint Verification** | Prove automated safety | Run targeted Vitest suites + `erpArchitectureGuard.test.js` + `menuRegistryConsistency.test.js` + `npx tsc --noEmit` + `npx next lint --file <changed files>`. |
| **Stage 5 — CodeRabbit CLI Review** | Independent automated PR-grade audit | Run CodeRabbit CLI (`coderabbit review --agent --uncommitted`) after finishing the day's changes; triage `critical`/`major`/`minor` findings, fix actionable issues, and re-verify. Record results in `day-XX-*.md`. |
| **Stage 6 — Playwright E2E Testing & Ship Gate** | Verify real browser + backend flow and ship | Run (or add) Playwright E2E specs (`npx playwright test tests/<spec>.spec.js`) against live local/staging servers, verify `npm run export:menu` if menu keys changed, update `day-XX-*.md` and the **Section 4 Tracker** below, and ship the menu! |

### Mandatory Template for Every `day-XX-<slug>.md` File (Required Standard for Days 1–20)
Every daily `.md` generated from this plan MUST include **all 4 mandatory sections** (see `day-01-platform-core.md` as the reference example):
1. **Big Picture & System Relations:** What business problem the menu solves, how it fits into the overall ERP/HRM value chain, and clean **ASCII box-and-arrow diagrams** (NOT raw Mermaid, so every IDE Markdown preview renders them cleanly without extensions!) showing **Upstream Dependencies → Today's Module(s) → Downstream Consumers** (what breaks or updates in other modules when data changes here).
2. **Part-by-Part Combined Backend + Frontend Deep Dive:** For *every* sub-menu / tab / component:
   - What it does & who uses it
   - Exact **Backend** Django models, views, serializers, endpoints, state machines & sync hooks (`TCL-HRM-API` / `TCL-NEXORA-ERP-API`)
   - Exact **Frontend** `@/core` Architecture (A–H), configs, hooks, pages & `src/guidance/content/` guides (`TCL-HRM-SITE`)
   - **ALL Business & Edge Cases Table** (happy paths, validation/400 boundaries, state transitions, RBAC roles, multi-company scoping, approval/maker-checker, downstream postings/GL/stock impact, and intentional backend quirks).
3. **Developer Step-by-Step Hands-On Testing Playbook:** Numbered click-by-click test steps grouped by suite (**Action to Perform → Exact Expected UI, DevTools Network/Application/Console & Backend DB/GL/Stock Outcome**) plus copy-paste PowerShell commands for Vitest, `tsc`, ESLint, CodeRabbit, and Playwright E2E.
4. **Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log:** Exact bugs found & fixed (Red → Green proof), CodeRabbit CLI results, Playwright E2E pass/fail report, and next-day handoff.

---

## 2. Full-Stack System Architecture Overview

### 2.1 What Business Problem Nexora Fixes
Nexora replaces fragmented spreadsheets and disconnected HR/Finance/Site/Warehouse tools with a **single multi-company Enterprise Operating System** designed for conglomerates, construction/EPC contractors, manufacturers, and trading companies:

1. **Hire-to-Retire & Time-to-Pay (`TCL-HRM-API` → `TCL-HRM-SITE`):** Org hierarchy → Employee dossier → Shifts/Attendance/OT → Leave/Encashment/Mess → Salary/Appraisal/Investment/Loan/Advance/Offboarding → Monthly Payroll, Tax, Bank Advice, and **Payroll Accounting GL Bridge**.
2. **Record-to-Report (`TCL-NEXORA-ERP-API` → `Accounting`):** Multi-company Fiscal Config → Chart of Accounts tree → Double-entry Vouchers → Payments & Receipts (Maker-Checker) → Bank/Cash/Cheque/PDC/Bank Recon → Statutory Financial Reports & GL Drill-Down.
3. **Project-to-Procure-to-Pay & Stock Control (`Project` → `Requisition` → `Procurement` → `Inventory` → `Accounting`):** WBS/BOQ/Budget ceilings → Daily Site Requisitions & Summarizer → RFQ/Supplier Quote/Comparative Statement → PO → GRN → QC Inspection/Debit Note → Vendor Bill (3-way match) → Stock Issue/Transfer/Cycle Count → Inventory-GL Reconciliation.
4. **Order-to-Cash & Make-to-Stock (`Sales` + `Production` + `Inventory` + `Accounting`):** Customer/Price List → Quotation → SO → Delivery → Sales Invoice → Collections AR Allocator → Receivables/Revenue/Returns/Credit Notes; plus Work Centers/Routings/BOM → MRP Shortages → Production Orders → Shop-Floor Execution & Receipts → Actual Costing & Overhead True-Up.
5. **Enterprise PPM, Construction Contracting & Assets (`Planning & Forecasting` + `Asset Management` + `Dashboards`):** Portfolio Cockpit → 11-Tab Project Workspace (Scope, Budget, Gantt, EVM Forecast, Risk, Quality, AI) → Resource Pool/Optimiser → Construction Contracts, Measurement Books, IPC/RA/RevRec Billing, Variation Orders, Subcontracts, Site DPR/Norms, WIP Relief/Ledger → Fleet/Equipment Telemetry & Maintenance → 11 Executive Analytics Dashboards.

### 2.2 Three-Microservice Architecture & Data Sync

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    TCL-HRM-SITE (Next.js 14 :3000)                      │
│   8 @/core Architectures (A-H) · TanStack Query · RHF/Zod · Guidance    │
└──────────────┬───────────────────────────┬──────────────────┬───────────┘
               │ http (isHrm=true)         │ erpHttp          │ nexoraAiApi
               ▼                           ▼                  ▼
┌────────────────────────────┐  ┌─────────────────────────┐  ┌──────────────────┐
│   TCL-HRM-API (:8000)      │  │ TCL-NEXORA-ERP (:4000)  │  │ Nexora AI (:8100)│
│ • Identity Provider (JWT + │◄─┤ • Validates HRM JWT via │  │ • SSE Chat Panel │
│   HttpOnly hrm_refresh)    │  │   HRMJWTAuthentication  │  │ • Shares HRM JWT │
│ • RBAC (manage_permissions)│  │ • Accounting, P2P, O2C, │  └──────────────────┘
│ • Employees, Attendance,   ├─►│   Inventory, Production,│
│   Leave, Payroll, WS Bell  │  │   Projects, WIP, Assets │
└────────────────────────────┘  └─────────────────────────┘
      ▲        HMAC Service Signing + sync_provider <-> sync_consumer        ▲
      └──────────────────── (Companies, Employees, Sessions, Payroll) ───────┘
```

### 2.3 The 8 Concrete Frontend `@/core` Architectures (A–H)

| Arch | Name | Core `@/core` Engine | Purpose |
|---|---|---|---|
| **A** | Full Lifecycle CRUD | `CrudListPage` + `CrudDetailsPage` + `CrudTabTable` + `CrudSubTable` + 3-Config | Dedicated `[id]` detail view, approvals, signatories, child tabs |
| **B** | Master Data / Quick View | `CrudListPage (isNavigation=false)` + `CrudFormModal` + `CrudDetailModal` | Compact lookups/masters living entirely on the list screen |
| **C** | Report Hub & Explorer | `ReportHubPage` + `ReportExplorerFrame` + `createReportApi` | Filter-driven reports, previews, PDF/Excel export, GL drill-down |
| **D** | Multi-Line Document | `RHFLineItemsGrid` + `DocumentTotalsCard` + `CrudDocumentLinesSection` + `WorkflowActionModal` + `AccountingTraceCard` + `erpMoney` | Header + line-items documents with BigInt fixed-point totals & voucher trace |
| **E** | Workspace Hub | `CrudWorkspaceHub` + `useWorkspaceScope()` + 1/2-level `CrudTabs` | Multi-feature hubs sharing company/project scope & `?tab=&sub_tab=` sync |
| **F** | Company-Singleton Config | `CrudConfigPage` + `useCompanySolver` | 1-record-per-company settings & GL wiring (`-1` sentinel aware) |
| **G** | Tree / Grouped List | `CrudTreeListPage` + `useLazyTree` + `CrudTreeTable` / `CrudGroupedTable` | Lazy hierarchies (COA, WBS, Portfolio) & grouped subtotals |
| **H** | Interactive Workbench | `CrudWorkbenchPage` + domain visual canvas | Custom canvases (Gantt, Kanban, Collections Allocator, SummaryForge, ChequePreview) |

### 2.4 Non-Negotiable Review Rules & Intentional Backend Quirks
- **Enforced Automatically (`erpArchitectureGuard.test.js`):** Import from `@/core`; zero raw `fetch()` in module APIs; zero raw React-Bootstrap `<Modal>` form wrappers; zero arbitrary `|| '—'` / `|| 0` / `|| 'Active'` fallbacks; rely on backend `can_*` flags; use `todayDhaka()` (never UTC `.toISOString().slice(0, 10)`); use `erpMoney` BigInt math for document financials; use `applyServerErrors(err, form.setError)`.
- **Preserve These Intentional Backend Spellings/Contracts (`TCL-NEXORA-ERP-API`):**
  - **Inventory:** `manage-meterials-received`, `po_lines` (`add_value`), `batch` (`item_search`)
  - **Assets:** `asset-maintainance-plan`, `/asset/${companyId}/list/`, `approval-level` returns `pk`
  - **Procurement:** `comparision-cs`, `procurement-accounting-config` (`id: "-1"` sentinel), `requisition_lines` (`add_value`)
  - **Accounting:** `accouting_configuration_info`, `accounting_condigurations`, `cheque_leafs`, `coa_entity_type` required, `payroll-accounting-config` (`id: "-1"` sentinel)
  - **Project / Planning:** `contract_typer_choice`, `boq_budget_latest_version_pk`, `?project=<code>` scoping
  - **Requisition:** Nested `pagination` envelope, `cost_center` & `requisitions` require `project_code`
  - **ERP Signatory:** Composite `ct:<id>` / `tt:<id>:<taskTypeId>` keys

---

## 3. Complete 20-Day Full-Stack Curriculum (Backend + Frontend Mapped)

### Phase 1 — Platform Foundation, Auth & Governance (Days 1–2)

| Day | Day `.md` File | Frontend Scope (`TCL-HRM-SITE`) | Backend Scope (`TCL-HRM-API` & `TCL-NEXORA-ERP-API`) | E2E / Key Tests |
|---:|---|---|---|---|
| **1** | `day-01-platform-core.md` | `(other)/auth/*`, `settings`, `profile`, `notifications`, `src/core/*`, `src/app/api/*`, `NexoraAI`, `Guidance`, `searchIndex` | **HRM:** `authentication`, `microservice_auth`, `sync_provider`, `notification` · **ERP:** `authentication`, `hrm_bridge`, `sync_consumer` | `secureTokenManager.test.js`, `day01PlatformFixes.test.jsx`, `erpArchitectureGuard.test.js`, `tests/security.spec.js` |
| **2** | `day-02-permissions-signatory.md` | `permissions/` (Roles, Employee/Default Permissions) + `erp-signatory/` (Engine, Layers) + `MenuPermissionContext`, `PermissionsStore`, `ModuleGuard` | **HRM:** `manage_permissions`, `signatory_bridge` · **ERP:** `permission_manager`, `system_manager/signatory_layer/` | `permissionScope.test.js`, `permissionSession.test.js`, `menuRegistryConsistency.test.js`, `tests/permission-bulk-access.spec.js`, `tests/security.spec.js` |

### Phase 2 — HRM Domain: Hire-to-Retire & Time-to-Pay (Days 3–9)

| Day | Day `.md` File | Frontend Scope (`TCL-HRM-SITE`) | Backend Scope (`TCL-HRM-API` & `TCL-NEXORA-ERP-API`) | E2E / Key Tests |
|---:|---|---|---|---|
| **3** | `day-03-business-company-core-hr.md` | `business-company/` (9 menus: Industry → Company Group → Company → Location → Dept Type/Dept → Designation → Employee ID Settings → Company Relationship) + `core-hr/` (`Generate Documents`) | **HRM:** `business_company`, `core_hr` · **ERP:** `business_company` (synced consumer mirror) | `business-company/` unit tests, `useCompanySolver.test.jsx`, `tests/business-company.spec.js`, `tests/core-hr-and-dashboards.spec.js` |
| **4** | `day-04-employees.md` | `employees/` (List, Add, `[employeeId]` Dossier Tabs, Salary Structures, Hierarchy Org Graph, Reports, Location Transfers, Allowances, Deductions) | **HRM:** `employee`, `hr_reports`, `bulk_operations` | `employees/` unit tests, `useCurrentEmployee.test.jsx`, `tests/employees-suite.spec.js`, `tests/employee-hierarchy.spec.js` |
| **5** | `day-05-attendance.md` | `attendance/` (Settings, Workshifts, Records, Manual Attendance, Regularization Admin & Self-Service, Overtime Hub, Holiday Hub, Reports) | **HRM:** `attendance` | `attendance/` unit tests, `tests/attendance-core.spec.js`, `tests/attendance-config-reports.spec.js` |
| **6** | `day-06-leave-mess-fooding.md` | `leave-management/` (Policy, Signatory Layers, Balance, Admin/My Leave, Admin/My Encashment, Reports) + `mess-fooding/` (Config, Management, Collection/Disbursement) | **HRM:** `service_leave_management`, `mess_fooding` | `leave-management/` & `mess-fooding/` unit tests, 8 `tests/leave-*.spec.js`, `tests/mess-fooding.spec.js` |
| **7** | `day-07-salary-appraisal-investment.md` | `salary/` (Grades, Structures, Allowance/Deduction Types, Bonus Types/Records) + `salary-appraisal/` (Settings, Increments, HR & Auto Appraisals) + `investment/` (Admin & My Requests) | **HRM:** `service_payroll` (salary/bonus/investment submodules), `salary_appraisal` | `salary/`, `salary-appraisal/`, `investment/` unit tests, `tests/salary.spec.js`, `tests/salary-appraisal.spec.js`, `tests/investment.spec.js` |
| **8** | `day-08-loan-advance-offboarding.md` | `loan/` (7 menus incl. Calculator & Repayments) + `salary/` advance routes (Advances, Early Payouts, Emergency Advance Payouts) + `offboarding/` (Resignation & Termination Policies/Workflows) | **HRM:** `service_payroll` (loan & advance submodules), `employee` / offboarding views | `loan/`, `offboarding/` unit tests, `tests/loan.spec.js`, `tests/salary-advance.spec.js`, `tests/offboarding.spec.js` |
| **9** | `day-09-payroll-tax-bridge.md` | `payroll/` (Settings, Pay Period, Groups, Signatory, Payroll Run, Disbursement, Records, Bank Advice & Templates, Reports, Tax Management/Brackets/Manual/Summary) | **HRM:** `service_payroll` (payroll run, disbursement, bank advice, tax) · **ERP:** `sync_consumer/hrm_payroll_views.py` | `payroll/` unit tests, `tests/payroll-suite.spec.js`, `tests/payroll-disbursement*.spec.js`, `tests/hrm-full-sweep.spec.js` |

### Phase 3 — ERP Financial Core: Record-to-Report (Days 10–11)

| Day | Day `.md` File | Frontend Scope (`TCL-HRM-SITE`) | Backend Scope (`TCL-NEXORA-ERP-API`) | E2E / Key Tests |
|---:|---|---|---|---|
| **10** | `day-10-accounting-core-gl.md` | `accounting/` Part 1: `accounting-configuration` (Arch E Mega-Hub), `payroll-accounting-config` (Arch F), `chart-of-accounts` (Arch G Tree), `voucher-type-management` (Arch B), `voucher-management` & `voucher-details/[entryId]` (Arch D) | **ERP:** `accounting` (config, COA, subledger, journal entries), `cost_center` | `accounting/` unit tests, `phase42ArchGRollout.test.jsx`, new/smoke E2E for COA & Vouchers |
| **11** | `day-11-accounting-treasury-reports.md` | `accounting/` Part 2: `payment-management`, `receipt-management` (Maker-Checker), `bank-management`, `bank-reconciliation`, `cheque-management` (`ChequePreview`), `electronic-banking`, `cash-management`, `accounting-reports` + GL Drill-Down | **ERP:** `accounting` (payments, receipts, banking, recon, cheques, reports), `report_engine` | `receiptMakerChecker.test.js`, `accounting/` unit tests, new/smoke E2E for Treasury & GL Reports |

### Phase 4 — ERP Supply Chain: Procure-to-Pay & Inventory Control (Days 12–15)

| Day | Day `.md` File | Frontend Scope (`TCL-HRM-SITE`) | Backend Scope (`TCL-NEXORA-ERP-API`) | E2E / Key Tests |
|---:|---|---|---|---|
| **12** | `day-12-vendors-inventory-masters.md` | `vendor-management/` (`vendor-types`, `vendors`) + `inventory-management/` Masters (`unit-of-measurement`, `uom-conversion`, `item-category`, `item-sub-category`, `item`, `serial`, `batch`, `warehouse-management`, `adjustment-reason-accounts`) | **ERP:** `supplier_management`, `inventory_management` (masters, UOM, warehouse/bin, serial/batch) | `vendor-management/` & inventory master unit tests, smoke E2E |
| **13** | `day-13-requisition-procurement-sourcing.md` | `requisition-management/` (List, Approved, Daily Site, Summarizer `SummaryForge`, Top Sheet, Reports) + `procurement-management/` Part 1 (`procurement-accounting-config`, `terms-and-conditions`, `raised-requisitions-for-purchase`, `request-for-quotation`, `supplier-quotation`, `comparative-statement`) | **ERP:** `requisition_management`, `procurement` (config, RFQ, quotation, CS) | `requisition-management/` & `procurement-management/` unit tests, smoke E2E |
| **14** | `day-14-procurement-po-bills-receiving-qc.md` | `procurement-management/` Part 2 (`purchase-order`, `vendor-bill`, `vendor-adjustment`, `procurement-reports`) + `inventory-management/` Part 2 (`opening-stock`, `manage-meterials-received` [GRN], `qc-inspection`, `debit-note`) | **ERP:** `procurement` (PO, vendor bills/adjustments), `inventory_management` (opening stock, GRN, QC, debit notes) | Procurement & Inbound Inventory unit tests, 3-way match E2E (PO → GRN → QC → Bill) |
| **15** | `day-15-inventory-operations-gl-recon.md` | `inventory-management/` Part 3 (`material-issue`, `stock-transfer`, `stock-adjustment`, `physical-count`, `stock-management` Hub, `inventory-reports`, `gl-reconciliation` `VarianceWaterfall`) | **ERP:** `inventory_management` (issue, transfer, adjustment, physical count, valuation/ledger, GL recon) | `inventory-management/` unit tests, `tests/inventory-analytics-dashboard.spec.js`, Stock ↔ GL E2E |

### Phase 5 — ERP Operations: Order-to-Cash & Manufacturing (Days 16–17)

| Day | Day `.md` File | Frontend Scope (`TCL-HRM-SITE`) | Backend Scope (`TCL-NEXORA-ERP-API`) | E2E / Key Tests |
|---:|---|---|---|---|
| **16** | `day-16-sales-management.md` | `sales-management/` (all 18 menus: Config, Groups, Payment Terms, Customers, Price Lists → Quotes → SO → Deliveries → Invoices → `Collections` Allocator → Receivables/Revenue → Returns, Credit/Debit Notes, Write-Offs, Intercompany, Reports) | **ERP:** `customer_management`, `sales` | `sales-management/` unit tests, `salesCalculations/Dashboard/Foundation/Helpers.test.js`, `tests/sales-production.spec.js` |
| **17** | `day-17-production-management.md` | `production-management/` (all 10 menus: Config, Work Centers, Routings, BOM, Production Orders, Execution Hub + Receipts, Costing, Overhead True-Up, MRP, Reports) | **ERP:** `production` | `production-management/` unit tests, `productionSetup/Planning/Execution/Dashboard.test.js`, `tests/sales-production.spec.js` |

### Phase 6 — Projects, Construction/WIP, Assets & Executive Release (Days 18–20)

| Day | Day `.md` File | Frontend Scope (`TCL-HRM-SITE`) | Backend Scope (`TCL-NEXORA-ERP-API`) | E2E / Key Tests |
|---:|---|---|---|---|
| **18** | `day-18-projects-assets.md` | `project-management/` (12 menus: Work Type, WBS Tree, Project Types, Projects, Works, Signatory, BOQ, Budget/Grouped Items, Reports) + `asset-management/` (13 menus: Categories, Signatory, Assets, Requests/Returns, Assignments, Meter/Fuel/Work Logs, Maintenance Plan) | **ERP:** `project_management` (core WBS/BOQ/Budget), `asset_management` | `project-management/` & `asset-management/` unit tests, Project BOQ & Asset Request E2E |
| **19** | `day-19-planning-forecasting-construction-wip.md` | `planning-forecasting/` (31 pages, 358 files: Portfolio Cockpit, Structure Hub, Calendars, 11-Tab Project Workspace `projects/[code]`, Resource Pool/Allocation/Optimiser, Construction & WIP 2-Level Hub [Contracts, Measurements, IPC/RA/RevRec, VO, Subcontracts, Site DPR/Norms, WIP Relief/Ledger], Analytics/AI) | **ERP:** `project_management/planning_and_forecasting/` (portfolio, schedule/EVM, resources, construction contracts, billing, site, WIP) | `planning-forecasting/` unit tests, `erpArchitectureGuard.test.js`, Construction/WIP & Workspace E2E |
| **20** | `day-20-dashboards-golden-paths-release.md` | `dashboards/` (all 11 visible analytics dashboards + `workspace` + `_shared`) + **4 Cross-Module Golden Path E2E Journeys** + Full Release Gate (`npm test`, `npm run test:e2e`, `export:menu`, `lint`, `build`, README update) | **HRM:** `dashboard`, `ai_access` · **ERP:** `analytics`, `ai_access`, `snapshot`, `audit` | `tests/hr-analytics-dashboard.spec.js`, `tests/inventory-analytics-dashboard.spec.js`, full E2E sweep & release sign-off |

---

## 4. 20-Day Menu Shipping & Quality Tracker

| Day | Menu(s) / Module(s) | Day `.md` | Unit Tests | CodeRabbit | Playwright E2E | Status |
|---:|---|---|:---:|:---:|:---:|:---:|
| 1 | Platform Shell, Auth, `@/core`, Settings, Profile, Notifications, AI, Guidance | `day-01-platform-core.md` | ✅ 204/204 (5,460 full) | ✅ 0 crit/maj · 1 minor fixed | ⚠️ 4/4 public pass; 6 need fresh `E2E_USERNAME`/`E2E_PASSWORD` | ✅ Ready to Ship (pending signed-in E2E creds) |
| 2 | `Permissions` + `ERP Signatory` | `day-02-permissions-signatory.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 3 | `Business & Company` + `Core HR` | `day-03-business-company-core-hr.md` | ✅ 370/370 (14 files) | ✅ 0 crit/maj · 2 minor fixed | ✅ `business-company` 10/10 · `core-hr` pass (5xx only on Day 20 `/api/dashboard/*`) | ✅ Shipped / Ready |
| 4 | `Employees` | `day-04-employees.md` | ✅ 339/339 (14 files) | ✅ 31 files reviewed · all actionable fixes verified | ✅ `employees-suite` 12/12 · `employee-hierarchy` 22/22 | ✅ Shipped / Ready |
| 5 | `Attendance` | `day-05-attendance.md` | ✅ 442/442 (17 files) | ✅ 49 files reviewed · 3 TDD fixes verified (0 remaining) | ✅ `attendance-config-reports` 5/5 · `attendance-core` 6/6 | ✅ Shipped / Ready |
| 6 | `Leave Management` + `Mess Fooding` | `day-06-leave-mess-fooding.md` | ✅ 397/397 (14 files) | ✅ 57 files reviewed · 3 TDD fixes + 1 major catch verified (0 remaining) | ✅ 8 Leave specs (22/22) · `mess-fooding` (7/7) = 30/30 | ✅ Shipped / Ready |
| 7 | `Salary` + `Promotion & Appraisal` + `Investment Management` | `day-07-salary-appraisal-investment.md` | ✅ 573/573 (16 files) | ✅ 135 files reviewed · 3 TDD fixes + 1 minor catch verified (0 remaining) | ✅ `salary` 7/7 · `salary-appraisal` 6/6 · `investment` 3/3 (+setup 1/1 = 17/17) | ✅ Shipped / Ready |
| 8 | `Loan` + `Salary Advance` + `Employee Offboarding` | `day-08-loan-advance-offboarding.md` | ✅ 714/714 (26 files) | ✅ 169 files reviewed · 12 TDD fix groups (19 tests) verified (0 remaining) | ✅ `loan` 8/8 · `offboarding` 6/6 · `salary-advance` 8/8 (+setup 1/1 = 23/23) | ✅ Shipped / Ready |
| 9 | `Payroll` (+ Payroll Accounting Bridge) | `day-09-payroll-tax-bridge.md` | ✅ 307/307 (20 files) | ✅ 74 baseline + 12 uncommitted · 0 remaining (9 TDD fix groups) | ✅ 19 pass, 2 skip (`disbursement*` 8/8 · `payroll-suite` 11/11) | ✅ Shipped / Ready |
| 10 | `Accounting` Part 1 (Config, Payroll Bridge, COA, Vouchers) | `day-10-accounting-core-gl.md` | ✅ 463/463 (18 files incl. `useCompanySolver` & `crudWorkspaceHub`) | ✅ 29-file `5f5a4a955` (1 maj + 4 min fixed) + 9-file uncommitted recheck (0 remaining) | ✅ `accounting-core-gl` 8/8 (incl. setup; 0 404s/warnings, P0 loop & `payrollMapApi` fixed) · `Tax` 2/2 | ✅ Shipped / Ready |
| 11 | `Accounting` Part 2 (Payments, Receipts, Bank, Recon, Cheques, Reports) | `day-11-accounting-treasury-reports.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 12 | `Vendor Management` + `Inventory` Masters & Warehouses | `day-12-vendors-inventory-masters.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 13 | `Requisition Management` + `Procurement` Sourcing (RFQ/Quote/CS) | `day-13-requisition-procurement-sourcing.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 14 | `Procurement` (PO/Bills) + `Inventory` (Opening/GRN/QC/Debit Note) | `day-14-procurement-po-bills-receiving-qc.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 15 | `Inventory` (Issue/Transfer/Adjustment/Count/Stock Hub/GL Recon) | `day-15-inventory-operations-gl-recon.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 16 | `Sales Management` (Full O2C, Collections, AR, Revenue, Intercompany) | `day-16-sales-management.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 17 | `Production Management` (BOM, Routing, MRP, Execution, Costing, Overhead) | `day-17-production-management.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 18 | `Project Management` + `Asset Management` | `day-18-projects-assets.md` | ⬜ | ⬜ | ⬜ | 📋 Plan Ready |
| 19 | `Planning & Forecasting` (Portfolio, 11-Tab Workspace, Resources, Construction & WIP) | `day-19-planning-forecasting-construction-wip.md` | ⬜ | ⬜ | ⬜ | ⬜ Pending |
| 20 | `Dashboards` (11 Analytics) + 4 Golden Paths + Full Release Gate | `day-20-dashboards-golden-paths-release.md` | ⬜ | ⬜ | ⬜ | ⬜ Pending |
