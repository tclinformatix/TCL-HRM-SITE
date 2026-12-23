# Day 14 — Procurement Execution (PO, Vendor Bills, Adjustments, Reports) & Inbound Inventory (Opening Stock, GRN, QC, Debit Notes)

> **Date:** 2026-12-23 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 14 routes across 8 submodules):**
> - **Procurement Management Part 2 (`src/app/(admin)/procurement-management/`):**
>   - `purchase-order` & `purchase-order/[id]` (Arch A/D: `CreatePurchaseOrderModal`, `EditPurchaseOrderModal`, `AssignSupplierModal`, `ItemPriceHistoryModal`, `PurchaseOrderTermsModal`, `PoLineArrayEditor`, `PoAdjustmentsEditor`, `ShopBillsEditor`, `PurchaseOrderAccountingPanel`, `PurchaseOrderEmployeeSettlementPanel`, `PurchaseOrderFinancialSummary`, `PurchaseOrderFulfillmentCard`, `PurchaseOrderInsightsSection`, `PurchaseOrderLineItemsSection`, `PurchaseOrderTermsCard`, `PoDetailTabs`, `poCalculations.js`, `poOptionMappers.js`, `purchaseOrderApi.js`)
>   - `vendor-bill` & `vendor-bill/[billId]` (Arch A/D: `VendorBillModal`, `VendorBillEditModal`, `BillSettlementCard`, `detailRenderers`, `helper.js`, `vendorBillApi.js`, 2 table-config hooks)
>   - `vendor-adjustment` & `vendor-adjustment/[adjustmentId]` (Arch A/D: `AdjustmentModal`, `detailRenderers`, `vendorAdjustmentApi.js`, `useVendorAdjustmentTableConfig`)
>   - `procurement-reports` (Arch C Report Hub: `ReportHubPage`, `procurementReportApi.js`)
> - **Inventory Management Part 2 (`src/app/(admin)/inventory-management/`):**
>   - `opening-stock` & `opening-stock/[id]` (Arch A/D: `OpeningStockCreateModal`, `LineEditorModal`, `LineItemsTable`, `opening-stockApi.js`, 2 table-config hooks)
>   - `manage-meterials-received` & `manage-meterials-received/[id]` (Arch A/D: `CreateGrnModal`, `CreateGeneralGrnModal`, `GrnEditHeaderModal`, `GrnLineEditorModal`, `GrnLineItemsSection`, `TransportRateField`, `useTransportRate`, `grnApi.js`, 2 table-config hooks)
>   - `qc-inspection` (`QcInspectionManagement` hosting `QcTab` + `DebitNoteTab`) & `qc-inspection/[id]` (Arch A/D: `CreateQcModal`, `QcLineItemsSection`, `qcApi.js`, `debitNoteApi.js`, 3 table-config hooks)
>   - `debit-note/[id]` (Arch A/D detail view — list tab lives inside `qc-inspection`'s `DebitNoteTab`: `DebitNoteLineItemsTable`, `useDebitNoteLineItemsTableConfig`)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/`):**
> - `procurement/purchase-order.guide.js`, `procurement/purchase-order.detail.guide.js`, `procurement/vendor-bill.guide.js`, `procurement/vendor-bill.detail.guide.js`, `procurement/vendor-adjustment.guide.js`, `procurement/vendor-adjustment.detail.guide.js`, `erp-reports/procurement-reports.guide.js`
> - `inventory/opening-stock.guide.js`, `inventory/opening-stock.detail.guide.js`, `inventory/manage-meterials-received.guide.js`, `inventory/manage-meterials-received.detail.guide.js`, `inventory/qc-inspection.guide.js`, `inventory/qc-inspection.detail.guide.js`, `inventory/debit-note.guide.js`, `inventory/debit-note.detail.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `procurement/purchase_order/models.py`: `RequisitionRaisedForPO` (`:14`), `PurchaseOrderStatusChoices` (`:108`), `PurchaseOrderSettlementMode` (`:122`), `PurchaseOrder` (`:134`), `PurchaseOrderChallan` (`:425`), `PurchaseOrderLineItems` (`:498`), `PurchaseOrderAdjustmentDirection` (`:633`), `PurchaseOrderAdjustment` (`:638`)
> - `procurement/vendor_bill/models.py`: `BillStatus` (`:29`), `BillPaymentStatus` (`:37`), `MatchStatus` (`:43`), `BillType` (`:49`), `ChargeType` (`:54`), `VendorBill` (`:60`), `VendorBillLineItem` (`:297`), `VendorBillAdjustment` (`:393`)
> - `procurement/purchase_debit_note/models.py`: `DebitNoteStatus` (`:25`), `DebitNoteReasonType` (`:33`), `ProcurementDebitNote` (`:39`), `ProcurementDebitNoteLineItem` (`:195`)
> - `inventory_management/opening_stock/models.py`: `OpeningStockStatus` (`:12`), `OpeningStock` (`:20`), `OpeningStockLineItem` (`:149`) · `urls.py`: `opening-stock`
> - `inventory_management/manage_material_recieve/models.py`: `GoodsReceiptNoteStatus` (`:16`), `LandedCostAllocationMethod` (`:28`), `GoodsReceiptNoteSource` (`:34`), `GoodsReceiptNote` (`:43`), `GoodsReceiptNoteLineItem` (`:389`) · `urls.py`: `grn/lookups`, `grn/bulk`, `grn-export`, `grn`
> - `inventory_management/quality_control/models.py`: `QCInspectionStatus` (`:28`), `QCInspectionType` (`:35`), `QCLineDisposition` (`:40`), `QCChecklistResultChoice` (`:47`), `QCInspection` (`:52`), `QCInspectionLine` (`:194`), `QCChecklistResult` (`:332`) · `urls.py`: `qc/bulk`, `qc-export`, `qc`
>
> **Intentional Backend Spellings/Contracts to Preserve (`20-DAY-PLAN.md` §2.4):**
> - `manage-meterials-received` (FE route) & `manage_material_recieve` (BE package), `po_lines` (`add_value`), `requisition_lines` (`add_value`), `opening-stockApi.js` filename, `grn/lookups` & `grn/bulk` registered *before* `grn`, `qc/bulk` registered *before* `qc`, sibling `grn-export` / `qc-export` prefixes
>
> **Downstream Consumers:** Day 11 (`payment-management` AP settlements & `accounting-reports` AP Aging / GR-IR), Day 15 (`material-issue`, `stock-transfer`, `stock-adjustment`, `physical-count`, `stock-management`, `gl-reconciliation`), Day 18–19 (`project` BOQ/WIP actuals), Day 20 (Procurement, Inventory & CFO Analytics Dashboards + 4 Golden Paths)

---

## 1. Big Picture: What Day 14 Solves & How the 3-Way Match Closes P2P

Day 13 took site demand from Requisition through RFQ, Supplier Quotation, and Comparative Statement. **Day 14 executes the core Procure-to-Pay financial & physical loop — issuing Purchase Orders, receiving goods into Quarantine/Available stock, inspecting quality, raising Vendor Debit Notes for rejections, booking 3-way matched Vendor Bills, and loading Opening Stock balances:**

1. **Purchase Orders & Direct Employee Purchases (`purchase-order` — Arch A/D):** Supports both credit-based **`SUPPLIER`** POs (single supplier, credit payable via Vendor Bill) and **`EMPLOYEE`** Direct Purchases (employee paid cash across one or more local shops recorded via `PurchaseOrderChallan` / `ShopBillsEditor` with zero shop payable). Supports PO-level `ADD`/`DEDUCT` adjustments (`in_item_cost` decides capitalization into stock value vs separate expense) and `erpMoney` fixed-point math (`poCalculations.js`).
2. **Opening Stock & Goods Receipt Notes (`opening-stock`, `manage-meterials-received` — Arch A/D):** Seeds initial inventory balances via `OpeningStock` and receives physical deliveries via two distinct GRN sources: **`PURCHASE_ORDER`** (lands in `QUARANTINE`, credits GR-IR clearing until QC releases and Vendor Bill clears) and **`REQUISITION_GENERAL`** (non-budget requisition items land straight in `AVAILABLE`, crediting inventory adjustment/suspense with no PO/supplier payable). Supports landed-cost freight allocation (`EXPLICIT`, `BY_VALUE`, `BY_QUANTITY`).
3. **Quality Control & Vendor Debit Notes (`qc-inspection`, `debit-note` — Arch A/D):** Runs `FULL` or `SAMPLING` inspections with checklist results (`QCChecklistResult`) and line dispositions (`ACCEPT`, `CONDITIONAL`, `REJECT_RETURN`, `REJECT_SCRAP`). Accepted stock releases from `QUARANTINE → AVAILABLE`; `REJECT_RETURN` triggers `ProcurementDebitNote` to claw back supplier payable/GR-IR.
4. **3-Way Matched Vendor Bills, Adjustments & Reports (`vendor-bill`, `vendor-adjustment`, `procurement-reports` — Arch A/D/C):** Matches **PO ↔ GRN ↔ Vendor Bill** (`MATCHED`, `VARIANCE`, `EXCEPTION`) for both **`GOODS`** bills (clearing GR-IR → AP) and **`FREIGHT`** bills (clearing Landed-Cost clearing), adjusts supplier balances via `vendor-adjustment`, and surfaces procurement analytics & exports via `procurement-reports`.

### View 1: Upstream Sourcing → Day 14 3-Way Match & Stock Inflow → Downstream AP/GL/Stock

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 10–13)                      │
  │  • Day 10: Open FiscalPeriod, Journals, TaxCodes & COA Accounts         │
  │  • Day 11: Payment Management (settles posted AP bills) & GR-IR Report  │
  │  • Day 12: Vendors, Items (batch/serial flags), UOM, Warehouses & Bins  │
  │  • Day 13: ProcurementAccountingConfig, Raised Reqs & Approved CS       │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │         DAY 14: PO → RECEIVING (GRN) → QC → DEBIT NOTE → VENDOR BILL    │
  │                                                                         │
  │  [1. Commitment]      [2. Physical Inflow]      [3. AP & Match]         │
  │  • Purchase Order     • Opening Stock           • Vendor Bill           │
  │    (SUPPLIER credit     (initial balances)        (GOODS / FREIGHT;     │
  │     or EMPLOYEE cash  • GRN: PO → QUARANTINE       MATCHED/VARIANCE/    │
  │     shop bills)         (Cr GR-IR) or Req Gen      EXCEPTION)           │
  │  • PO Adjustments       → AVAILABLE             • Vendor Adjustment     │
  │    (ADD/DEDUCT,       • QC Inspection           • Procurement Reports   │
  │     in_item_cost)       (ACCEPT / CONDITIONAL /   (Arch C Hub)          │
  │                         REJECT_RETURN → DN /                            │
  │                         REJECT_SCRAP)                                   │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 11: Treasury │      │ Day 15: Stock    │      │ Day 19–20: Control  │
  │ • Payment Alloc  │      │ • Issue/Transfer │      │ • BOQ/WIP Actuals   │
  │   clears AP Bill │      │ • Stock ↔ GL     │      │ • Golden Path P2P   │
  │ • AP Aging/GR-IR │      │   Reconciliation │      │   E2E Journey       │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: End-to-End Document Status Pipelines

```text
  PO:  DRAFT → PENDING_APPROVAL → APPROVED → SENT_TO_VENDOR
                 └─► REJECTED        → PARTIALLY_RECEIVED → FULLY_RECEIVED
                                     → PARTIALLY_BILLED   → FULLY_BILLED → CLOSED / CANCELLED

  Opening Stock: DRAFT → PENDING_APPROVAL → APPROVED (or REJECTED / REVERSED)

  GRN: DRAFT → PENDING_APPROVAL → APPROVED (or REJECTED / REVERSED)
       [legacy enum values retained for historical rows: PENDING_INSPECTION, INSPECTED]

  QC:  DRAFT → PENDING_APPROVAL → APPROVED (or REJECTED)
       └─ REJECT_RETURN lines ─► Debit Note: DRAFT → PENDING_APPROVAL → APPROVED → POSTED (or REJECTED)

  Vendor Bill: DRAFT → PENDING_APPROVAL → POSTED (or REJECTED / REVERSED)
               PaymentStatus: OUTSTANDING → PARTIALLY_PAID → FULLY_PAID
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Purchase Orders & Employee Direct Purchases (`purchase-order`, `[id]` — Arch A/D)

**Business Problem Solved:** Converts approved requisitions, comparative statements, or direct shop buys into binding commercial commitments with exact line math, VAT/AIT, PO-level freight/rebate adjustments, shop-bill tracking for employee cash purchases, and automated accounting/settlement panels.

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/purchase_order/`):**
  - Models: `PurchaseOrderStatusChoices` (`:108` — 11 states), `PurchaseOrderSettlementMode` (`:122` — `SUPPLIER` vs `EMPLOYEE`), `PurchaseOrder` (`:134`), `PurchaseOrderChallan` (`:425`), `PurchaseOrderLineItems` (`:498`), `PurchaseOrderAdjustmentDirection` (`:633` — `ADD`/`DEDUCT`), `PurchaseOrderAdjustment` (`:638`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/purchase-order/`):**
  - Arch A/D (`page.jsx`, `[id]/page.jsx`, `CreatePurchaseOrderModal`, `EditPurchaseOrderModal`, `AssignSupplierModal`, `ItemPriceHistoryModal`, `PurchaseOrderTermsModal`, `PoLineArrayEditor`, `PoAdjustmentsEditor`, `ShopBillsEditor`, `PurchaseOrderAccountingPanel`, `PurchaseOrderEmployeeSettlementPanel`, `PurchaseOrderFinancialSummary`, `PurchaseOrderFulfillmentCard`, `PurchaseOrderInsightsSection`, `PurchaseOrderLineItemsSection`, `PurchaseOrderTermsCard`, `PoDetailTabs`, `poCalculations.js`, `poOptionMappers.js`, `purchaseOrderApi.js`).
  - Guidance: `purchase-order.guide.js`, `purchase-order.detail.guide.js`. Tests: `poCalculations.test.js`, `purchaseOrder.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **`SUPPLIER` vs `EMPLOYEE` Settlement Mode** | `SUPPLIER` posts payable to a vendor via Vendor Bill; `EMPLOYEE` Direct Purchase records multiple shop cash memos (`PurchaseOrderChallan` / `ShopBillsEditor`) with the employee as sole accounting party (requiring Day 13 `employee_purchase_account_subledger_ready === true`). |
| 2 | **PO-Level Adjustments (`in_item_cost`)** | `ADD`/`DEDUCT` adjustments apply **after tax** to grand total (never altering line VAT/AIT); `in_item_cost` controls whether GRN spreads the cost into inventory valuation or expenses it separately. |
| 3 | **Fixed-Point Math (`poCalculations.js`)** | Line totals, discounts, taxes, and grand totals match backend Decimal math without floating-point drift (covered by `poCalculations.test.js`). |
| 4 | **Fulfillment & Billing Progression** | Receiving goods updates `PARTIALLY_RECEIVED` / `FULLY_RECEIVED`; posting bills updates `PARTIALLY_BILLED` / `FULLY_BILLED`; `AssignSupplierModal` and edits lock cleanly once past editable statuses. |

---

### Part 2 — Opening Stock (`opening-stock`, `[id]` — Arch A/D)

**Business Problem Solved:** Loads initial on-hand inventory quantities and unit costs per warehouse/bin (with batch/serial support) when onboarding a company or warehouse, posting balanced opening inventory journals upon approval.

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/opening_stock/`):**
  - Models: `OpeningStockStatus` (`:12` — `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `REVERSED`), `OpeningStock` (`:20`), `OpeningStockLineItem` (`:149`).
  - Route: `/api/inventory-management/opening/opening-stock/*`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/opening-stock/`):**
  - Arch A/D (`page.jsx`, `[id]/page.jsx`, `OpeningStockCreateModal`, `LineEditorModal`, `LineItemsTable`, `opening-stockApi.js` [preserve exact filename!], 2 table-config hooks).
  - Guidance: `opening-stock.guide.js`, `opening-stock.detail.guide.js`. Tests: `openingStock.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Batch/Serial Tracking Validation** | Batch-tracked or serial-tracked items (from Day 12) require matching batch/serial metadata before submission/approval. |
| 2 | **Approval & Reversal Ledger Impact** | `APPROVED` creates `InventoryStockLedger` / `StockCostLayer` entries and balanced GL journal; `REVERSED` posts reversing stock & GL entries without deleting history. |
| 3 | **Positive Quantity & Valuation Cost** | Zero/negative quantities or invalid unit costs return backend `400` surfaced inline via `applyServerErrors`. |

---

### Part 3 — Goods Receipt Notes (`manage-meterials-received`, `[id]` — Arch A/D)

**Business Problem Solved:** Records physical arrival of goods — either against an approved Purchase Order (`PURCHASE_ORDER` → `QUARANTINE`, Cr GR-IR clearing) or directly from a non-budget Requisition (`REQUISITION_GENERAL` → `AVAILABLE`, Cr inventory adjustment suspense) — with landed-cost freight allocation (`TransportRateField`, `useTransportRate`).

- **ERP Backend (`TCL-NEXORA-ERP-API/inventory_management/manage_material_recieve/`):**
  - Models: `GoodsReceiptNoteStatus` (`:16`), `LandedCostAllocationMethod` (`:28` — `EXPLICIT`, `BY_VALUE`, `BY_QUANTITY`), `GoodsReceiptNoteSource` (`:34` — `PURCHASE_ORDER`, `REQUISITION_GENERAL`), `GoodsReceiptNote` (`:43`), `GoodsReceiptNoteLineItem` (`:389`).
  - Routes (`urls.py`): `grn/lookups/*`, `grn/bulk/*` (**before** `grn/*`!), sibling `grn-export/*`, `grn/*` under `/api/inventory-management/receiving/`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/manage-meterials-received/`):**
  - Arch A/D (`page.jsx`, `[id]/page.jsx`, `CreateGrnModal`, `CreateGeneralGrnModal`, `GrnEditHeaderModal`, `GrnLineEditorModal`, `GrnLineItemsSection`, `TransportRateField`, `useTransportRate`, `grnApi.js`, 2 table-config hooks).
  - Guidance: `manage-meterials-received.guide.js`, `manage-meterials-received.detail.guide.js`. Tests: `grn.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Intentional Spellings & Router Ordering** | Keep FE route `manage-meterials-received`, BE app `manage_material_recieve`, `po_lines` (`add_value`), and `grn/lookups` + `grn/bulk` registered before `grn` (plus `grn-export` sibling) to avoid `{pk}` `404` traps. |
| 2 | **`PURCHASE_ORDER` vs `REQUISITION_GENERAL`** | PO GRNs receive into `QUARANTINE` (awaiting QC release) and credit GR-IR clearing; General Requisition GRNs receive straight into `AVAILABLE` with zero PO/supplier payable. |
| 3 | **Landed Cost Allocation (`EXPLICIT` / `BY_VALUE` / `BY_QUANTITY`)** | Freight/transport charges entered via `TransportRateField` allocate across received lines per method and feed landed unit cost in `StockCostLayer`. |
| 4 | **Challan Filter & Bulk Draft Submit** | Custom `Challan No` filter (`extraFilters`) renders cleanly in `CrudFilterPanel` (fixed 2026-12-22 — zero missing `key` warning); `Select Drafts` bulk-submit selects only `DRAFT` rows via `useRowSelection`. |
| 5 | **Legacy Statuses Retained** | `PENDING_INSPECTION` and `INSPECTED` remain in the enum for historical rows only; new GRNs follow `DRAFT → PENDING_APPROVAL → APPROVED` (or `REJECTED` / `REVERSED`). |

---

### Part 4 — Quality Control & Vendor Debit Notes (`qc-inspection`, `debit-note/[id]` — Arch A/D)

**Business Problem Solved:** Inspects received `QUARANTINE` lots (`FULL` or `SAMPLING`), records checklist pass/fail outcomes, releases accepted quantities to `AVAILABLE`, scraps unrecoverable rejects, and generates `ProcurementDebitNote` documents for vendor-returnable rejects (`REJECT_RETURN`).

- **ERP Backend (`TCL-NEXORA-ERP-API/`):**
  - `inventory_management/quality_control/models.py`: `QCInspectionStatus` (`:28`), `QCInspectionType` (`:35` — `FULL`, `SAMPLING`), `QCLineDisposition` (`:40` — `ACCEPT`, `CONDITIONAL`, `REJECT_RETURN`, `REJECT_SCRAP`), `QCChecklistResultChoice` (`:47`), `QCInspection` (`:52`), `QCInspectionLine` (`:194`), `QCChecklistResult` (`:332`). Routes: `qc/bulk/*` (before `qc/*`), sibling `qc-export/*`, `qc/*`.
  - `procurement/purchase_debit_note/models.py`: `DebitNoteStatus` (`:25` — `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `POSTED`, `REJECTED`), `DebitNoteReasonType` (`:33`), `ProcurementDebitNote` (`:39`), `ProcurementDebitNoteLineItem` (`:195`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/inventory-management/`):**
  - `qc-inspection/`: `page.jsx` renders `QcInspectionManagement` with `QcTab` + `DebitNoteTab`; `[id]/page.jsx` renders `CrudDetailsPage` (`QcLineItemsSection`, `CreateQcModal`, `qcApi.js`, `debitNoteApi.js`).
  - `debit-note/[id]/page.jsx`: dedicated detail view (`DebitNoteLineItemsTable`, `useDebitNoteLineItemsTableConfig`).
  - Guidance: `qc-inspection*.guide.js`, `debit-note*.guide.js`. Tests: `qcInspection.test.js`, `debitNote.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Disposition Quantity Balance** | Sum of `ACCEPT` + `CONDITIONAL` + `REJECT_RETURN` + `REJECT_SCRAP` cannot exceed the GRN line's pending quarantine quantity. |
| 2 | **Quarantine Release vs Debit Note Creation** | `ACCEPT` / `CONDITIONAL` moves stock `QUARANTINE → AVAILABLE`; `REJECT_SCRAP` writes off stock; `REJECT_RETURN` feeds `ProcurementDebitNote` (`DebitNoteTab` → `/inventory-management/debit-note/[id]`). |
| 3 | **Debit Note Posting Immutability** | Posting a Debit Note (`POSTED`) reduces AP / GR-IR cleanly and locks editing; `qc/bulk` and `qc-export` avoid `{pk}` `404` traps. |

---

### Part 5 — Vendor Bills (`vendor-bill`, `[billId]` — Arch A/D)

**Business Problem Solved:** Executes 3-way matching (`PO ↔ GRN ↔ Invoice`) for supplier **`GOODS`** invoices (clearing GR-IR clearing into AP) and transporter **`FREIGHT`** invoices (clearing Landed-Cost clearing), tracking partial/full payment status tied back to Day 11 `payment-management`.

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/vendor_bill/`):**
  - Models: `BillStatus` (`:29` — `DRAFT`, `PENDING_APPROVAL`, `POSTED`, `REJECTED`, `REVERSED`), `BillPaymentStatus` (`:37` — `OUTSTANDING`, `PARTIALLY_PAID`, `FULLY_PAID`), `MatchStatus` (`:43` — `MATCHED`, `VARIANCE`, `EXCEPTION`), `BillType` (`:49` — `GOODS`, `FREIGHT`), `ChargeType` (`:54`), `VendorBill` (`:60`), `VendorBillLineItem` (`:297`), `VendorBillAdjustment` (`:393`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/vendor-bill/`):**
  - Arch A/D (`page.jsx`, `[billId]/page.jsx`, `VendorBillModal`, `VendorBillEditModal`, `BillSettlementCard`, `detailRenderers`, `helper.js`, `vendorBillApi.js`, 2 table-config hooks).
  - Guidance: `vendor-bill.guide.js`, `vendor-bill.detail.guide.js`. Tests: `vendorBill.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **3-Way Match Status Badges** | Backend evaluates price/qty tolerance and returns `MATCHED`, `VARIANCE` (within tolerance), or `EXCEPTION` (over tolerance — blocks posting or requires explicit override/approval). |
| 2 | **`GOODS` vs `FREIGHT` Clearing Accounts** | `GOODS` clears GR-IR → Supplier AP; `FREIGHT` clears Landed-Cost clearing → Freight/Vendor AP. Mixing bill types on incompatible clearing lines returns `400`. |
| 3 | **Payment Allocation Sync (`BillSettlementCard`)** | Posting payments in Day 11 `payment-management` updates `BillPaymentStatus` (`OUTSTANDING → PARTIALLY_PAID → FULLY_PAID`) and remaining payable balance accurately. |
| 4 | **Duplicate Vendor Invoice Guard & Reversal** | Duplicate vendor invoice number per supplier/company returns `400`; `POSTED` bills cannot be edited/deleted — only reversed (`REVERSED`) with reason/date. |

---

### Part 6 — Vendor Adjustments & Procurement Reports (`vendor-adjustment` — Arch A/D, `procurement-reports` — Arch C)

**Business Problem Solved:** Handles standalone vendor debit/credit adjustments outside QC returns (rebates, price revisions, penalties, write-offs) and exposes consolidated PO/Bill/Payables reporting and PDF/Excel exports (`procurement-reports`).

- **ERP Backend (`TCL-NEXORA-ERP-API/procurement/`):**
  - `vendor_bill/models.py`: `VendorBillAdjustment` (`:393`), `reports/purchase_order`, `reports/payables`, `reports/` (`procurement.reports.urls`).
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/procurement-management/`):**
  - `vendor-adjustment/`: Arch A/D (`page.jsx`, `[adjustmentId]/page.jsx`, `AdjustmentModal`, `detailRenderers`, `vendorAdjustmentApi.js`, `useVendorAdjustmentTableConfig`). Guidance: `vendor-adjustment*.guide.js`. Tests: `vendorAdjustment.test.js`.
  - `procurement-reports/`: Arch C (`page.jsx`, `procurementReportApi.js`). Guidance: `erp-reports/procurement-reports.guide.js`. Tests: `procurementReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Adjustment Direction & Bill Linkage** | Positive/negative adjustments validate vendor, company, linked bill (when applicable), and GL account; posted adjustments reflect immediately in AP Aging (Day 11). |
| 2 | **Report Hub Export Hygiene** | `procurement-reports` previews PO register, payables aging, and vendor summaries with clean scalar filters and zero `500`/NaN responses. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — P2P Execution & Inbound Inventory Smoke Flows (Target for New Playwright E2E Spec `tests/procurement-po-bills-receiving-qc.spec.js`)

> **Authoring Notes:** Import `{ test, expect }` from `./helpers/session` (or guard `afterAll` with an `hrm_refresh` cookie check before writing `.auth/user.json`). Use `.filter({ visible: true }).first()` to avoid hidden `.topbar-submenu-pill-label` overflow pills and desktop-hidden `PageTitle` `<h5>` elements (`d-md-none`).

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Purchase Orders (Arch A/D)** | Visit `/procurement-management/purchase-order`, open `CreatePurchaseOrderModal`, toggle `SUPPLIER` vs `EMPLOYEE` mode (confirm `ShopBillsEditor` appears in `EMPLOYEE` mode), close; open first `[id]` detail view and cycle through `PoDetailTabs` (lines, adjustments, accounting, insights, terms). | Zero `404`/`500`, zero nested `<form>`s, totals match `poCalculations.js`. |
| **A2. Opening Stock & GRN (Arch A/D)** | Visit `/inventory-management/opening-stock` (list, create modal open/close, first `[id]` detail). Visit `/inventory-management/manage-meterials-received` (verify `Challan No` filter has zero React key warnings, open `CreateGrnModal` & `CreateGeneralGrnModal` verifying `po_lines` / requisition lines load, close; open first `[id]` detail). | `grn/lookups/` and `grn/bulk/` return `200` (never `{pk}` `404`); `RHFLineItemsGrid` scrolls cleanly at `375px`. |
| **A3. QC Inspection & Debit Notes (Arch A/D)** | Visit `/inventory-management/qc-inspection`, switch between `QC` and `Debit Notes` tabs, open `CreateQcModal` & close; open first `[id]` QC detail and first `/inventory-management/debit-note/[id]` detail if present. | `qc/bulk/` & `qc-export/` resolve cleanly; disposition totals display cleanly without NaN. |
| **A4. Vendor Bills, Adjustments & Reports (Arch A/D/C)** | Visit `/procurement-management/vendor-bill` (list, `VendorBillModal` toggle `GOODS` vs `FREIGHT`, close; first `[billId]` detail showing `BillSettlementCard` & `MatchStatus`), `/procurement-management/vendor-adjustment` (list, modal, first `[adjustmentId]`), and `/procurement-management/procurement-reports`. | All APIs return `200`; zero React warnings; dark mode & responsive (`768px`, `375px`) have zero horizontal overflow. |
| **A5. Transactional — Create & Approve PO** *(non-prod/disposable DB)* | Open `/procurement-management/purchase-order` → `Create Purchase Order` → select `SUPPLIER` mode, vendor, warehouse/project, add 1 item line (qty `10`, unit price `100`, VAT if configured) → save `DRAFT` → click `Submit` → approve through signatory engine to `APPROVED`. | `PurchaseOrder.status` moves `DRAFT → PENDING_APPROVAL → APPROVED`; totals match `poCalculations.js` (`1,000.000` subtotal before tax). **Stock:** unchanged. **GL:** zero posting (commitment only). |
| **A6. Transactional — Receive Goods (GRN)** *(non-prod/disposable DB)* | Open `/inventory-management/manage-meterials-received` → `Create Materials Received` → select source `PURCHASE_ORDER`, pick the PO from A5, enter challan no, receive qty `10` (optionally add freight to test landed cost allocation) → save `DRAFT` → `Submit` → approve to `APPROVED`. | `GoodsReceiptNote.status` → `APPROVED`; PO updates to `FULLY_RECEIVED`. **Stock:** `InventoryStockLedger` records `+10` in `QUARANTINE` (`QC_RECEIPT_QUARANTINE`) + `StockCostLayer` created with landed unit cost. **GL:** `Dr Inventory / Cr GR-IR Clearing` (balanced; freight hits Landed-Cost clearing when allocated). |
| **A7. Transactional — QC Release & Debit Note** *(non-prod/disposable DB)* | Open `/inventory-management/qc-inspection` → `Create QC Inspection` for the A6 GRN → set disposition `ACCEPT = 8`, `REJECT_RETURN = 2` (record checklist pass/fail) → submit & approve to `APPROVED`. Then switch to `Debit Note` tab, open the draft/generated `ProcurementDebitNote` (`debit-note/[id]`), submit, approve, and post to `POSTED`. | `QCInspection.status` → `APPROVED` (sum `8 + 2 <= 10` enforced). **Stock:** `8` moves `QUARANTINE → AVAILABLE` (`QC_RELEASE_OUT` / `QC_RELEASE_IN`); `2` exits `QUARANTINE` (`QC_REJECT_OUT`). **Debit Note / GL:** `ProcurementDebitNote.status` → `POSTED`, reducing GR-IR / Supplier AP by the `2`-unit rejected value. |
| **A8. Transactional — Post 3-Way Matched Vendor Bill** *(non-prod/disposable DB)* | Open `/procurement-management/vendor-bill` → `Create Vendor Bill` → choose `GOODS`, pick vendor & A6 GRN / A5 PO, enter unique invoice no, bill the `8` accepted units at PO unit price `100` → save `DRAFT` → confirm `MatchStatus = MATCHED` → submit & approve to `POSTED`. Repeat with a changed unit price above tolerance to verify `VARIANCE`/`EXCEPTION` gating. | `VendorBill.status` → `POSTED`, `BillPaymentStatus = OUTSTANDING`, PO updates toward `FULLY_BILLED`. **Stock:** unchanged (no double receipt). **GL:** `Dr GR-IR Clearing / Cr Accounts Payable` (exact balanced voucher; duplicate invoice no returns `400`). Paying via Day 11 `payment-management` shifts `BillPaymentStatus` to `PARTIALLY_PAID` / `FULLY_PAID` in `BillSettlementCard`. |

### Suite B — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 14 Frontend Unit Tests (all 9 PO/Bills/Receiving/QC/DebitNote suites + Guards)
npx vitest run `
  "src/app/(admin)/procurement-management/purchase-order/__tests__/poCalculations.test.js" `
  "src/app/(admin)/procurement-management/purchase-order/__tests__/purchaseOrder.test.js" `
  "src/app/(admin)/procurement-management/vendor-bill/__tests__/vendorBill.test.js" `
  "src/app/(admin)/procurement-management/vendor-adjustment/__tests__/vendorAdjustment.test.js" `
  "src/app/(admin)/procurement-management/procurement-reports/__tests__/procurementReports.test.js" `
  "src/app/(admin)/inventory-management/opening-stock/__tests__/openingStock.test.js" `
  "src/app/(admin)/inventory-management/manage-meterials-received/__tests__/grn.test.js" `
  "src/app/(admin)/inventory-management/qc-inspection/__tests__/qcInspection.test.js" `
  "src/app/(admin)/inventory-management/debit-note/__tests__/debitNote.test.js" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint `
  --dir "src/app/(admin)/procurement-management/purchase-order" `
  --dir "src/app/(admin)/procurement-management/vendor-bill" `
  --dir "src/app/(admin)/procurement-management/vendor-adjustment" `
  --dir "src/app/(admin)/procurement-management/procurement-reports" `
  --dir "src/app/(admin)/inventory-management/opening-stock" `
  --dir "src/app/(admin)/inventory-management/manage-meterials-received" `
  --dir "src/app/(admin)/inventory-management/qc-inspection" `
  --dir "src/app/(admin)/inventory-management/debit-note"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (once `tests/procurement-po-bills-receiving-qc.spec.js` is added; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/procurement-po-bills-receiving-qc.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 14 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-14-procurement-po-bills-receiving-qc.md` created from `20-DAY-PLAN.md` and grounded in all 8 Day 14 frontend submodules (`TCL-HRM-SITE`), guidance files, unit test files, and ERP backend models/routers (`TCL-NEXORA-ERP-API`).
- **Pre-Verified Fixes & Carry-Forward Notes (from 2026-12-22 & 2026-12-23 Sessions):**
  - `CrudFilterPanel.jsx` `flex-column` key-warning fix (`bc4b39f17`) already eliminated the React key warning on `/inventory-management/manage-meterials-received` (`warnings=0` live).
  - `CreateGeneralGrnModal.jsx` 375px scroll concern refuted (`RHFLineItemsGrid` wraps its table in `<div className="table-responsive">`).
  - Fixed on 2026-12-23 (`be99e8211` in `TCL-HRM-SITE`, plus uncommitted `metadata_builder.py` / `tests.py` in `TCL-NEXORA-ERP-API`): `dropdownRegistry.js` trailing-separator cleanup (`contract`, `scope_change_request`, `subcontractor_package`, `schedule_task`) and `MetadataBuilder.add_contract()` optional `project_code` filtering.
- **Stage 2 (Day 14 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/procurement-po-bills-receiving-qc.spec.js`):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit all 8 Day 14 PO/Bills/Receiving/QC/DebitNote submodules, run all 9 unit suites + CodeRabbit, and add/run the 3-way match E2E spec)
