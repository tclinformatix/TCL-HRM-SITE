# Day 13 — Requisition Management & Procurement Sourcing (Config, Raised Requisitions, RFQ, Quotation & CS)

> **Date:** 2026-12-22 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 17 routes across 12 submodules):**
> - **Requisition Management (`src/app/(admin)/requisition-management/`):**
>   - `requisition-list` (Arch A List: `CreateRequisitionModal`, `requisitionApi.js`, `helper.js`, `form.config.js`, `module.config.js`) + `requisition-details/[id]` (Arch A Detail: `LineItemsSection`, `AddEditLineItemModal`, `AdjustQuantitiesModal`, `EditRequisitionModal`, `ItemRequisitionHistoryModal`, `QuantityAdjustmentHistoryModal`, `RaiseLineItemsForPoModal`, `detailsApi.js`, 4 table-config hooks)
>   - `approved-requisitions` (Arch A Queue: `ApprovedRequisitionStats`, `RaiseForPoModal`, `approvedRequisitionApi.js`)
>   - `daily-site-requisitions` (Arch H Workbench: `CrudWorkbenchPage`)
>   - `requisition-summarizer` (Arch H Workbench: `SummaryForge`, `TypewriterText`, `SummarizerAnalyticsSection`, `DailySiteRequisitionsTab`, `DailySiteReportTable`, `TopSheetTab`, `BorderedTable`, `BulkDeleteBar`, `useSummarizeJob`, `useSummarizerFilters`, `useDailySiteTableConfig`)
>   - `requisition-reports` (Arch C Report Hub: `ReportHubPage`, `requisitionReportApi.js`)
>   - Shared cards & hook: `OverdueDeliveriesCard`, `POFulfillmentCard`, `PriorityDistributionCard`, `TotalRequisitionsCard`, `TotalValueCard`, `useRequisitionTableConfig.js`
> - **Procurement Management Part 1 (`src/app/(admin)/procurement-management/`):**
>   - `procurement-accounting-config` (Arch F Company-Singleton Config: `ProcurementSubledgerBanner`, `procurementAccountingConfigApi.js`, `id: "-1"` sentinel aware)
>   - `terms-and-conditions` & `terms-and-conditions/[id]` (Arch A: `CreateTermsAndConditionsModal`, `detailRenderers`, `termsAndConditionsApi.js`, `useTermsAndConditionsTableConfig`)
>   - `raised-requisitions-for-purchase` & `raised-requisitions-for-purchase/[id]` (Arch A: `RaisedRequisitionStats`, `RaiseRequisitionModal`, `detailRenderers`, `raisedRequisitionApi.js`, 2 table-config hooks)
>   - `request-for-quotation` & `request-for-quotation/[id]` (Arch A/D: `CreateRfqModal`, `EditRfqModal`, `detailRenderers`, `vendorMatch.js`, `rfqApi.js`, 2 table-config hooks)
>   - `supplier-quotation` & `supplier-quotation/[id]` (Arch A/D: `AddSupplierQuotationLineItemModal`, `EditSupplierQuotationModal`, `detailRenderers`, `supplierQuotationApi.js`, 2 table-config hooks)
>   - `comparative-statement` & `comparative-statement/[id]` (Arch A/D: `CreateComparativeStatementModal`, `ComparisonGridTable`, `detailRenderers`, `comparativeStatementApi.js`, `useComparativeStatementTableConfig`)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/`):**
> - `requisition/requisition-list.guide.js`, `requisition/requisition-list.detail.guide.js`, `requisition/approved-requisitions.guide.js`, `requisition/daily-site-requisitions.guide.js`, `requisition/requisition-summarizer.guide.js`, `erp-reports/requisition-reports.guide.js`
> - `procurement/procurement-accounting-config.guide.js`, `procurement/terms-and-conditions.guide.js`, `procurement/terms-and-conditions.detail.guide.js`, `procurement/raised-requisitions-for-purchase.guide.js`, `procurement/raised-requisitions-for-purchase.detail.guide.js`, `procurement/request-for-quotation.guide.js`, `procurement/request-for-quotation.detail.guide.js`, `procurement/supplier-quotation.guide.js`, `procurement/supplier-quotation.detail.guide.js`, `procurement/comparative-statement.guide.js`, `procurement/comparative-statement.detail.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `requisition_management/models.py`: `Requisition` (`:20`), `RequisitionLineItem` (`:284`), `RequisitionLineQuantityAdjustment` (`:598`)
> - `requisition_management/requisition_summary/models.py`: `RequisitionSummaryHeader` (`:8`), `SummaryStatus` (`:16`), `DailyRequisitionSummaryHeaderQuerySet` (`:24`), `DailyRequisitionSummaryHeader` (`:41`), `DailyRequisitionSummaryLineItem` (`:74`)
> - `requisition_management/urls.py`: `requisitions`, `requisitions-export`, `item-requisition-history-export`, `line-items`, `analytics`, `requisition-management-utils`, `daily-requisition-summary-line-item`, `daily-requisition-summary-header`, `daily-site-requisition-export`, `daily-site-requisition-top-sheet-export`, `reports/`
> - `procurement/purchase_payable/models.py`: `ProcurementAccountingConfig` (`:16`) · `urls.py`: `procurement-accounting-config`, `payable`
> - `procurement/terms_and_conditions/models.py`: `TermsandConditions` (`:5`)
> - `procurement/purchase_order/models.py`: `RequisitionRaisedForPO` (`:14`)
> - `procurement/quotation/models.py`: `RFQStatus` (`:34`), `RequestForQuotation` (`:40`), `RFQLineItem` (`:169`), `SupplierQuotationStatus` (`:296`), `SupplierQuotation` (`:302`), `SupplierQuotationLineItems` (`:483`), `QuotationComparisonStatus` (`:694`), `SupplierQuotationComparison` (`:707`), `ComparisonLineAward` (`:851`)
> - `procurement/urls.py`: `purchase-order/raised-for-po`, `rfq/rfqs`, `rfq/rfq-line-items`, `rfq/supplier-quotations`, `rfq/supplier-quotation-line-items`, `rfq/comparisons`, `reports/comparative-statement-export`, `terms-and-conditions`, `transaction-log`, `utils`
>
> **Intentional Backend Spellings/Contracts to Preserve (`20-DAY-PLAN.md` §2.4):**
> - `comparision-cs` (`/api/procurement/utils/comparision-cs/utils/`, `/get-comparision-history/`), `procurement-accounting-config` (`id: "-1"` sentinel), `requisition_lines` (`add_value`), nested `pagination` envelope, `cost_center` & `requisitions` require `project_code`, `RequisitionSummaryHeader.DISEL = "FUEL"`, and backend viewset filename `daily_requistion_sumamry_header_viewset`
>
> **Downstream Consumers:** Day 14 (`purchase-order`, `vendor-bill`, `vendor-adjustment`, `manage-meterials-received` [GRN], `qc-inspection`, `debit-note`), Day 15 (`material-issue`, `gl-reconciliation`), Day 18–19 (`project` BOQ consumption & site DPR/cost control), Day 20 (Procurement & Executive Analytics Dashboards)

---

## 1. Big Picture: What Day 13 Solves & How Demand Turns Into Awarded Suppliers

Day 12 built the vendor, item, UOM, warehouse, and GL-routing masters. **Day 13 drives the entire front half of Procure-to-Pay — from a site engineer requesting materials through competitive vendor bidding and management award approval:**

1. **Demand Capture & Budget Guard (`requisition-list`, `requisition-details/[id]`, `approved-requisitions` — Arch A):** Captures project- and cost-center-scoped material requests distinguishing **Budgeted BOQ Items** (`BUDGETED_BOQ_ITEMS` — tracked against approved `BOQBudgetingLine` + `project_work`) from **General Items** (`GENERAL_ITEMS` — non-budget free inventory picks). Supports post-approval quantity adjustments (`RequisitionLineQuantityAdjustment`), audit history, and selective raising of approved lines to Procurement (`RequisitionRaisedForPO`).
2. **Executive Daily Site Summary & AI Forge (`daily-site-requisitions`, `requisition-summarizer` — Arch H):** Aggregates daily site requisitions into structured `DailyRequisitionSummaryHeader` / `Top Sheet` buckets (`FUEL`, `SUB_CONTRACTOR_FOODING`, `BOQ_ITEM`, `STAFF_MESS_FOODING`, `OVERHEAD`) with AI-assisted particulars generation (`SummaryForge`, `TypewriterText`, `useSummarizeJob`) backed by deterministic figure-check fallbacks (`FALLBACK` / `FAILED` / `MANUAL`).
3. **Procurement Readiness & T&Cs (`procurement-accounting-config` — Arch F, `terms-and-conditions` — Arch A):** Configures company-level GL control accounts and employee-purchase sub-ledger readiness (`ProcurementSubledgerBanner`, `id: "-1"` sentinel) alongside reusable legal/commercial Terms & Conditions templates attached to RFQs and POs.
4. **Competitive Sourcing Funnel (`raised-requisitions-for-purchase` → `request-for-quotation` → `supplier-quotation` → `comparative-statement`):** Converts raised requisition demand into multi-vendor RFQs (matching qualified vendors via Day 12 `VendorCapability` + `vendorMatch.js`), collects itemized vendor quotes (`SupplierQuotation`), and compares bids side-by-side (`ComparisonGridTable`, `ComparisonLineAward`) with approval workflow and PDF export — feeding Day 14 PO creation directly.

### View 1: Upstream Masters → Day 13 Sourcing Pipeline → Day 14 PO/GRN/Bills

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 1–12)                       │
  │  • Day 2:  ERP Signatory Layers & Approval Workflows                    │
  │  • Day 10: COA, Journals, Tax Codes & Open Fiscal Periods               │
  │  • Day 12: Vendors + VendorCapability, Items, UOM/Conversions,          │
  │            ItemCategory GL Accounts & Warehouses                        │
  │  • Day 18: Projects, Project Works, Cost Centers & BOQBudgetingLines    │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │          DAY 13: REQUISITION MANAGEMENT & PROCUREMENT SOURCING          │
  │                                                                         │
  │  [Demand (Requisition)]       [Summary (Arch H)]    [Sourcing (Part 1)] │
  │  • Requisition List &         • Daily Site          • Proc. GL Config   │
  │    Detail (BOQ vs General)      Requisitions          (id:"-1" sent.)   │
  │  • Qty Adjustments            • SummaryForge &      • Terms & Conds     │
  │  • Approved Reqs Queue          Top Sheet (LLM +    • Raised for PO     │
  │    → RaiseForPo                 figure check)       • RFQ → Sup. Quote  │
  │  • Requisition Reports        • PDF/Excel Exports   • Comp. Statement   │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 14: P2P Exec │      │ Day 15: Stock    │      │ Day 18–20: Control  │
  │ • Purchase Order │      │ • Material Issue │      │ • BOQ Budget Burn   │
  │ • General GRN    │      │   (general req   │      │ • Procurement &     │
  │ • Vendor Bills   │      │    fulfillment)  │      │   Site Analytics    │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Competitive Sourcing State Machines (`procurement/quotation/models.py`)

```text
  Approved Requisition Line ──► RequisitionRaisedForPO (raised-requisitions-for-purchase)
                                        │
                                        ▼
  RFQ: DRAFT ──► PUBLISHED ──► (CANCELLED)
                      │         (matched vendors via VendorCapability / vendorMatch.js)
                      ▼
  SupplierQuotation: PENDING ──► VIEWED ──► SUBMITTED ──► (CANCELLED)
                                                │
                                                ▼
  ComparativeStatement: DRAFT ──► PENDING_APPROVAL ──► APPROVED ──► Day 14 PO(s)
                            │            │              (ComparisonLineAward
                            └──► CANCELLED / REJECTED    per line & supplier)
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Requisition List, Detail & Quantity Adjustments (`requisition-list`, `requisition-details/[id]` — Arch A)

**Business Problem Solved:** Lets site engineers and department leads raise material requests scoped strictly to a Project and matching Cost Center, enforcing BOQ budget checks on budgeted lines while allowing non-budget general items, and maintaining an auditable log of post-approval quantity adjustments.

- **ERP Backend (`TCL-NEXORA-ERP-API/requisition_management/`):**
  - Models: `Requisition` (`models.py:20`), `RequisitionLineItem` (`models.py:284`), `RequisitionLineQuantityAdjustment` (`models.py:598`).
  - Routes (`urls.py`): `/api/requisition-management/requisitions/*`, `line-items/*`, `requisitions-export/*`, `item-requisition-history-export/*`, `requisition-management-utils/*`, `analytics/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/requisition-management/`):**
  - `requisition-list/`: Arch A (`page.jsx`, `CreateRequisitionModal.jsx`, `requisitionApi.js`, `helper.js`, `form.config.js`, `module.config.js`).
  - `requisition-details/[id]/`: Arch A (`page.jsx`, `LineItemsSection.jsx`, `AddEditLineItemModal.jsx`, `AdjustQuantitiesModal.jsx`, `EditRequisitionModal.jsx`, `ItemRequisitionHistoryModal.jsx`, `QuantityAdjustmentHistoryModal.jsx`, `RaiseLineItemsForPoModal.jsx`, `detailsApi.js`).
  - Guidance: `requisition-list.guide.js`, `requisition-list.detail.guide.js`. Tests: `requisitionList.test.js`, `detailsApi.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Project ↔ Cost Center Cross-Check** | Backend `Requisition.clean()` (`models.py:163-166`) rejects any `cost_center` whose `cost_center_project != project`. `cost_center` & `requisitions` lookups require `project_code`. |
| 2 | **`BUDGETED_BOQ_ITEMS` vs `GENERAL_ITEMS`** | Budgeted lines require `project_work` + `boq_budgeting_line`; general lines must **not** carry `boq_budgeting_line` and route to Day 14 General GRN (`CreateGeneralGrnModal`) or direct stock issue. |
| 3 | **Nested `pagination` Envelope & `requisition_lines`** | Preserve backend's nested `pagination` envelope and `add_value` key conventions without arbitrary `|| 0` / `|| '—'` fallbacks. |
| 4 | **Quantity Adjustments & History** | `AdjustQuantitiesModal` records `RequisitionLineQuantityAdjustment` entries without mutating historical request provenance; `ItemRequisitionHistoryModal` surfaces prior requests for the same item/project. |
| 5 | **Selective Raising for PO (`RaiseLineItemsForPoModal`)** | Only approved unfulfilled lines can be raised to `RequisitionRaisedForPO`, preventing over-raising beyond remaining approved quantity. |

---

### Part 2 — Approved Requisitions Queue & Requisition Reports (`approved-requisitions` — Arch A, `requisition-reports` — Arch C)

**Business Problem Solved:** Gives Procurement a dedicated inbox of approved requisitions ready to raise for purchase (`RaiseForPoModal`) with KPI cards (`ApprovedRequisitionStats`, `OverdueDeliveriesCard`, `POFulfillmentCard`, `PriorityDistributionCard`), plus filterable PDF/Excel reporting (`requisition-reports`).

- **ERP Backend (`TCL-NEXORA-ERP-API/requisition_management/`):**
  - `analytics/*`, `reports/` (`requisition_management.reports.urls`), `requisitions-export/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/requisition-management/`):**
  - `approved-requisitions/`: Arch A (`page.jsx`, `ApprovedRequisitionStats.jsx`, `RaiseForPoModal.jsx`, `approvedRequisitionApi.js`).
  - `requisition-reports/`: Arch C (`page.jsx`, `requisitionReportApi.js`).
  - Guidance: `approved-requisitions.guide.js`, `erp-reports/requisition-reports.guide.js`. Tests: `approvedRequisitions.test.js`, `requisitionReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Approved-Only Queue Scoping** | Unapproved, rejected, or fully fulfilled requisitions never leak into `approved-requisitions`; KPI tiles reflect the active company/project filter. |
| 2 | **Partial vs Full Raise for PO** | Raising a subset of lines leaves remaining approved lines queued until raised or closed. |
| 3 | **Report Hub Export Hygiene** | All report previews and Excel/PDF exports pass clean scalar filters and handle empty result sets gracefully without `500` or NaN totals. |

---

### Part 3 — Daily Site Requisitions & AI Summarizer (`daily-site-requisitions`, `requisition-summarizer` — Arch H)

**Business Problem Solved:** Turns scattered daily site requisitions into executive-ready **Daily Site Reports** and **Top Sheets** grouped into 5 standardized cost headers, using AI-assisted prose summarization guarded by strict numeric figure verification so hallucinated quantities/amounts can never be saved.

- **ERP Backend (`TCL-NEXORA-ERP-API/requisition_management/requisition_summary/`):**
  - Models: `RequisitionSummaryHeader` (`models.py:8` — `FUEL` [enum key `DISEL`], `SUB_CONTRACTOR_FOODING`, `BOQ_ITEM`, `STAFF_MESS_FOODING`, `OVERHEAD`), `SummaryStatus` (`:16` — `PENDING`, `SUCCESS`, `FALLBACK`, `FAILED`, `MANUAL`), `DailyRequisitionSummaryHeader` (`:41`), `DailyRequisitionSummaryLineItem` (`:74`).
  - Routes: `daily-requisition-summary-header/*`, `daily-requisition-summary-line-item/*`, `daily-site-requisition-export/*`, `daily-site-requisition-top-sheet-export/*` (note intentional backend viewset filename `daily_requistion_sumamry_header_viewset`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/requisition-management/`):**
  - `daily-site-requisitions/`: Arch H (`CrudWorkbenchPage`).
  - `requisition-summarizer/`: Arch H (`CrudWorkbenchPage`, `SummaryForge`, `TypewriterText`, `SummarizerAnalyticsSection`, `DailySiteRequisitionsTab`, `DailySiteReportTable`, `TopSheetTab`, `BorderedTable`, `BulkDeleteBar`, `useSummarizeJob`, `useSummarizerFilters`, `useDailySiteTableConfig`).
  - Guidance: `daily-site-requisitions.guide.js`, `requisition-summarizer.guide.js`. Tests: `summarizer.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **AI Summarizer Figure-Check States (`SummaryStatus`)** | `SUCCESS` saves LLM particulars; `FALLBACK` saves a deterministic template line when LLM output fails numeric checks; `FAILED` preserves previous particulars; `MANUAL` rows are protected from bulk overwrites (only per-row re-run replaces them). |
| 2 | **Async Polling (`useSummarizeJob`)** | Starting a summary job polls cleanly, renders `SummaryForge` / `TypewriterText` progress, stops polling on completion/failure/unmount, and invalidates summary queries. |
| 3 | **Top Sheet Cost Header Grouping & `DISEL`/`FUEL` Key** | Preserves backend `"FUEL"` value and enum contract cleanly; Top Sheet totals match the sum of underlying Daily Site lines. |
| 4 | **Bulk Delete & Export** | `BulkDeleteBar` clears stale selections across page/filter changes; Top Sheet and Daily Site PDF/Excel exports succeed cleanly with zero `404`/`500`. |

---

### Part 4 — Procurement Accounting Config & Terms and Conditions (`procurement-accounting-config` — Arch F, `terms-and-conditions` — Arch A)

**Business Problem Solved:** Wires company-level procurement GL accounts (employee purchase sub-ledger readiness, payables/clearing accounts) before POs/bills post to Day 10's General Ledger, and maintains reusable commercial Terms & Conditions attached to RFQs and POs.

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/`):**
  - `purchase_payable/models.py`: `ProcurementAccountingConfig` (`:16`) mounted at `/api/procurement/procurement-accounting-config/`.
  - `terms_and_conditions/models.py`: `TermsandConditions` (`:5`) mounted at `/api/procurement/terms-and-conditions/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/`):**
  - `procurement-accounting-config/`: Arch F (`CrudConfigPage`, `ProcurementSubledgerBanner.jsx`, `procurementAccountingConfigApi.js`, `ACCOUNTING_CONFIG_SENTINEL_ID = "-1"`).
  - `terms-and-conditions/`: Arch A (`page.jsx`, `[id]/page.jsx`, `CreateTermsAndConditionsModal.jsx`, `detailRenderers.jsx`, `termsAndConditionsApi.js`).
  - Guidance: `procurement-accounting-config.guide.js`, `terms-and-conditions.guide.js`, `terms-and-conditions.detail.guide.js`. Tests: `procurementAccountingConfig.test.js`, `termsAndConditions.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **`id: "-1"` Sentinel Hygiene** | When a company has no `ProcurementAccountingConfig` record yet, API returns `id: "-1"` sentinel; UI treats it as unconfigured (Create mode), never sends `PATCH /-1/`. |
| 2 | **Employee Purchase Sub-Ledger Readiness Banner** | `ProcurementSubledgerBanner` displays green when `employee_purchase_account_subledger_ready === true` (showing strictness) and danger alert when `false`. |
| 3 | **Company-Scoped Terms Templates** | Reusable T&Cs support create/edit/view/history/delete per company; deleting terms already referenced by active RFQs/POs surfaces protected backend error cleanly. |

---

### Part 5 — Raised Requisitions for Purchase (`raised-requisitions-for-purchase`, `[id]` — Arch A)

**Business Problem Solved:** Acts as the formal handoff ledger between Requisition Management and Procurement Sourcing — tracking approved requisition lines assigned to buyers for RFQ/PO conversion.

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/purchase_order/`):**
  - Model: `RequisitionRaisedForPO` (`models.py:14`) mounted at `/api/procurement/purchase-order/raised-for-po/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/raised-requisitions-for-purchase/`):**
  - Arch A (`page.jsx`, `[id]/page.jsx`, `RaisedRequisitionStats.jsx`, `RaiseRequisitionModal.jsx`, `detailRenderers.jsx`, `raisedRequisitionApi.js`, 2 table-config hooks).
  - Guidance: `raised-requisitions-for-purchase.guide.js`, `raised-requisitions-for-purchase.detail.guide.js`. Tests: `raisedRequisition.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Company & Project Scoping** | Buyer queue scopes strictly by company and supports filtering by project/status; `RaisedRequisitionStats` matches current scope. |
| 2 | **Line Quantity Remaining Guard** | Detail view displays raised vs already-ordered/RFQ'd quantities; raising more than remaining approved quantity returns `400`. |
| 3 | **Direct Entry to Sourcing** | Lines raised here feed both `CreateRfqModal` (competitive bidding) and Day 14 direct PO creation. |

---

### Part 6 — Request for Quotation & Supplier Quotation (`request-for-quotation`, `supplier-quotation` — Arch A/D)

**Business Problem Solved:** Runs vendor solicitation (`RequestForQuotation` + `RFQLineItem`), recommends qualified vendors using Day 12 `VendorCapability` matching (`vendorMatch.js`), and captures itemized supplier pricing, lead times, tax, and terms (`SupplierQuotation` + `SupplierQuotationLineItems`).

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/quotation/`):**
  - Models: `RFQStatus` (`:34` — `DRAFT`, `PUBLISHED`, `CANCELLED`), `RequestForQuotation` (`:40`), `RFQLineItem` (`:169`), `SupplierQuotationStatus` (`:296` — `PENDING`, `VIEWED`, `SUBMITTED`, `CANCELLED`), `SupplierQuotation` (`:302`), `SupplierQuotationLineItems` (`:483`).
  - Routes: `/api/procurement/rfq/rfqs/*`, `rfq-line-items/*`, `supplier-quotations/*`, `supplier-quotation-line-items/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/`):**
  - `request-for-quotation/`: `page.jsx`, `[id]/page.jsx`, `CreateRfqModal.jsx`, `EditRfqModal.jsx`, `detailRenderers.jsx`, `vendorMatch.js`, `rfqApi.js`.
  - `supplier-quotation/`: `page.jsx`, `[id]/page.jsx`, `AddSupplierQuotationLineItemModal.jsx`, `EditSupplierQuotationModal.jsx`, `detailRenderers.jsx`, `supplierQuotationApi.js`.
  - Guidance: `request-for-quotation*.guide.js`, `supplier-quotation*.guide.js`. Tests: `rfq.test.js`, `supplierQuotation.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Vendor Capability Matching (`vendorMatch.js`)** | `CreateRfqModal` calls Day 12 `capability-match/` and renders overflow tooltip counts accurately (`hiddenMatches + other_capability_count`) without hiding unmatched vendors. |
| 2 | **RFQ Lifecycle Guards** | Only `DRAFT` RFQs can be edited/deleted or have lines modified; `PUBLISHED` opens vendor quoting; `CANCELLED` locks further quotations. |
| 3 | **Supplier Quotation Status Flow** | `PENDING → VIEWED → SUBMITTED` (or `CANCELLED`); submitted quotes feed Comparative Statements and lock line-item unit prices against casual edits. |
| 4 | **Multi-Currency, Tax & `erpMoney` Precision** | Line totals, discounts, VAT/tax, and grand totals avoid floating-point drift; `add_value` line payload keys match backend serializer contracts. |

---

### Part 7 — Comparative Statement (`comparative-statement`, `[id]` — Arch A/D)

**Business Problem Solved:** Puts multiple submitted `SupplierQuotation` bids side-by-side per line item (`ComparisonGridTable`), recommends/selects winning suppliers per line (`ComparisonLineAward`), routes the award decision through maker-checker / signatory approval, and exports an executive PDF for Day 14 PO generation.

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/quotation/`):**
  - Models: `QuotationComparisonStatus` (`:694` — `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `CANCELLED`), `SupplierQuotationComparison` (`:707`), `ComparisonLineAward` (`:851`).
  - Routes: `/api/procurement/rfq/comparisons/*`, `/api/procurement/utils/comparision-cs/utils/` (intentional spelling!), `/api/procurement/reports/comparative-statement-export/pdf/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/comparative-statement/`):**
  - `page.jsx`, `[id]/page.jsx`, `CreateComparativeStatementModal.jsx`, `ComparisonGridTable.jsx`, `detailRenderers.jsx`, `comparativeStatementApi.js`, `useComparativeStatementTableConfig.js`.
  - Guidance: `comparative-statement.guide.js`, `comparative-statement.detail.guide.js`. Tests: `comparativeStatement.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Intentional `comparision-cs` Contract** | Keep `/api/procurement/utils/comparision-cs/utils/` and `/get-comparision-history/` intact (`normalizeCsDetail` normalizes `status ?? comparison_status`). |
| 2 | **Side-by-Side Grid & Split Awards (`ComparisonLineAward`)** | `ComparisonGridTable` renders lowest-bid highlighting, missing-quote cells cleanly, and supports awarding different lines to different suppliers (split PO award). |
| 3 | **Approval & Rejection Lifecycle** | `DRAFT → PENDING_APPROVAL → APPROVED` (or `REJECTED` / `CANCELLED`); active-CS guard (`_CS_ACTIVE_STATUSES = { DRAFT, PENDING_APPROVAL }`) prevents conflicting duplicate comparisons. |
| 4 | **PDF Export & Day 14 Handoff** | Exporting PDF calls `comparative-statement-export/pdf/` as a clean blob download; only `APPROVED` statements expose downstream PO creation. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Requisition & Procurement Sourcing Smoke Flows (Target for New Playwright E2E Spec `tests/requisition-procurement-sourcing.spec.js`)

> **Authoring Notes:** Import `{ test, expect }` from `./helpers/session` (or guard `afterAll` with an `hrm_refresh` cookie check before saving `.auth/user.json`). Always filter visible locators (`.filter({ visible: true }).first()`) to avoid hidden `.topbar-submenu-pill-label` overflow pills and desktop-hidden `PageTitle` `<h5>` elements (`d-md-none`).

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Requisition List, Detail & Approved Queue** | Visit `/requisition-management/requisition-list` (list, filters, open `CreateRequisitionModal` verifying `project` → `cost_center` dependency, close); open first `[id]` detail view and verify line items + `AdjustQuantitiesModal` / history modals; visit `/requisition-management/approved-requisitions` and `/requisition-management/requisition-reports`. | All `/api/requisition-management/*` calls return `200`; zero `404`/`500`, zero nested `<form>`s, zero `PATCH /-1/` sentinel requests. |
| **A2. Daily Site & AI Summarizer (Arch H)** | Visit `/requisition-management/daily-site-requisitions` and `/requisition-management/requisition-summarizer` (switch between Daily Site Requisitions & Top Sheet tabs, verify `SummarizerAnalyticsSection` renders cleanly without triggering paid LLM run). | Zero uncaught errors, zero NaN KPIs, responsive & dark mode clean at `768px` / `375px`. |
| **A3. Procurement Config & T&Cs (Arch F / A)** | Visit `/procurement-management/procurement-accounting-config` (verify `ProcurementSubledgerBanner` & zero `PATCH /-1/` sentinel requests) and `/procurement-management/terms-and-conditions` (list, create modal open/close, first `[id]` detail if present). | `procurement-accounting-config` treats `id: "-1"` safely; T&C modals fit viewport cleanly. |
| **A4. Raised Requisitions → RFQ → Supplier Quote → CS** | Visit `/procurement-management/raised-requisitions-for-purchase`, `/procurement-management/request-for-quotation` (open `CreateRfqModal` verifying vendor capability matching loads), `/procurement-management/supplier-quotation`, and `/procurement-management/comparative-statement` (open first `[id]` detail verifying `ComparisonGridTable` renders cleanly without overflow). | `/api/procurement/utils/comparision-cs/utils/` returns `200`; zero `403`/`404`/`500` errors; dark mode & horizontal overflow pass. |

### Suite B — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 13 Frontend Unit Tests (all 11 Requisition & Procurement Sourcing suites + Guards)
npx vitest run `
  "src/app/(admin)/requisition-management/approved-requisitions/__tests__/approvedRequisitions.test.js" `
  "src/app/(admin)/requisition-management/requisition-details/[id]/__tests__/detailsApi.test.js" `
  "src/app/(admin)/requisition-management/requisition-list/__tests__/requisitionList.test.js" `
  "src/app/(admin)/requisition-management/requisition-reports/__tests__/requisitionReports.test.js" `
  "src/app/(admin)/requisition-management/requisition-summarizer/__tests__/summarizer.test.js" `
  "src/app/(admin)/procurement-management/procurement-accounting-config/__tests__/procurementAccountingConfig.test.js" `
  "src/app/(admin)/procurement-management/terms-and-conditions/__tests__/termsAndConditions.test.js" `
  "src/app/(admin)/procurement-management/raised-requisitions-for-purchase/__tests__/raisedRequisition.test.js" `
  "src/app/(admin)/procurement-management/request-for-quotation/__tests__/rfq.test.js" `
  "src/app/(admin)/procurement-management/supplier-quotation/__tests__/supplierQuotation.test.js" `
  "src/app/(admin)/procurement-management/comparative-statement/__tests__/comparativeStatement.test.js" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint `
  --dir "src/app/(admin)/requisition-management" `
  --dir "src/app/(admin)/procurement-management/procurement-accounting-config" `
  --dir "src/app/(admin)/procurement-management/terms-and-conditions" `
  --dir "src/app/(admin)/procurement-management/raised-requisitions-for-purchase" `
  --dir "src/app/(admin)/procurement-management/request-for-quotation" `
  --dir "src/app/(admin)/procurement-management/supplier-quotation" `
  --dir "src/app/(admin)/procurement-management/comparative-statement"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (once `tests/requisition-procurement-sourcing.spec.js` is added; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/requisition-procurement-sourcing.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 13 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-13-requisition-procurement-sourcing.md` created from `20-DAY-PLAN.md` and grounded in all 12 Day 13 frontend submodules (`TCL-HRM-SITE`), guidance files, unit test files, and ERP backend models/routers (`TCL-NEXORA-ERP-API`).
- **Carry-Forward Notes from 2026-12-22 Session (Before Starting Day 13 Code Work):**
  - Uncommitted fixes from today's CodeRabbit + E2E pass are still sitting in the working tree (`19` files, `+275 / -29`, `findings: 0` on CodeRabbit, `235/235` Vitest, `tsc`/`eslint` exit `0`) — commit or branch cleanly before starting Day 13 edits.
  - Today's `CrudWorkbenchPage.jsx` fix (`filterContainer={false}` with solo `toolbarActions`, plus required single-company picker) directly benefits Day 13's `daily-site-requisitions` and `requisition-summarizer` workbenches.
  - Playwright authoring reminder: guard `.auth/user.json` writebacks with `hrm_refresh` cookie check and avoid hidden `.topbar-submenu-pill-label` / desktop-hidden `PageTitle` `<h5>` locators.
- **Stage 2 (Day 13 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/requisition-procurement-sourcing.spec.js`):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit Requisition & Procurement Sourcing submodules, run all 11 unit test suites + CodeRabbit, and add/run `tests/requisition-procurement-sourcing.spec.js`)
