# Day 15 — Inventory Operations (Material Issue, Transfer, Adjustment, Physical Count), Stock Management Hub, GL Reconciliation & Reports

> **Date:** 2026-12-23 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 12 routes across 7 submodules under `src/app/(admin)/inventory-management/`):**
> - `material-issue` & `material-issue/[id]` (Arch A/D: `MaterialIssueCreateModal`, `CreateFromGrnModal`, `MaterialIssueEditHeaderModal`, `LineEditorModal`, `LineItemsTable`, `materialIssueApi.js`, 2 table-config hooks)
> - `stock-transfer` & `stock-transfer/[id]` (Arch A/D: `StockTransferCreateModal`, `LineEditorModal`, `LineItemsTable`, `stockTransferApi.js`, 2 table-config hooks)
> - `stock-adjustment` & `stock-adjustment/[id]` (Arch A/D hub: `StockAdjustmentManagement` hosting `PhysicalCountTab` [default tab] + `StockAdjustmentTab`, `PhysicalCountCreateModal`, `StockAdjustmentCreateModal`, `LineEditorModal`, `LineItemsTable`, `physicalCountApi.js`, `stockAdjustmentApi.js`, 3 table-config hooks)
> - `physical-count` & `physical-count/[id]` (redirect `page.jsx` → `/inventory-management/stock-adjustment?tab=physical-count` preserving `company`/`company_id`; dedicated `[id]` detail view with `PhysicalCountGenerateModal`, `usePhysicalCountLineItemsTable`)
> - `stock-management` (Arch B/C Hub via `CrudWorkspaceHub`: `balance` [`StockBalanceTab`], `ledger` [`StockLedgerTab`], `analytics` [`StockAnalyticsTab` → `ValuationAnalyticsView`, `AgingAnalyticsView`, `AbcAnalyticsView`, `GlReconAnalyticsView`], `stock-managementApi.js` [preserve exact filename!], 3 table-config hooks)
> - `gl-reconciliation` & `gl-reconciliation/[id]` (Arch A/D Hub via `CrudWorkspaceHub`: `preview` [`PreviewTab`], `reconciliations` [`ReconciliationListTab`], `control-accounts` [`ControlAccountsTab`], `CreateReconciliationModal`, `RouteLineModal`, `ThreeWayBridge`, `VarianceWaterfall`, `reconHelpers.js`, `glReconciliationApi.js`, `useReconciliationTableConfig`)
> - `inventory-reports` (Arch C `ReportHubPage`: `inventoryReportApi.js`, `utils/useInventoryReportExport.js`, 3 interactive explorers — `StockLedgerReport`, `ValuationReport`, `GLReconciliationReport` — plus backend report catalogue)
> - *Upstream config cross-reference (Day 12):* `adjustment-reason-accounts` (`StockAdjustmentReasonAccount` maps each `StockAdjustmentReason` → GL account)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/`):**
> - `inventory/material-issue.guide.js`, `inventory/material-issue.detail.guide.js`, `inventory/stock-transfer.guide.js`, `inventory/stock-transfer.detail.guide.js`
> - `inventory/stock-adjustment.guide.js`, `inventory/stock-adjustment.detail.guide.js`, `inventory/physical-count.guide.js`, `inventory/physical-count.detail.guide.js`
> - `inventory/stock-management.guide.js`, `inventory/warehouse-stock-balance.guide.js`, `inventory/inventory-stock-ledger.guide.js`, `inventory/stock-analytics.guide.js`
> - `inventory/inventory-gl-reconciliation.guide.js`, `inventory/inventory-gl-reconciliation.detail.guide.js`, `inventory/adjustment-reason-accounts.guide.js`
> - `erp-reports/inventory-reports.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000 — `inventory_management/`):**
> - `material_issue/models.py`: `MaterialIssueStatus` (`:12`), `SourceLinkBasis` (`:20`), `MaterialIssue` (`:37`), `MaterialIssueLineItem` (`:265`), `MaterialIssueLineSource` (`:403`) · `urls.py`: `material-issue/lookups`, `material-issue/bulk` (*before* `material-issue`), sibling `material-issue-export`, `material-issue`
> - `stock_transfer/models.py`: `StockTransferStatus` (`:15`), `StockTransfer` (`:23`), `StockTransferLineItem` (`:198`), `StockTransferLineSource` (`:315`) (reuses `SourceLinkBasis`) · `urls.py`: sibling `stock-transfer-export`, `stock-transfer`
> - `stock_adjustment/models.py`: `StockAdjustmentStatus` (`:12`), `AdjustmentDirection` (`:20`), `StockAdjustmentReason` (`:25`), `StockAdjustment` (`:57`), `StockAdjustmentLineItem` (`:206`), `StockAdjustmentReasonAccount` (`:290`), `PhysicalCount` (`:347`), `PhysicalCountLineItem` (`:427`) · `urls.py`: sibling `stock-adjustment-export`, `stock-adjustment`, `physical-count`, `reason-account`
> - `stock_management/models.py`: `StockStatus` (`:11`), `StockMovementType` (`:22` — 27 types), `InventoryStockLedger` (`:61`), `StockCostLayer` (`:304`), `StockLedgerSerial` (`:363`), `WarehouseStockBalance` (`:394`), `StockReservation` (`:494`) · `urls.py`: `balance`, `ledger`, `analytics`
> - `gl_reconciliation/models.py`: `MATERIALITY = Decimal('0.005')` (`:40`), `ReconciliationStatus` (`:43`), `VarianceBucket` (`:52`), `DIAGNOSTIC_BUCKETS`, `GL_VARIANCE_BUCKETS`, `RoutedDocumentType` (`:99`), `InventoryControlAccount` (`:108`), `InventoryGLReconciliation` (`:171`), `InventoryReconciliationLine` (`:352`), `InventoryReconciliationAction` (`:423`) · `urls.py`: `reconciliation`, `control-account`
> - `reports/urls.py`: `catalogue` + 27 report endpoints (`stock-on-hand`, `valuation`, `ageing`, `warehouse-distribution`, `stock-summary`, `ledger-register`, `stock-card`, `consumption`, `grn-register`, `transfer-register`, `adjustment-register`, `reorder`, `dead-stock`, `count-variance`, `qc-register`, `batch-expiry`, `serial-register`, `reserved-stock`, `abc-analysis`, `turnover`, `gl-reconciliation`, `uom`, `item-category`, `item-subcategory`, `item-master`, `warehouse`, `bin`)
>
> **Intentional Backend Contracts & Naming to Preserve:**
> - `material-issue/lookups` & `material-issue/bulk` registered *before* `material-issue`; sibling `material-issue-export`, `stock-transfer-export`, `stock-adjustment-export` prefixes (avoid `{pk}` UUID `404` traps)
> - `stock-managementApi.js` filename (mirrors `opening-stockApi.js`); legacy positional `list(companyId, pageSize, page, filters)` helper on `glReconciliationApi`
> - `physical-count` route intentionally redirects to `/inventory-management/stock-adjustment?tab=physical-count` while `[id]` stays a standalone detail page
>
> **Downstream Consumers:** Day 16 (`sales-management` `SALES_ISSUE`/`SALES_RETURN` movements), Day 17 (`production-management` `PRODUCTION_ISSUE`/`RETURN`/`RECEIPT`), Day 18–19 (`project`/`planning-forecasting` site consumption & WIP actuals), Day 20 (`dashboards/inventory` + `tests/inventory-analytics-dashboard.spec.js` + Golden Path P2P-to-GL E2E)

---

## 1. Big Picture: How Day 15 Moves, Counts, Values & Reconciles Inventory

Day 14 brought goods **into** warehouses via Opening Stock, GRN, and QC release. **Day 15 completes the Inventory Control cycle — consuming and relocating `AVAILABLE` stock, reconciling physical counts via reasoned adjustments, exposing live balance/ledger/analytics hubs, and mathematically tying Stock Subledger ↔ General Ledger:**

1. **Outbound Consumption & Inter-Warehouse Moves (`material-issue`, `stock-transfer` — Arch A/D):** Only `AVAILABLE` stock (never `QUARANTINE`/`REJECTED`) can leave a warehouse. `MaterialIssue` consumes stock out to a project / cost center (`Dr COGS/Expense / Cr Inventory` at weighted-average cost), optionally seeded from an approved requisition or directly from a GRN (`CreateFromGrnModal`). `StockTransfer` relocates stock across warehouses within the same company at source weighted-average cost (zero net GL impact; subledger shifts between warehouses). Both record auditable GRN provenance via `SourceLinkBasis`.
2. **Physical Counts & Reasoned Adjustments (`physical-count`, `stock-adjustment` — Arch A/D Hub):** `StockAdjustmentManagement` defaults to the `Physical Count` tab (redirecting legacy `/inventory-management/physical-count` visits there) to capture blind/cycle counts and generate `COUNT_VARIANCE` adjustments. `StockAdjustment` enforces strict `LOSS_REASONS` (`OUT`-only) and `GAIN_REASONS` (`IN`-only) direction guards and posts to the GL account configured in `adjustment-reason-accounts` (Day 12).
3. **Stock Management Hub & Reports (`stock-management`, `inventory-reports` — Arch B/C):** Consolidates `WarehouseStockBalance` (cached on-hand per warehouse/status), append-only `InventoryStockLedger` (27 `StockMovementType` values + running balances), and 4 analytics sub-views (`Valuation`, `Aging`, `ABC`, `GL Recon`). `inventory-reports` mounts 3 interactive explorers alongside all 27 backend report endpoints.
4. **Inventory ↔ GL Reconciliation (`gl-reconciliation` — Arch A/D Hub):** Runs a formal 3-way tie-out (**Balance Cache ↔ Stock Ledger ↔ GL Control Accounts**) with `MATERIALITY = 0.005`, an append-only `InventoryControlAccount` registry, deterministic Leg A (diagnostic) vs Leg B (GL variance waterfall) bucketing, and line-level corrective routing (`STOCK_ADJUSTMENT`, `JOURNAL_ENTRY`, or `EXISTING_VOUCHER`).

### View 1: Inbound Stock (Day 14) → Day 15 Movement, Valuation & GL Tie-Out

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM SOURCES (Days 10, 12, 13, 14)                  │
  │  • Day 10: Open FiscalPeriod, Journals & COA Control Accounts           │
  │  • Day 12: Items, Warehouses/Bins, AdjustmentReasonAccount mappings     │
  │  • Day 13: Approved Requisitions (seed MaterialIssue)                   │
  │  • Day 14: OpeningStock, GRN (AVAILABLE / QUARANTINE), QC Release/Scrap │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │        DAY 15: INVENTORY OPERATIONS, LEDGER & GL RECONCILIATION         │
  │                                                                         │
  │  [1. Movements]            [2. Count & Adjust]      [3. Truth & Recon]  │
  │  • Material Issue          • Physical Count         • Stock Mgmt Hub    │
  │    (AVAILABLE → Project/     (generates variance)     (Balance / Ledger │
  │     Cost Center; Dr Exp /  • Stock Adjustment         / Valuation, Age, │
  │     Cr Inventory)            (LOSS=OUT, GAIN=IN;      ABC, GL Recon)    │
  │  • Stock Transfer             uses ReasonAccount)   • GL Reconciliation │
  │    (WH-A → WH-B; net 0 GL)                          • Inventory Reports │
  │  • SourceLinkBasis audit                              (3 Explorers + 27 │
  │    (EXPLICIT/FIFO/BATCH/                              backend reports)  │
  │     UNTRACEABLE)                                                        │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 16–17: O2C & │      │ Day 18–19: Site  │      │ Day 20: Analytics   │
  │ Production       │      │ Projects & WIP   │      │ • Inventory Dash    │
  │ • Sales Issues   │      │ • Material Cost  │      │ • Golden Path       │
  │ • WIP Consume    │      │   Actuals        │      │   Stock ↔ GL E2E    │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Document Lifecycles & Three-Way Reconciliation Bridge

```text
  Material Issue / Stock Transfer / Stock Adjustment:
    DRAFT → PENDING_APPROVAL → APPROVED (or REJECTED / REVERSED)

  GL Reconciliation:
    DRAFT → IN_PROGRESS → PENDING_APPROVAL → CLOSED (or REJECTED / REOPENED)

  3-Way Tie-Out (ThreeWayBridge & VarianceWaterfall):
    Balance Cache  ◄── Leg A (Diagnostic, NEVER netted vs GL!) ──►  Stock Ledger
                         • LEDGER_VS_BALANCE
                         • ZERO_QTY_RESIDUAL
    Stock Ledger   ◄── Leg B (Ordered GL Variance Waterfall)   ──►  GL Control Accounts
                         1. UNPOSTED_VOUCHER         (→ EXISTING_VOUCHER)
                         2. STOCK_WITHOUT_VOUCHER    (→ JOURNAL_ENTRY)
                         3. PERIOD_CUTOFF            (timing difference)
                         4. OUT_OF_REGISTRY_ACCOUNT  (→ register ControlAccount)
                         5. VOUCHER_WITHOUT_STOCK    (→ STOCK_ADJUSTMENT)
                         =  RESIDUAL                 (materiality: 0.005)
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Material Issue (`material-issue`, `[id]` — Arch A/D)

**Business Problem Solved:** Issues `AVAILABLE` warehouse stock to a project or cost center (free-form, from an approved requisition, or directly from a GRN via `CreateFromGrnModal`), tracking auditable GRN provenance and posting `Dr COGS/Expense / Cr Inventory` at weighted-average cost.

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/material_issue/`):**
  - Models: `MaterialIssueStatus` (`:12` — 5 states), `SourceLinkBasis` (`:20` — `EXPLICIT`, `FIFO_LAYER`, `BATCH`, `UNTRACEABLE`), `MaterialIssue` (`:37`), `MaterialIssueLineItem` (`:265`), `MaterialIssueLineSource` (`:403`).
  - Routes (`urls.py`): `material-issue/lookups/*` & `material-issue/bulk/*` registered *before* `material-issue/*`, plus sibling `material-issue-export/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/material-issue/`):**
  - Arch A/D (`page.jsx`, `[id]/page.jsx`, `MaterialIssueCreateModal`, `CreateFromGrnModal`, `MaterialIssueEditHeaderModal`, `LineEditorModal`, `LineItemsTable`, `materialIssueApi.js`, 2 table-config hooks).
  - Guidance: `material-issue.guide.js`, `material-issue.detail.guide.js`. Tests: `materialIssue.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **`AVAILABLE`-Only Consumption Guard** | `QUARANTINE` or `REJECTED` quantities cannot be issued; attempting to issue more than `AVAILABLE` fails with `400` inline validation. |
| 2 | **Provenance Honesty (`SourceLinkBasis`)** | Explicit GRN issues tag `EXPLICIT`; FIFO/batch consumption tags `FIFO_LAYER`/`BATCH`; commingled weighted-average non-batch stock tags `UNTRACEABLE` (never fabricates a receipt link). |
| 3 | **Router Ordering & Export Prefix** | `material-issue/lookups`, `material-issue/bulk`, and sibling `material-issue-export` must resolve without `{pk}` UUID `404` traps. |
| 4 | **Reversal Symmetry** | Reversing an `APPROVED` issue creates `MATERIAL_ISSUE_REVERSAL` ledger entries and reversing GL entries; `REVERSED` rows stay immutable for audit. |

---

### Part 2 — Stock Transfer (`stock-transfer`, `[id]` — Arch A/D)

**Business Problem Solved:** Relocates `AVAILABLE` stock between warehouses within the same company while preserving weighted-average carrying value (net GL impact = `0`; only per-warehouse subledger balances shift) and maintaining `SourceLinkBasis` provenance (reused from `material_issue`).

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/stock_transfer/`):**
  - Models: `StockTransferStatus` (`:15` — 5 states), `StockTransfer` (`:23`), `StockTransferLineItem` (`:198`), `StockTransferLineSource` (`:315`).
  - Routes (`urls.py`): sibling `stock-transfer-export/*`, `stock-transfer/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/stock-transfer/`):**
  - Arch A/D (`page.jsx`, `[id]/page.jsx`, `StockTransferCreateModal`, `LineEditorModal`, `LineItemsTable`, `stockTransferApi.js`, 2 table-config hooks).
  - Guidance: `stock-transfer.guide.js`, `stock-transfer.detail.guide.js`. Tests: `stockTransfer.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Source ≠ Destination & Same-Company Guard** | Transferring from a warehouse to itself or across different companies returns `400`. |
| 2 | **Paired Ledger Movements** | Approval emits paired `INTERNAL_TRANSFER_OUT` (source WH) and `INTERNAL_TRANSFER_IN` (destination WH) rows at identical cost, keeping total inventory GL untouched. |
| 3 | **Reversal Symmetry** | `REVERSED` reverses both warehouse legs cleanly without negative balance drift. |

---

### Part 3 — Physical Count & Stock Adjustment (`stock-adjustment`, `physical-count` — Arch A/D Hub)

**Business Problem Solved:** Captures physical warehouse counts, computes variance against book `AVAILABLE` quantities, and generates reasoned write-on (`IN`) / write-off (`OUT`) adjustments mapped to configured GL accounts (`adjustment-reason-accounts`).

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/stock_adjustment/`):**
  - Models: `StockAdjustmentStatus` (`:12` — 5 states), `AdjustmentDirection` (`:20` — `IN`/`OUT`), `StockAdjustmentReason` (`:25` — 10 codes: `THEFT`, `DAMAGE`, `EXPIRY`, `SPOILAGE`, `SHRINKAGE`, `OBSOLESCENCE`, `COUNT_VARIANCE`, `FOUND_STOCK`, `REVALUATION`, `OTHER`), `StockAdjustment` (`:57`), `StockAdjustmentLineItem` (`:206`), `StockAdjustmentReasonAccount` (`:290`), `PhysicalCount` (`:347`), `PhysicalCountLineItem` (`:427`).
  - Routes (`urls.py`): sibling `stock-adjustment-export/*`, `stock-adjustment/*`, `physical-count/*`, `reason-account/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/`):**
  - `stock-adjustment/`: `StockAdjustmentManagement` (`CrudWorkspaceHub`, default tab `physical-count`) hosts `PhysicalCountTab` + `StockAdjustmentTab`, plus `[id]/page.jsx`.
  - `physical-count/`: `page.jsx` redirects to `/inventory-management/stock-adjustment?tab=physical-count` preserving `company`/`company_id`; `[id]/page.jsx` renders count lines and `PhysicalCountGenerateModal`.
  - Guidance: `stock-adjustment*.guide.js`, `physical-count*.guide.js`, `adjustment-reason-accounts.guide.js`. Tests: `stockAdjustment.test.js`, `physicalCount.test.js`, `reasonAccount.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Reason ↔ Direction Guard** | `LOSS_REASONS` (`THEFT`, `DAMAGE`, `EXPIRY`, `SPOILAGE`, `SHRINKAGE`, `OBSOLESCENCE`) only allow `OUT`; `GAIN_REASONS` (`FOUND_STOCK`) only allow `IN`; `COUNT_VARIANCE`, `REVALUATION`, `OTHER` may mix directions. |
| 2 | **Reason-Account GL Mapping** | Missing `StockAdjustmentReasonAccount` for the chosen reason/company blocks approval with a clear actionable error linking back to `adjustment-reason-accounts`. |
| 3 | **Physical Count Redirect & Variance Generation** | Legacy `/inventory-management/physical-count?company=X` redirects cleanly to `?tab=physical-count&company=X`; generating an adjustment from a count links variance lines without duplicating on re-click. |

---

### Part 4 — Stock Management Hub (`stock-management` — Arch B/C Hub)

**Business Problem Solved:** Provides the single operational truth for inventory balances, immutable movement history, and multi-dimensional analytics (Valuation, Aging, ABC Classification, GL Recon snapshot).

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/stock_management/`):**
  - Models: `StockStatus` (`:11` — `AVAILABLE`, `QUARANTINE`, `REJECTED`), `StockMovementType` (`:22` — 27 types including `VALUE_ADJUSTMENT_OUT`), `InventoryStockLedger` (`:61`), `StockCostLayer` (`:304`), `StockLedgerSerial` (`:363`), `WarehouseStockBalance` (`:394`), `StockReservation` (`:494`).
  - Routes (`urls.py`): `balance/*`, `ledger/*`, `analytics/*` (`valuation`, `aging`, `abc`, `gl-reconciliation`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/stock-management/`):**
  - `page.jsx` renders `CrudWorkspaceHub` with 3 lazy tabs (`balance`, `ledger`, `analytics`). `StockAnalyticsTab` hosts 4 sub-tabs using `useThemeMode` + `getAnalyticsThemeTokens` (light/dark aware charts) and `useCompanySolver` (`autoSelectFirst: true, syncUrl: true, urlKey: 'company_id'`).
  - Guidance: `stock-management.guide.js`, `warehouse-stock-balance.guide.js`, `inventory-stock-ledger.guide.js`, `stock-analytics.guide.js`. Tests: `stockManagement.test.js`, `phase63WorkspaceHubs.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Append-Only Ledger & `VALUE_ADJUSTMENT_OUT`** | `InventoryStockLedger` rows are never mutated/deleted; value-only QC write-downs use `VALUE_ADJUSTMENT_OUT` (qty `0`) so consumption reports never mistake revaluation for physical issue. |
| 2 | **Company URL Sync (`company_id`)** | Switching company or clicking "Investigate" in `StockAnalyticsTab` preserves `company_id` when navigating to `?tab=ledger`. |
| 3 | **Analytics Theme & Debounced Search** | Valuation search debounces 450ms and resets page on company change; charts adapt cleanly between light and dark mode (`useThemeMode`). |

---

### Part 5 — Inventory GL Reconciliation (`gl-reconciliation`, `[id]` — Arch A/D Hub)

**Business Problem Solved:** Proves that the inventory subledger ties out to GL control accounts every period, separating subledger cache defects (Leg A) from genuine GL posting variances (Leg B), and routing each discrepancy line to the exact corrective document.

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/gl_reconciliation/`):**
  - Models: `MATERIALITY = Decimal('0.005')` (`:40`), `ReconciliationStatus` (`:43` — 6 states: `DRAFT`, `IN_PROGRESS`, `PENDING_APPROVAL`, `CLOSED`, `REOPENED`, `REJECTED`), `VarianceBucket` (`:52`), `DIAGNOSTIC_BUCKETS` (`LEDGER_VS_BALANCE`, `ZERO_QTY_RESIDUAL`, `NON_AVAILABLE_STATUS`), `GL_VARIANCE_BUCKETS` (evaluated in strict order so no source doc is double-counted), `RoutedDocumentType` (`:99` — `STOCK_ADJUSTMENT`, `JOURNAL_ENTRY`, `EXISTING_VOUCHER`), `InventoryControlAccount` (`:108`), `InventoryGLReconciliation` (`:171`), `InventoryReconciliationLine` (`:352`), `InventoryReconciliationAction` (`:423`).
  - Routes (`urls.py`): `reconciliation/*` (`preview`, `fetch`, `detail`, `run`, `submit`, `approve`, `reject`, `reopen`, `override`, `route-line`), `control-account/*` (`fetch`, `unregistered`, `seed`, `create`, `update`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/gl-reconciliation/`):**
  - `page.jsx`: `CrudWorkspaceHub` with `preview` (`Live Position`), `reconciliations`, and `control-accounts` tabs; `[id]/page.jsx` renders `ThreeWayBridge`, `VarianceWaterfall`, and `RouteLineModal`.
  - Guidance: `inventory-gl-reconciliation.guide.js`, `inventory-gl-reconciliation.detail.guide.js`. Tests: `glReconciliation.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Leg A vs Leg B Separation** | `DIAGNOSTIC_BUCKETS` (`LEDGER_VS_BALANCE`, `ZERO_QTY_RESIDUAL`, `NON_AVAILABLE_STATUS`) are **never** subtracted from `gross_variance` (Ledger − GL), preventing hidden unexplained residuals. |
| 2 | **Append-Only Control Account Registry** | Re-pointing `ItemCategory.inventory_account` never hides historical postings on old accounts; `unregistered/` surfaces inventory postings hitting unregistered accounts (`OUT_OF_REGISTRY_ACCOUNT`), and `seed` supports `dry_run`. |
| 3 | **Safe Document Routing (`RoutedDocumentType`)** | `UNPOSTED_VOUCHER` routes to `EXISTING_VOUCHER` (links to existing voucher to prevent double-posting!); `STOCK_WITHOUT_VOUCHER` → `JOURNAL_ENTRY`; `VOUCHER_WITHOUT_STOCK` → `STOCK_ADJUSTMENT`. |
| 4 | **Materiality & Override Governance** | Variances above `0.005` require resolution or explicit `override_reason` (`override/`) before `CLOSED`; `CLOSED` records can only be changed via `reopen/`. |

---

### Part 6 — Inventory Reports Hub (`inventory-reports` — Arch C)

**Business Problem Solved:** Exposes all 27 inventory register/valuation/compliance reports alongside 3 interactive drill-down explorers inside the shared `ReportHubPage` engine with PDF/Excel export (`useInventoryReportExport`).

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/reports/urls.py`):** `catalogue` + 27 report endpoints (on-hand, valuation, ageing, warehouse distribution, summary, ledger register, stock card, consumption, GRN/transfer/adjustment/QC/serial registers, reorder, dead stock, count variance, batch expiry, reserved stock, ABC analysis, turnover, GL reconciliation, and master registers).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/inventory-reports/`):** `ReportHubPage` mounting `INTERACTIVE_GROUP` (`explorer-ledger`, `explorer-valuation`, `explorer-gl-recon`). Guidance: `erp-reports/inventory-reports.guide.js`. Tests: `inventoryReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Interactive Explorers & Catalogue Parity** | All 3 interactive explorers load cleanly inside `ReportHubPage`, and every slug returned by `reports/catalogue/` resolves with scalar filter params (never `[object Object]`). |
| 2 | **Export Hygiene** | PDF/Excel downloads via `useInventoryReportExport` succeed without `500`, empty filenames, or stale company scope. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Inventory Operations & GL Reconciliation Flows (Target for New Spec `tests/inventory-operations-gl-recon.spec.js` + Existing `tests/inventory-analytics-dashboard.spec.js`)

> **Authoring Notes:** Guard `afterAll` `.auth/user.json` writeback with an `hrm_refresh` cookie check. Use `.filter({ visible: true }).first()` for desktop-hidden `PageTitle` `<h5>` (`d-md-none`) and `.topbar-submenu-pill-label` overflow pills.

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Material Issue & Stock Transfer (Arch A/D)** | Visit `/inventory-management/material-issue` (open `MaterialIssueCreateModal` & `CreateFromGrnModal`, close; open first `[id]` detail). Visit `/inventory-management/stock-transfer` (open `StockTransferCreateModal`, close; open first `[id]` detail). | `material-issue/lookups/`, `bulk/`, `export/` never `404` as `{pk}`; zero nested `<form>`s; `AVAILABLE` qty validation clear. |
| **A2. Physical Count Redirect & Stock Adjustment Hub** | Visit `/inventory-management/physical-count?company=<id>` (confirm redirect to `/inventory-management/stock-adjustment?tab=physical-count&company=<id>`). Toggle between `Physical Count` and `Stock Adjustment` tabs; open create modals & first `[id]` details for both. | Redirect preserves `company`; `reason-account` lookup resolves; loss/gain direction guards enforced. |
| **A3. Stock Management Hub & Reports (Arch B/C)** | Visit `/inventory-management/stock-management`, cycle `balance`, `ledger`, and `analytics` (`Valuation`, `Aging`, `ABC`, `GL Recon` sub-tabs; toggle dark mode). Visit `/inventory-management/inventory-reports` and open all 3 interactive explorers (`explorer-ledger`, `explorer-valuation`, `explorer-gl-recon`). | Zero `500`/`404`, zero React warnings, `company_id` preserved on `Investigate` jump to `?tab=ledger`, clean responsive scroll at `768px` / `375px`. |
| **A4. GL Reconciliation Hub (`ThreeWayBridge` & `VarianceWaterfall`)** | Visit `/inventory-management/gl-reconciliation`, cycle `preview` (`Live Position`), `reconciliations`, and `control-accounts` (check `unregistered/` alert/list); open first `[id]` detail if present and inspect `VarianceWaterfall` + `RouteLineModal` (close without mutating). | `preview/`, `fetch/`, `control-account/fetch/`, and `unregistered/` return `200`; diagnostic buckets visibly separated from GL variance waterfall. |
| **A5. Transactional — Material Issue & Stock Transfer** *(non-prod/disposable DB)* | On `/inventory-management/material-issue`, create a `DRAFT` issue from `AVAILABLE` stock (qty `2`, target project/cost center), submit & approve to `APPROVED`. On `/inventory-management/stock-transfer`, transfer qty `1` from `WH-A` to `WH-B` (`WH-A !== WH-B`), submit & approve to `APPROVED`. Verify attempting to issue `QUARANTINE` stock or transfer `WH-A → WH-A` returns `400`. | **Material Issue DB/Stock/GL:** `MaterialIssue.status` → `APPROVED`, `InventoryStockLedger` logs `MATERIAL_ISSUE_OUT` (`-2` `AVAILABLE`) + `MaterialIssueLineSource` records `SourceLinkBasis`; GL posts `Dr COGS/Expense / Cr Inventory` at weighted-avg cost. **Transfer DB/Stock/GL:** `StockTransfer.status` → `APPROVED`, paired `INTERNAL_TRANSFER_OUT` (`WH-A`, `-1`) & `INTERNAL_TRANSFER_IN` (`WH-B`, `+1`) at identical cost; net GL impact = `0`. Reversing creates symmetric reversal rows without deleting history. |
| **A6. Transactional — Physical Count & Reasoned Stock Adjustment** *(non-prod/disposable DB)* | Open `/inventory-management/stock-adjustment?tab=physical-count`, create & complete a count where physical qty differs from book qty (e.g., `-1`), click generate adjustment (`COUNT_VARIANCE`), review the created `DRAFT` `StockAdjustment`, submit & approve to `APPROVED`. Separately verify `THEFT` (`LOSS_REASONS`) rejects `IN` lines and `FOUND_STOCK` (`GAIN_REASONS`) rejects `OUT` lines (`400`). | **DB/Stock/GL:** `StockAdjustment.status` → `APPROVED`; `InventoryStockLedger` logs `ADJUSTMENT_OUT` (`-1` `AVAILABLE`) / `ADJUSTMENT_IN` (`+1` `AVAILABLE`); GL posts against the account mapped in `adjustment-reason-accounts` (`Dr Loss/Variance Expense / Cr Inventory` for `OUT`, reversed for `IN`). Re-clicking generate on the count must not create duplicate adjustments. |
| **A7. Transactional — GL Reconciliation Run, Routing & Close** *(non-prod/disposable DB)* | Open `/inventory-management/gl-reconciliation` → `Reconciliations` → create a period run → click `Run` → inspect `ThreeWayBridge` & `VarianceWaterfall` on `[id]`. Confirm `LEDGER_VS_BALANCE`/`ZERO_QTY_RESIDUAL` are shown as diagnostic (never netted against `gross_variance`). Route an `UNPOSTED_VOUCHER` line (verify target is `EXISTING_VOUCHER`, not a duplicate JE), `STOCK_WITHOUT_VOUCHER` → `JOURNAL_ENTRY`, or `VOUCHER_WITHOUT_STOCK` → `STOCK_ADJUSTMENT`. Submit & approve to `CLOSED` (supplying `override_reason` if `|residual| > 0.005`). | **DB/GL:** `InventoryGLReconciliation.status` moves `DRAFT → IN_PROGRESS → PENDING_APPROVAL → CLOSED`; `InventoryReconciliationAction` records audit trail; `unregistered/` catches postings on accounts outside `InventoryControlAccount`; `CLOSED` cannot mutate without `reopen/`. |

### Suite B — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 15 Frontend Unit Tests (all 9 Inventory Ops/Hub/Recon/Reports suites + Guards)
npx vitest run `
  "src/app/(admin)/inventory-management/material-issue/__tests__/materialIssue.test.js" `
  "src/app/(admin)/inventory-management/stock-transfer/__tests__/stockTransfer.test.js" `
  "src/app/(admin)/inventory-management/stock-adjustment/__tests__/stockAdjustment.test.js" `
  "src/app/(admin)/inventory-management/physical-count/__tests__/physicalCount.test.js" `
  "src/app/(admin)/inventory-management/stock-management/__tests__/stockManagement.test.js" `
  "src/app/(admin)/inventory-management/stock-management/__tests__/phase63WorkspaceHubs.test.js" `
  "src/app/(admin)/inventory-management/gl-reconciliation/__tests__/glReconciliation.test.js" `
  "src/app/(admin)/inventory-management/inventory-reports/__tests__/inventoryReports.test.js" `
  "src/app/(admin)/inventory-management/adjustment-reason-accounts/__tests__/reasonAccount.test.js" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint `
  --dir "src/app/(admin)/inventory-management/material-issue" `
  --dir "src/app/(admin)/inventory-management/stock-transfer" `
  --dir "src/app/(admin)/inventory-management/stock-adjustment" `
  --dir "src/app/(admin)/inventory-management/physical-count" `
  --dir "src/app/(admin)/inventory-management/stock-management" `
  --dir "src/app/(admin)/inventory-management/gl-reconciliation" `
  --dir "src/app/(admin)/inventory-management/inventory-reports"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (add `tests/inventory-operations-gl-recon.spec.js` before running this command; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/inventory-analytics-dashboard.spec.js tests/inventory-operations-gl-recon.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 15 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-15-inventory-operations-gl-recon.md` created from `20-DAY-PLAN.md` and grounded in all 7 Day 15 frontend submodules (`TCL-HRM-SITE`), guidance files, unit tests, and ERP backend models/routers (`TCL-NEXORA-ERP-API`).
- **Pre-Verified Fixes & Results (2026-12-23):**
  - `tests/inventory-analytics-dashboard.spec.js --project=Desktop-1920x1080`: **13 passed, 1 skipped, 0 failed** after changing `InboundBand.jsx` tiles to a 2×2 grid (`xs={6}` inside `xl={5}`) so `AT THE DOCK` no longer clips and scoping the company-param check to `.page-content a[href*="/inventory-management/"]` (excluding sibling sidebar links like `/inventory-management/unit-of-measurement`).
  - Note: earlier `CreateVoModal.jsx` / `MetadataBuilder.add_contract()` `project_code` filter gap and `dropdownRegistry.js` trailing-separator issues were fixed via TDD on 2026-12-23 (`be99e8211` in `TCL-HRM-SITE`; `metadata_builder.py` / `tests.py` uncommitted in `TCL-NEXORA-ERP-API` `sifat_erp`).
- **Stage 2 (Day 15 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `inventory-analytics-dashboard` + new `inventory-operations-gl-recon`):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit all 7 Day 15 inventory operations/hub/recon submodules, run all 9 unit suites + CodeRabbit, fix `inventory-analytics-dashboard` regressions, and run Stock ↔ GL E2E)
