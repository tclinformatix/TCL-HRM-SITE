# Day 17 — Production Management (BOM, Routing, MRP, Execution, Costing, Overhead True-Up & Reports)

> **Date:** 2026-12-23 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 17 `page.jsx` routes: 10 submodules + 7 detail views under `src/app/(admin)/production-management/`):**
> - **Setup & Engineering (3 submodules):**
>   - `production-configuration` (one-row-per-company WIP/absorption/variance/spend accounts, `CoProductCostMethod`, `allow_over_production_percent`)
>   - `work-centers` & `work-centers/[id]` (`PLANT`/`LINE`/`MACHINE`/`LABOUR_POOL`, capacity, working days, effective-dated `WorkCenterRate`)
>   - `routings` & `routings/[id]` (ordered `RoutingOperation` steps, setup/run hours, milestone flags)
> - **BOM, Orders & Planning (3 submodules):**
>   - `bom` & `bom/[id]` (`BomFormModal`, `BomCostPanel`, `useBomCostTableConfig`, `useBomTableConfig`)
>   - `production-orders` & `production-orders/[id]` (`ProductionOrderFormModal`, `IssueMaterialsModal`, `OperationLogModal`, `ProductionReceiptModal`, `OrderCostPanel`)
>   - `mrp` & `mrp/[id]` (`MrpRun` explosion & shortage actions: `PRODUCE`/`PURCHASE`/`NONE`)
> - **Shop-Floor Execution, Costing & Reports (4 submodules + shared layer):**
>   - `production-execution` & `production-execution/receipts/[id]` (`ProductionIssue`, `OperationLog`, `ProductionReceipt` queues & receipt detail)
>   - `production-costing` (`ProductionCostSheet` variance analysis & `useProductionCostingTableConfig`)
>   - `overhead-true-up` & `overhead-true-up/[id]` (`TrueUpFormModal`, `TrueUpLinesCard`, `useOverheadTrueUpTableConfig`, `useTrueUpLinesTableConfig`)
>   - `production-reports` (Arch C `ReportHubPage`: `productionReportApi.js`)
>   - `_shared/` (`__tests__/productionContracts.test.js`, `__tests__/productionSchemasAndDetails.test.js`) · Shared API client: `src/components/production/productionApi.js`
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/` — 17 files):**
> - `production/` (16 files): `production-configuration`, `work-centers` (+ `.detail`), `routings` (+ `.detail`), `bom` (+ `.detail`), `production-orders` (+ `.detail`), `production-execution` (+ `.detail`), `production-costing`, `production-overhead` (+ `.detail`), `production-mrp` (+ `.detail`)
> - `erp-reports/production-reports.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000 — mounted at `/api/production/`):**
> - `production/production_setup/models.py`: `CoProductCostMethod` (`:25`), `ProductionAccountingConfig` (`:37`), `WorkCenterKind` (`:107`), `WorkCenter` (`:122`), `RateBasis` (`:176`), `WorkCenterRate` (`:181`), `Routing` (`:211`), `RoutingOperation` (`:245`) · Base paths: `/production-config`, `/work-centers`, `/routings`
> - `production/bom/models.py`: `BOMStatus` (`:33`), `IssueMethod` (`:45`), `OutputType` (`:50`), `BillOfMaterial` (`:55`), `BOMComponent` (`:117`), `BOMOutput` (`:141`) · Base path: `/bom`
> - `production/production_order/models.py`: `OrderStatus` (`:41`), `OrderSource` (`:57`), `OutputRole` (`:64`), `ProductionOrder` (`:71`), `ProductionOrderComponent` (`:161`), `ProductionOrderOperation` (`:185`), `ProductionOrderOutput` (`:221`) · Base path: `/production-orders`
> - `production/execution/models.py`: `IssueKind` (`:38`), `IssueStatus` (`:43`), `ProductionIssue` (`:49`), `ProductionIssueLine` (`:89`), `LogStatus` (`:109`), `OperationLog` (`:114`), `ReceiptStatus` (`:160`), `QCState` (`:171`), `ProductionReceipt` (`:178`), `ProductionReceiptLine` (`:222`) · Base paths: `/production-issues`, `/operation-logs`, `/production-receipts`
> - `production/costing/models.py`: `ProductionCostSheet` (`:32`), `AbsorptionKind` (`:67`), `TrueUpStatus` (`:73`), `OverheadTrueUpRun` (`:85`), `OverheadTrueUpLine` (`:147`) · Base paths: `/production-costing`, `/production-overhead`
> - `production/mrp/models.py`: `MrpRunStatus` (`:28`), `MrpAction` (`:33`), `MrpRun` (`:39`), `MrpLine` (`:74`) · Base path: `/production-mrp`
> - `production/reports/urls.py` (`/api/production/reports/`): `catalogue`, `lookups`, + **9 report slugs** (`preview/`, `pdf/`, `excel/` each): `production-order-register`, `production-output`, `production-yield`, `material-consumption`, `cost-per-unit`, `wip-balance`, `absorption-vs-actual`, `plant-pnl`, `work-center-utilisation`
>
> **Intentional Backend Contracts to Preserve:**
> - **Company query key is `company`** (NOT `company_id`!) across all `/api/production/*` endpoints (`productionApi.js`: `companyParamKey: 'company'`, `updateMethod: 'put'`, `/fetch/`, `/detail/`, `/create/`, `/update/`, `/delete/`, `/get-history/`, `/get-model-history/`).
> - **Singular/custom paths:** `/api/production/bom` (not `/boms`), `/api/production/production-config`, `/api/production/production-overhead`, `/api/production/production-mrp`.
> - **Shared utils URL:** `ERP_PRODUCTION_UTILS_URL` points to `/api/accounting/accounting-utils/journal-entries/utils/`.
> - **Bangladesh default workweek:** `WorkCenter.default_working_days()` returns `[0, 1, 2, 3, 5, 6]` (Saturday–Thursday; Friday off).
>
> **Downstream Consumers:** Day 10 (`accounting` WIP / absorbed / variance journals), Day 13–14 (`procurement` for MRP `PURCHASE` shortages), Day 15 (`stock-management` `PRODUCTION_ISSUE`, `PRODUCTION_RETURN`, `PRODUCTION_RECEIPT`, `BYPRODUCT_RECEIPT`, `SCRAP_RECEIPT`, `PRODUCTION_RECEIPT_REVERSAL`), Day 16 (`sales-orders` `MAKE_TO_ORDER` fulfilment), Day 20 (`dashboards` & `tests/sales-production.spec.js`)

---

## 1. Big Picture: Make-to-Stock, Make-to-Order & Standard/Actual Cost Absorption

Day 14–16 brought raw materials in (`GRN`), tracked warehouse stock (`StockManagement`), and sold finished goods (`SalesOrder` / `Delivery`). **Day 17 executes manufacturing — transforming raw components and conversion hours into finished goods, co-products, by-products, and recoverable scrap while reconciling WIP and plant overhead to the General Ledger:**

1. **Engineering & Rates (`production-configuration`, `work-centers`, `routings`, `bom`):** Defines `ProductionAccountingConfig` (WIP, absorbed labour/machine/overhead, usage/yield variance, overhead variance, scrap loss, and actual spend account sets), `WorkCenter` hierarchy with effective-dated `WorkCenterRate` (`PER_HOUR` / `PER_UNIT`), `Routing` sequences (copied once used by an approved BOM), and versioned `BillOfMaterial` recipes supporting nested producible sub-assemblies, `scrap_percent`, `MANUAL`/`BACKFLUSH` issue methods, and co-/by-product cost splits.
2. **MRP & Production Orders (`mrp`, `production-orders`):** `MrpRun` explodes dated/undated demand against stock and open supply to recommend `PRODUCE`, `PURCHASE`, or `NONE`. `ProductionOrder` freezes the BOM/routing snapshot for `MANUAL`, `SALES_ORDER` (`MAKE_TO_ORDER`), `PROJECT`, or `REPLENISHMENT` demand and steps through signatory approval → `RELEASED` → `IN_PROGRESS` → `COMPLETED` → `CLOSED`.
3. **Shop-Floor Execution (`production-execution` + order modals):** Issues components into WIP (`ProductionIssue` `ISSUE` / `RETURN`, manual or automatic receipt backflush), records labour/machine hours & absorbed costs (`OperationLog`), and receives outputs (`ProductionReceipt`, routing to `QUARANTINE` when `qc_required = True` or straight to `AVAILABLE`).
4. **Order Costing, Overhead True-Up & Reports (`production-costing`, `overhead-true-up`, `production-reports`):** Closing an order produces a `ProductionCostSheet` posting leftover WIP (`material_usage_variance`, `material_price_variance`, `conversion_variance`, `yield_variance`) to `production_variance_account`. At month-end, `OverheadTrueUpRun` compares actual plant cost-center spend (`*_spend_accounts`) against absorbed amounts per `AbsorptionKind` (`LABOUR`, `MACHINE`, `OVERHEAD`) and posts the under-/over-absorbed gap to `overhead_variance_account`.

### View 1: Upstream Demand & Inputs → Day 17 Manufacturing & WIP Loop → Downstream Stock/GL

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM INPUTS (Days 10, 12, 15, 16)                   │
  │  • Day 10: FiscalPeriod, Journals, COA, Cost Centers                    │
  │  • Day 12 & 15: Raw/Sub-assembly Items, UOM, Warehouses & AVAILABLE qty │
  │  • Day 16: Sales Orders (MAKE_TO_ORDER demand)                          │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │         DAY 17: ENGINEERING → MRP → EXECUTION → COSTING & TRUE-UP       │
  │                                                                         │
  │  [1. Engineering]       [2. Plan & Execute]       [3. Close & True-Up]  │
  │  • Production Config    • MRP Run                 • Production Cost     │
  │  • Work Centers + Rates   (PRODUCE/PURCHASE/NONE)   Sheet (variances →  │
  │  • Routings (immutable  • Production Order          prod variance acct) │
  │    after BOM approval)    (snapshot BOM/Routing)  • Overhead True-Up    │
  │  • Versioned BOM        • Issue / Return → WIP      (actual spend vs    │
  │    (nested, scrap %,    • Operation Log (absorb     absorbed L/M/OH)    │
  │     co-/by-products)      labour/machine/OH)      • 9 Production        │
  │                         • Receipt (FG/Co/By/Scrap   Reports (PDF/XLSX)  │
  │                           + optional backflush/QC)                      │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 15: Stock    │      │ Day 10: GL/WIP   │      │ Day 16 & 20: O2C &  │
  │ • PRODUCTION_*   │      │ • Dr WIP / Cr Inv│      │ Analytics           │
  │ • BYPRODUCT_*    │      │ • Dr WIP / Cr Abs│      │ • Fulfil MTO SOs    │
  │ • SCRAP_RECEIPT  │      │ • Dr FG / Cr WIP │      │ • sales-production  │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Document Status Pipelines

```text
  BOM:              DRAFT → PENDING_APPROVAL → APPROVED → SUPERSEDED (by v+1) / ARCHIVED
                      └─► REJECTED (editable)

  Production Order: DRAFT → PENDING_APPROVAL → APPROVED → RELEASED → IN_PROGRESS → COMPLETED → CLOSED
                      └─► REJECTED / CANCELLED

  Issue / Return:   DRAFT → POSTED (or CANCELLED)
  Operation Log:    POSTED (or CANCELLED)
  Prod Receipt:     DRAFT → PENDING_APPROVAL → POSTED (or REJECTED / CANCELLED)
                      └─ QCState: NOT_REQUIRED | PENDING (QUARANTINE) → RELEASED / REJECTED
  MRP Run:          COMPLETED → ARCHIVED
  Overhead True-Up: DRAFT → PENDING_APPROVAL → POSTED (or REJECTED / CANCELLED)
```

---

## 2. Deep Dive: Every Part, Relations & Key Edge Cases

---

### Part 1 — Production Setup (`production-configuration`, `work-centers`, `routings`)

- **Backend:** `production/production_setup/models.py` (`ProductionAccountingConfig`, `CoProductCostMethod` [`BOM_SHARE`/`QUANTITY`], `WorkCenter`, `WorkCenterKind`, `WorkCenterRate` [`PER_HOUR`/`PER_UNIT`], `Routing`, `RoutingOperation`).
- **Frontend:** `production-configuration/`, `work-centers/` (+ `[id]`), `routings/` (+ `[id]`).
- **Tests:** `productionConfiguration.test.js`, `src/__tests__/productionSetup.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Spend vs Absorbed Account Sets** | `labour_spend_accounts`, `machine_spend_accounts`, and `overhead_spend_accounts` (M2M) drive period true-up comparison against `absorbed_*_account` contra-expense balances. |
| 2 | **Effective-Dated `WorkCenterRate`** | Unique `(work_center, valid_from)` constraint; `OperationLog` picks the rate active on `log_date`. |
| 3 | **Routing Immutability After BOM Approval** | Once an `APPROVED` BOM uses a `Routing`, it is copied rather than mutated in place to preserve historical standards. |
| 4 | **Default Working Days** | `default_working_days()` defaults to `[0, 1, 2, 3, 5, 6]` (Sat–Thu; Friday off). `hours_per_day` bounded `0..24`. |

---

### Part 2 — Bills of Material (`bom`, `[id]`)

- **Backend:** `production/bom/models.py` (`BOMStatus`, `IssueMethod` [`MANUAL`/`BACKFLUSH`], `OutputType` [`CO_PRODUCT`/`BY_PRODUCT`], `BillOfMaterial`, `BOMComponent`, `BOMOutput`).
- **Frontend:** `bom/` (+ `[id]`, `BomFormModal`, `BomCostPanel`, `useBomCostTableConfig`, `useBomTableConfig`).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Version Supersession** | Approving version `n+1` automatically flips version `n` to `SUPERSEDED`; only `APPROVED` BOMs can explode, cost, or drive orders. |
| 2 | **Nested Sub-Assemblies & Scrap %** | Gross component need is `quantity × (1 + scrap_percent/100)` (`scrap_percent` max `99`); producible components recurse through their own default `APPROVED` BOM. |
| 3 | **Co-Product & By-Product Costing** | `main_cost_share = 100 - sum(co_product.cost_share_percent)`; by-products credit `recovery_unit_value` off batch cost before allocating to main/co-products. |

---

### Part 3 — MRP & Production Orders (`mrp`, `production-orders`)

- **Backend:** `production/mrp/models.py` (`MrpRun`, `MrpLine`, `MrpRunStatus`, `MrpAction`), `production/production_order/models.py` (`ProductionOrder`, `ProductionOrderComponent`, `ProductionOrderOperation`, `ProductionOrderOutput`, `OrderStatus`, `OrderSource`, `OutputRole`).
- **Frontend:** `mrp/` (+ `[id]`), `production-orders/` (+ `[id]`, `ProductionOrderFormModal`, `IssueMaterialsModal`, `OperationLogModal`, `ProductionReceiptModal`, `OrderCostPanel`).
- **Tests:** `src/__tests__/productionPlanning.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **MRP Horizon & Action Classification** | Demand dated after `horizon_date` is excluded (undated demand always counts); shortages emit `PRODUCE` (has BOM) or `PURCHASE` (buy item), covered demand emits `NONE`. |
| 2 | **Order Sources (`OrderSource`)** | Supports `MANUAL`, `SALES_ORDER` (`MAKE_TO_ORDER` link to Day 16), `PROJECT`, and `REPLENISHMENT`. |
| 3 | **Over-Production Cap** | Receipt quantities exceeding planned order qty beyond `ProductionAccountingConfig.allow_over_production_percent` (default `10%`) are rejected (`400`). |

---

### Part 4 — Shop-Floor Execution (`production-execution`, `production-execution/receipts/[id]`)

- **Backend:** `production/execution/models.py` (`ProductionIssue` [`PIS`/`PRT`], `IssueKind` [`ISSUE`/`RETURN`], `OperationLog` [`POL`], `ProductionReceipt`, `ReceiptStatus`, `QCState`).
- **Frontend:** `production-execution/` (`page.jsx` hub + `receipts/[id]/page.jsx`) + execution modals on `production-orders/[id]`.
- **Tests:** `src/__tests__/productionExecution.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Issue vs Return (`PIS` / `PRT`)** | `ISSUE` withdraws `AVAILABLE` stock (`PRODUCTION_ISSUE`, `Dr WIP / Cr Inventory`); `RETURN` puts unused components back (`PRODUCTION_RETURN`, `Dr Inventory / Cr WIP`). |
| 2 | **Backflush on Receipt** | `BACKFLUSH` BOM components auto-generate a linked `ProductionIssue` (`receipt` FK set) when the `ProductionReceipt` posts. |
| 3 | **QC Quarantine Gate (`qc_required`)** | When `qc_required = True`, outputs enter `QUARANTINE` (`QCState.PENDING`) until Day 14 QC releases them (`RELEASED`) or rejects them (`REJECTED`). |
| 4 | **Operation Log Absorption** | `OperationLog` posts `Dr WIP / Cr Absorbed Labour / Machine / Overhead` using the active `WorkCenterRate` (`PER_HOUR` or `PER_UNIT`). |

---

### Part 5 — Costing, Overhead True-Up & Production Reports (`production-costing`, `overhead-true-up`, `production-reports`)

- **Backend:** `production/costing/models.py` (`ProductionCostSheet`, `AbsorptionKind`, `TrueUpStatus`, `OverheadTrueUpRun`, `OverheadTrueUpLine`), `production/reports/urls.py` (`catalogue`, `lookups`, + 9 report slugs).
- **Frontend:** `production-costing/`, `overhead-true-up/` (+ `[id]`, `TrueUpFormModal`, `TrueUpLinesCard`), `production-reports/` (`ReportHubPage`).
- **Tests:** `productionCosting.test.js`, `productionReports.test.js`, `src/__tests__/productionDashboard.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Order Close Variance Settlement** | Closing creates a `ProductionCostSheet` breaking down `material_usage_variance`, `material_price_variance`, `conversion_variance`, and `yield_variance`; residual WIP clears to `production_variance_account`. |
| 2 | **Under- vs Over-Absorbed Overhead** | Under-absorbed (actual spend > absorbed): `Dr overhead_variance_account / Cr absorbed_<kind>`; over-absorbed posts the inverse. |
| 3 | **9 Production Reports (`preview`/`pdf`/`excel`)** | Every slug in `REPORT_VIEWSETS` serves JSON preview, inline PDF, and `.xlsx` download with live formulas/charts. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Read-Only Smoke Checks (Covered by `tests/sales-production.spec.js`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Setup & BOM** | Visit `production-configuration`, `work-centers` (+ `[id]`), `routings` (+ `[id]`), `bom` (+ `[id]`, inspect `BomCostPanel`). | All APIs return `200`; `company=` param sent (not `company_id`); zero React warnings/overflow. |
| **A2. Orders, Execution & MRP** | Visit `production-orders` (+ first `TCL-PRO-*` detail), `production-execution` (+ receipt detail if present), `mrp` (+ `[id]`). | Zero `4xx`/`5xx` (permission `403`s skipped by spec); modals open & close cleanly without nested `<form>`s. |
| **A3. Costing, True-Up & Reports** | Visit `production-costing`, `overhead-true-up` (+ `[id]`), `production-reports` (preview 1 report + verify export endpoint). | Totals render cleanly without NaN; dark mode & responsive scroll clean. |

### Suite B — Click-by-Click Transactional Manufacturing Procedures *(non-prod/disposable DB)*

| Step | Action to Perform | Expected DB, Stock, WIP & GL Outcomes |
|---|---|---|
| **B1. Configure & Approve BOM v1** | Ensure `ProductionAccountingConfig` accounts are set, create a `WorkCenter` with a `WorkCenterRate` (`PER_HOUR`), create a `Routing`, then create & approve a `BillOfMaterial` (`output_qty = 1`, 2 components: 1 `MANUAL`, 1 `BACKFLUSH`, optional by-product). | `BillOfMaterial.status` → `APPROVED`; `BomCostPanel` shows material + conversion cost; approving `v2` marks `v1` `SUPERSEDED`. |
| **B2. MRP → Production Order Release** | Run `MRP` with demand exceeding on-hand stock → confirm `MrpLine.action = PRODUCE` (or `PURCHASE` for raw items). Create a `ProductionOrder` (`qty 10`), submit, approve, and release (`RELEASED`). | `ProductionOrder.status` → `RELEASED`; component/operation/output snapshot frozen. **Stock/GL:** unchanged until execution. |
| **B3. Issue Materials & Log Operations** | From `production-orders/[id]`, open `IssueMaterialsModal` and post `MANUAL` component issue (`PIS`); test returning unused qty (`PRT`). Open `OperationLogModal` and post labour/machine hours (`POL`). | **Stock:** `PRODUCTION_ISSUE` / `PRODUCTION_RETURN` in Day 15 ledger. **GL:** `Dr WIP / Cr Inventory` (issue), `Dr WIP / Cr Absorbed L/M/OH` (op log). |
| **B4. Receive Finished Goods (+ Backflush/QC)** | Open `ProductionReceiptModal`, receive `qty 10` (also verify `> 10 × (1 + allow_over_production_percent%)` returns `400`). Test with `qc_required = True` and `False`. | **Stock:** `PRODUCTION_RECEIPT` (plus `BYPRODUCT_RECEIPT`/`SCRAP_RECEIPT` if configured); `BACKFLUSH` auto-creates linked `ProductionIssue`; `qc_required = True` puts output in `QUARANTINE` (`QCState.PENDING`). **GL:** `Dr FG Inventory / Cr WIP`. |
| **B5. Close Order & Post Overhead True-Up** | Complete & close the order → inspect `ProductionCostSheet` in `production-costing`. Open `overhead-true-up` → create a period run (`TrueUpFormModal`) → inspect `TrueUpLinesCard` → submit & post (`POSTED`). | **Cost Sheet:** clears residual WIP to `production_variance_account`. **True-Up:** `OverheadTrueUpRun.status` → `POSTED`, posting under-/over-absorbed gap to `overhead_variance_account`. Day 15 `gl-reconciliation` stays balanced. |

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 17 Frontend Unit Tests (5 local + 4 root production suites + 2 guards = 11 suites)
npx vitest run `
  "src/app/(admin)/production-management/_shared/__tests__/productionContracts.test.js" `
  "src/app/(admin)/production-management/_shared/__tests__/productionSchemasAndDetails.test.js" `
  "src/app/(admin)/production-management/production-configuration/__tests__/productionConfiguration.test.js" `
  "src/app/(admin)/production-management/production-costing/__tests__/productionCosting.test.js" `
  "src/app/(admin)/production-management/production-reports/__tests__/productionReports.test.js" `
  "src/__tests__/productionDashboard.test.js" `
  "src/__tests__/productionExecution.test.js" `
  "src/__tests__/productionPlanning.test.js" `
  "src/__tests__/productionSetup.test.js" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/production-management"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (existing read-only sweep; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
$env:E2E_COMPANY_ID="<erp_company_uuid>"
npx playwright test tests/sales-production.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 17 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-17-production-management.md` created from `20-DAY-PLAN.md` and grounded in all 10 submodules / 17 `page.jsx` routes (`TCL-HRM-SITE`), 17 guidance files, 11 Vitest suites, and ERP backend models/routers (`TCL-NEXORA-ERP-API/production/`).
- **Stage 2 (Day 17 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/sales-production.spec.js` + transactional manufacturing smoke):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit all 10 Day 17 production submodules, run all 11 unit suites + CodeRabbit, and re-run `tests/sales-production.spec.js` with `E2E_COMPANY_ID`)
