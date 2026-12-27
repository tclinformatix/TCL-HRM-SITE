# Day 16 — Sales Management (Full Order-to-Cash, Collections, AR, Revenue, Intercompany & Reports)

> **Date:** 2026-12-23 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 28 `page.jsx` routes: 18 submodules + 10 `[id]` details under `src/app/(admin)/sales-management/`):**
> - **Setup & Master Data (5 submodules):**
>   - `sales-configuration` (one-row-per-company GL accounts, journals, `CreditCheckMode`, `InvoicePolicy`: `salesConfigApi.js`)
>   - `customer-groups` (Arch A/B: `form.config.js`, `detail.config.js`, `useCustomerGroupTableConfig`)
>   - `payment-terms` (installment schedules via `PaymentTermInstallmentsField`)
>   - `customers` & `customers/[id]` (`CustomerModal`, `CreditHoldModal`, `customerApi.js`, `detailRenderers.jsx`)
>   - `price-lists` & `price-lists/[id]` (`PriceListModal`, `priceListApi.js`, `detailRenderers.jsx`)
> - **Order-to-Cash Core (5 submodules):**
>   - `quotations` & `quotations/[id]` (`QuotationFormModal`, `useQuotationTableConfig`)
>   - `sales-orders` & `sales-orders/[id]` (`SalesOrderFormModal`, `LinkAdvanceModal`, `useSalesOrderTableConfig`)
>   - `deliveries` & `deliveries/[id]` (`DeliveryModals`, attachment upload/download, `useDeliveryTableConfig`)
>   - `sales-invoices` & `sales-invoices/[id]` (`NewSalesInvoiceModal`, `DirectInvoiceFormModal`, `ServicePeriodsModal`, `InvoiceMarginCard`, `useSalesInvoiceTableConfig`)
>   - `sales-returns` & `sales-returns/[id]` (`NewSalesReturnModal`, `useSalesReturnTableConfig`)
> - **Notes, Collections, AR, Write-Offs & Revenue (6 submodules):**
>   - `credit-notes` & `credit-notes/[id]` (`CreditFromInvoiceModal`, `SalesNoteFormModal`, `SalesNoteDetailTabs`)
>   - `debit-notes` & `debit-notes/[id]` (`SalesNoteFormModal`, `SalesNoteDetailTabs`)
>   - `collections` (`CollectionsWorkspace`, `AllocateModal`, `AutoMatchModal`, `CertificateModal`, `WriteOffModal`)
>   - `receivables` (`CrudWorkspaceHub`: `ageing`, `statement`, `dunning` tabs)
>   - `write-offs` (`useWriteOffTableConfig`, `detail.config.js`)
>   - `revenue` (`CrudWorkspaceHub`: `ledger`, `schedules`, `runs`, `dni`, `profit-centers` tabs)
> - **Cross-Company & Analytics (2 submodules + shared layer):**
>   - `intercompany` & `intercompany/[id]` (`RelationModal`, `intercompanyApi.js`, `useIntercompanyTableConfig`)
>   - `sales-reports` (Arch C `ReportHubPage`: `salesReportApi.js`)
>   - `_shared/` (`salesO2cApi.js`, `SalesDocumentComposerModal`, `SalesLinesSection`, `SalesPickLinesModal`, `useErpTableQuery`, `useSalesLinesTableConfig`)
>   - *Note:* 18 menu submodules = 5 Setup + 4 O2C + 1 Return + 6 Notes/AR/Revenue (`credit-notes`, `debit-notes`, `collections`, `receivables`, `write-offs`, `revenue`) + 2 (`intercompany`, `sales-reports`).
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/` — 28 files):**
> - `sales/` (27 files): `sales-configuration`, `customer-groups`, `payment-terms`, `customers` (+ `.detail`), `price-lists` (+ `.detail`), `quotations` (+ `.detail`), `sales-orders` (+ `.detail`), `deliveries` (+ `.detail`), `sales-invoices` (+ `.detail`), `sales-returns` (+ `.detail`), `credit-notes` (+ `.detail`), `debit-notes` (+ `.detail`), `collections`, `receivables`, `write-offs`, `revenue`, `intercompany` (+ `.detail`)
> - `erp-reports/sales-reports.guide.js`
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `customer_management/models.py`: `PaymentTerm` (`:20`), `PaymentTermInstallment` (`:51`), `CustomerGroup` (`:63`), `CustomerType` (`:89`), `Customer` (`:97`), `CustomerContact` (`:174`), `AddressType` (`:186`), `CustomerAddress` (`:192`) · `urls.py`: `customers/bulk` (*before* `customers`!), `customers`, `customer-groups`, `payment-terms`
> - `sales/sales_setup/models.py`: `CreditCheckMode` (`:14`), `InvoicePolicy` (`:20`), `SalesAccountingConfig` (`:32`)
> - `sales/common/models.py`: `SalesDocument` (`:22`), `SalesDocumentLine` (`:80`)
> - `sales/pricing/models.py`: `PriceListKind` (`:24`), `PriceListStatus` (`:30`), `PriceList` (`:42`), `PriceListLine` (`:113`)
> - `sales/quotation/models.py`: `QuotationStatus` (`:18`), `LostReason` (`:34`), `Quotation` (`:44`), `QuotationLine` (`:85`)
> - `sales/sales_order/models.py`: `SalesOrderType` (`:27`), `SalesOrderStatus` (`:35`), `CreditStatus` (`:48`), `Fulfilment` (`:57`), `SalesOrder` (`:67`), `SalesOrderLine` (`:128`), `SalesOrderAdvance` (`:158`)
> - `sales/delivery/models.py`: `DeliveryStatus` (`:32`), `Delivery` (`:43`), `DeliveryLine` (`:109`), `DeliveryAttachment` (`:149`)
> - `sales/sales_invoice/models.py`: `InvoiceSource` (`:31`), `InvoiceStatus` (`:39`), `PaymentStatus` (`:48`), `SalesInvoice` (`:59`), `SalesInvoiceLine` (`:115`)
> - `sales/sales_return/models.py`: `ReturnStatus` (`:40`), `ReturnCondition` (`:47`), `SalesReturn` (`:52`), `SalesReturnLine` (`:99`), `NoteStatus` (`:127`), `CreditNoteReason` (`:140`), `DebitNoteReason` (`:147`), `CreditNote` (`:153`), `CreditNoteLine` (`:194`), `DebitNote` (`:206`), `DebitNoteLine` (`:245`)
> - `sales/receivables/models.py`: `SettlementSource` (`:28`), `SettlementStatus` (`:36`), `ARSettlement` (`:41`), `CertificateType` (`:85`), `CertificateStatus` (`:90`), `WithholdingCertificate` (`:97`), `WriteOffReason` (`:144`), `WriteOffStatus` (`:149`), `ARWriteOff` (`:156`), `DunningLevel` (`:196`), `DunningLog` (`:202`)
> - `sales/revenue/models.py`: `ScheduleStatus` (`:31`), `DeferredRevenueSchedule` (`:37`), `DeferredRevenueLine` (`:64`), `RunType` (`:79`), `RunStatus` (`:85`), `RevenueRun` (`:90`), `AccrualLine` (`:126`)
> - `accounting/intercompany/models.py`: `IntercompanyRelation` (`:25`), `IntercompanyItemMap` (`:82`), `LinkStatus` (`:99`), `IntercompanyOrderLink` (`:108`), `IntercompanyLineLink` (`:121`), `IntercompanyDeliveryLink` (`:129`), `IntercompanyInvoiceLink` (`:146`), `IntercompanyReturnLink` (`:163`) · `urls.py`: `/api/intercompany/relations`
> - `sales/reports/urls.py` (`/api/sales/reports/`): `catalogue`, `lookups`, + **15 report slugs** (`preview/`, `pdf/`, `excel/` each): `quotation-conversion`, `price-list-audit`, `open-orders`, `delivery-register`, `delivered-not-invoiced`, `sales-register`, `sales-analysis`, `output-vat-register`, `note-register`, `ar-ageing`, `customer-statement`, `dso`, `collection-efficiency`, `intercompany-reconciliation`, `intercompany-elimination`
>
> **Intentional Backend Contracts to Preserve:**
> - **Company query key is `company`** (NOT `company_id`!) across all `/api/sales/*` endpoints (`salesO2cApi.js`: `companyParamKey: 'company'`, `updateMethod: 'put'`, `/fetch/`, `/detail/`, `/create/`, `/update/`, `/delete/`, `/get-history/`, `/get-model-history/`).
> - `customers/bulk` registered *before* `customers` in `customer_management/urls.py`.
> - `/api/sales/invoices` (not `/sales-invoices`), `/api/sales/returns` (not `/sales-returns`), and `/api/intercompany/relations` (under `accounting/intercompany`).
> - `sales/sales_setup/models.py` account resolution cascade: document party/item category → `SalesAccountingConfig` → treasury config (so existing receipt AR control accounts work automatically).
>
> **Downstream Consumers:** Day 10–11 (`accounting` AR control, `receipt-management` allocations, `Voucher` GL), Day 15 (`stock-management` `SALES_ISSUE`/`SALES_RETURN` & `gl-reconciliation`), Day 17 (`production-management` `MAKE_TO_ORDER` SO fulfilment), Day 20 (`dashboards/sales-analytics` + Golden Path O2C E2E)

---

## 1. Big Picture: Full Order-to-Cash (O2C), AR & Revenue Value Chain

Day 14–15 executed **Procure-to-Pay** and **Inventory Control** (getting stock into `AVAILABLE` and proving Stock ↔ GL). **Day 16 executes Order-to-Cash — turning customer demand into delivered goods, recognized revenue, cash collections, and intercompany eliminations:**

1. **Setup & Commercial Masters (`sales-configuration`, `customer-groups`, `payment-terms`, `customers`, `price-lists`):** One-row-per-company GL/journal/policy config (`CreditCheckMode`: `NONE`/`WARN`/`BLOCK`; `InvoicePolicy`: `ON_DELIVERY`/`ON_ORDER`), installment payment terms, customer credit limits & holds, and versioned price lists.
2. **Quotation → Sales Order → Delivery → Invoice (`quotations`, `sales-orders`, `deliveries`, `sales-invoices`):** Revisions & lost-reason tracking (`Quotation`) convert into `SalesOrder` (`STANDARD`, `SERVICE`, `INTERNAL_PROJECT`, `INTERCOMPANY`, `BLANKET`) with credit checks (`PASSED`/`WARNED`/`BLOCKED`/`RELEASED`), advance links (`SalesOrderAdvance`), and `STOCK` vs `MAKE_TO_ORDER` fulfilment. `Delivery` ships `AVAILABLE` stock (`SALES_ISSUE` ledger + COGS voucher + attachments). `SalesInvoice` bills from 5 sources (`DELIVERY`, `CONSOLIDATED`, `ORDER`, `MILESTONE`, `DIRECT`), showing margin (`InvoiceMarginCard`) and optional deferred service periods (`ServicePeriodsModal`).
3. **Returns, Credit/Debit Notes & Write-Offs (`sales-returns`, `credit-notes`, `debit-notes`, `write-offs`):** Returned goods restore stock (`GOOD` → `AVAILABLE`, `DAMAGED` → `QUARANTINE` for QC!) and can auto-raise a linked `CreditNote`. Free-standing or invoice-linked `CreditNote`/`DebitNote` and `ARWriteOff` (`BAD_DEBT`/`SMALL_BALANCE`) adjust customer open balances.
4. **Collections, Receivables & Revenue (`collections`, `receivables`, `revenue`):** `ARSettlement` unifies 5 settlement sources (`RECEIPT`, `ADVANCE`, `CERTIFICATE` [VDS/AIT Mushak-6.6], `CREDIT_NOTE`, `WRITE_OFF`) with `from_advance` reclass and realised `fx_difference`. `receivables` reads the exact same open items for `Ageing`, `Statement`, and `Dunning`. `revenue` tracks the revenue ledger, `DeferredRevenueSchedule`, month-end `RevenueRun` (`DEFERRED_RELEASE`, `ACCRUAL`, `ACCRUAL_REVERSAL`), `Delivered, Not Invoiced`, and `Profit Centers`.
5. **Intercompany & Reports (`intercompany`, `sales-reports`):** Links mirror orders/deliveries/invoices/returns across group companies (`accounting/intercompany`) feeding `intercompany-reconciliation` and `intercompany-elimination` reports among the 15 `sales/reports` endpoints.

### View 1: Upstream Dependencies → Day 16 O2C & Revenue Engine → Downstream Ledgers

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 10–15)                      │
  │  • Day 10: FiscalPeriod, Journals, COA, TaxCodes & Cost Centers         │
  │  • Day 11: Receipt Management (Receipt & ReceiptAllocation → AR)        │
  │  • Day 12 & 15: Items, UOM, Warehouses & AVAILABLE stock                │
  │  • Day 17 (optional): Production Orders for MAKE_TO_ORDER SO lines      │
  └───────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 DAY 16: FULL ORDER-TO-CASH & REVENUE                    │
  │                                                                         │
  │  [1. Commercial]       [2. Fulfilment & Bill]    [3. Cash & Revenue]    │
  │  • Sales Config        • Delivery (SALES_ISSUE   • Collections / Auto-  │
  │  • Groups/Terms          + COGS voucher)           Match / VDS-AIT Cert │
  │  • Customers & Credit  • Sales Invoice (5 modes  • Receivables (Ageing/ │
  │  • Price Lists           + ServicePeriods)         Statement/Dunning)   │
  │  • Quotation → SO      • Return (GOOD→AVAIL,     • Write-Offs           │
  │    (credit check +       DAMAGED→QUARANTINE)     • Revenue (Deferred /  │
  │     advance link)      • Credit / Debit Notes      Accrual / Profit Ctr)│
  │                        • Intercompany Links      • 15 Sales Reports     │
  └─────────┬─────────────────────────┬─────────────────────────┬───────────┘
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
  │ Day 15: Stock    │      │ Day 10–11: GL/AR │      │ Day 20: Analytics   │
  │ • SALES_ISSUE /  │      │ • Dr AR / Cr Rev │      │ • Sales Analytics   │
  │   SALES_RETURN   │      │ • Output VAT/AIT │      │ • IC Elimination    │
  │ • Stock ↔ GL Tie │      │ • Deferred/Accr  │      │ • Golden Path O2C   │
  └──────────────────┘      └──────────────────┘      └─────────────────────┘
```

### View 2: Document Status Pipelines

```text
  Quotation:     DRAFT → PENDING_APPROVAL → APPROVED → PARTIALLY_CONVERTED → CONVERTED
                   └─► REJECTED / REVISED / LOST (LostReason) / CANCELLED

  Sales Order:   DRAFT → (CREDIT_HOLD) → PENDING_APPROVAL → APPROVED → PARTIALLY_DELIVERED → DELIVERED → CLOSED
                   └─► REJECTED / ON_HOLD / CANCELLED

  Delivery:      DRAFT → DISPATCHED → DELIVERED (or CANCELLED / REVERSED)

  Sales Invoice: DRAFT → PENDING_APPROVAL → POSTED (or REJECTED / REVERSED / CANCELLED)
                 PaymentStatus: UNPAID → PARTIALLY_PAID → PAID

  Sales Return:  DRAFT → RECEIVED (or REVERSED / CANCELLED)
                 └─ ReturnCondition: GOOD → AVAILABLE | DAMAGED → QUARANTINE (for QC)

  Credit/Debit:  DRAFT → PENDING_APPROVAL → POSTED (or REJECTED / REVERSED / CANCELLED)
  WHC / WriteOff: DRAFT → POSTED (or CANCELLED / REVERSED)
  Revenue Run:   POSTED (or REVERSED)
```

---

## 2. Deep Dive: Every Part, Relations & Key Edge Cases

---

### Part 1 — Setup & Master Data (`sales-configuration`, `customer-groups`, `payment-terms`, `customers`, `price-lists`)

- **Backend:** `sales/sales_setup/models.py` (`SalesAccountingConfig`, `CreditCheckMode`, `InvoicePolicy`), `customer_management/models.py` (`PaymentTerm`, `PaymentTermInstallment`, `CustomerGroup`, `Customer`, `CustomerContact`, `CustomerAddress`), `sales/pricing/models.py` (`PriceList`, `PriceListLine`, `PriceListKind`, `PriceListStatus`).
- **Frontend:** `sales-configuration/`, `customer-groups/`, `payment-terms/` (`PaymentTermInstallmentsField`), `customers/` (+ `[id]`, `CustomerModal`, `CreditHoldModal`), `price-lists/` (+ `[id]`, `PriceListModal`).
- **Tests:** `salesConfiguration.test.js`, `customerGroups.test.js`, `paymentTerms.test.js`, `customers.test.js`, `priceLists.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Account Resolution Cascade** | Document party/item category → `SalesAccountingConfig` → treasury config (reuses treasury AR control & customer advance accounts if left blank). |
| 2 | **Customer Credit Hold & Bulk Upload** | `CreditHoldModal` updates hold status; `customers/bulk` registered before `customers` avoids `{pk}` `404` traps. |
| 3 | **Installment Terms Validation** | `PaymentTermInstallmentsField` installments sum to `100%` before saving. |
| 4 | **Price List Kind & Status** | Overlapping/expired `PriceList` lines honour active status and validity dates. |

---

### Part 2 — Quotations & Sales Orders (`quotations`, `sales-orders`)

- **Backend:** `sales/quotation/models.py` (`QuotationStatus`, `LostReason`, `Quotation`, `QuotationLine`), `sales/sales_order/models.py` (`SalesOrderType`, `SalesOrderStatus`, `CreditStatus`, `Fulfilment`, `SalesOrder`, `SalesOrderLine`, `SalesOrderAdvance`).
- **Frontend:** `quotations/` (+ `[id]`, `QuotationFormModal`), `sales-orders/` (+ `[id]`, `SalesOrderFormModal`, `LinkAdvanceModal`, `from-quotation/`).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Quotation Revisions & Lost Reason** | Revisions link via `revision_of` (`REVISED`); marking lost captures mandatory `LostReason` enum (`PRICE`, `COMPETITOR`, `DELIVERY`, `SPECIFICATION`, `NO_DECISION`, `EXPIRED`, `OTHER`). |
| 2 | **Partial/Full Conversion to SO** | Converting some lines sets `PARTIALLY_CONVERTED`; converting all sets `CONVERTED` and prevents over-conversion. |
| 3 | **Credit Check (`NONE` / `WARN` / `BLOCK`)** | `BLOCK` puts over-limit orders into `CREDIT_HOLD` (`CreditStatus.BLOCKED`) until explicitly released (`RELEASED`) by an authorized override. |
| 4 | **Order Types & Advance Linking** | Supports `STANDARD`, `SERVICE`, `INTERNAL_PROJECT`, `INTERCOMPANY`, `BLANKET`; `LinkAdvanceModal` attaches `SalesOrderAdvance` for later settlement against invoices. |

---

### Part 3 — Deliveries & Sales Invoices (`deliveries`, `sales-invoices`)

- **Backend:** `sales/delivery/models.py` (`DeliveryStatus`, `Delivery`, `DeliveryLine`, `DeliveryAttachment`), `sales/sales_invoice/models.py` (`InvoiceSource`, `InvoiceStatus`, `PaymentStatus`, `SalesInvoice`, `SalesInvoiceLine`).
- **Frontend:** `deliveries/` (+ `[id]`, `DeliveryModals`, multipart attachment upload/blob download), `sales-invoices/` (+ `[id]`, `NewSalesInvoiceModal`, `DirectInvoiceFormModal`, `ServicePeriodsModal`, `InvoiceMarginCard`).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Delivery Stock & COGS Posting** | Dispatch/delivery consumes `AVAILABLE` stock (`SALES_ISSUE` in Day 15 ledger) and posts `Dr COGS / Cr Inventory` via `delivery_journal` (falling back to `sales_journal`). |
| 2 | **5 Invoice Sources (`InvoiceSource`)** | `DELIVERY`, `CONSOLIDATED` (multiple deliveries), `ORDER`, `MILESTONE` (% of order), and `DIRECT` (walk-in) respect company `InvoicePolicy` (`ON_DELIVERY` vs `ON_ORDER`). |
| 3 | **Service Periods & Margin Card** | `ServicePeriodsModal` (`PUT /invoices/{id}/service-periods/`) creates `DeferredRevenueSchedule` lines for revenue recognition; `InvoiceMarginCard` computes live gross margin without NaN. |
| 4 | **Reversal / Cancellation Symmetry** | Reversing a delivery emits `SALES_ISSUE_REVERSAL`; reversing an invoice restores unbilled qty on the source delivery/order. |

---

### Part 4 — Returns, Credit/Debit Notes & Write-Offs (`sales-returns`, `credit-notes`, `debit-notes`, `write-offs`)

- **Backend:** `sales/sales_return/models.py` (`ReturnStatus`, `ReturnCondition`, `SalesReturn`, `SalesReturnLine`, `NoteStatus`, `CreditNoteReason`, `DebitNoteReason`, `CreditNote`, `DebitNote`), `sales/receivables/models.py` (`WriteOffReason`, `WriteOffStatus`, `ARWriteOff`).
- **Frontend:** `sales-returns/` (+ `[id]`, `NewSalesReturnModal`), `credit-notes/` (+ `[id]`, `CreditFromInvoiceModal`), `debit-notes/` (+ `[id]`, `SalesNoteFormModal`), `write-offs/`. Tests: `writeOffs.test.js`, `salesSchemasAndDetails.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **`GOOD` vs `DAMAGED` Return Condition** | `GOOD` returns restock straight into `AVAILABLE` (`SALES_RETURN`); `DAMAGED` routes into `QUARANTINE` for Day 14 QC disposition. |
| 2 | **Return-Driven Credit Note** | Setting `SalesReturn.invoice` auto-links/raises a `CreditNote` (`OneToOneField` `sales_return`) for invoiced returns; free-standing credits leave `invoice` null. |
| 3 | **Debit Note & Write-Off Governance** | `DebitNote` adds post-invoice price/additional charges to AR; `ARWriteOff` clears `BAD_DEBT`/`SMALL_BALANCE` open items via `ARSettlement` (`source=WRITE_OFF`). |

---

### Part 5 — Collections, Receivables & Revenue (`collections`, `receivables`, `revenue`)

- **Backend:** `sales/receivables/models.py` (`ARSettlement`, `SettlementSource`, `WithholdingCertificate`, `CertificateType`, `DunningLog`, `DunningLevel`), `sales/revenue/models.py` (`DeferredRevenueSchedule`, `DeferredRevenueLine`, `RevenueRun`, `RunType`, `AccrualLine`).
- **Frontend:** `collections/` (`CollectionsWorkspace`, `AllocateModal`, `AutoMatchModal`, `CertificateModal`, `WriteOffModal`), `receivables/` (`ageing`, `statement`, `dunning` tabs), `revenue/` (`ledger`, `schedules`, `runs`, `dni`, `profit-centers` tabs). Tests: `collectionsWorkbench.test.js`, `salesCalculations.test.js`, `salesHelpers.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Unified `ARSettlement` Sources** | Open items settle from `RECEIPT`, `ADVANCE` (`from_advance` reclass from Customer Advances → AR), `CERTIFICATE` (VDS/AIT Mushak-6.6), `CREDIT_NOTE`, or `WRITE_OFF`, recording realised `fx_difference`. |
| 2 | **Withholding Certificate Uniqueness** | Unique `(customer, certificate_type, certificate_no)` prevents duplicate Mushak-6.6 / AIT postings (`400`). |
| 3 | **Single Source of Truth (`Receivables`)** | `ageing`, `statement`, and `dunning` read the exact same open items as `collections`; clearing `company` clears `customer`, `page`, and `search`. |
| 4 | **Revenue Runs (`RunType`)** | `DEFERRED_RELEASE` releases monthly `DeferredRevenueLine` amounts; `ACCRUAL` recognises delivered-not-invoiced revenue and `ACCRUAL_REVERSAL` reverses prior month-end accruals cleanly. |

---

### Part 6 — Intercompany & Sales Reports (`intercompany`, `sales-reports`)

- **Backend:** `accounting/intercompany/models.py` (`IntercompanyRelation`, `IntercompanyItemMap`, `LinkStatus`, Order/Line/Delivery/Invoice/Return links) at `/api/intercompany/relations`; `sales/reports/urls.py` (`catalogue`, `lookups`, + 15 report slugs each serving `preview/`, `pdf/`, `excel/`).
- **Frontend:** `intercompany/` (+ `[id]`, `RelationModal`, `intercompanyApi.js`), `sales-reports/` (`ReportHubPage`, `salesReportApi.js`). Tests: `intercompanyModule.test.js`, `src/__tests__/intercompany.test.js`, `salesReports.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Intercompany Mirror Links** | Active `IntercompanyRelation` + `IntercompanyItemMap` link seller SO/DN/SI/Return to buyer PO/GRN/Bill/Return and feed `intercompany-reconciliation` & `intercompany-elimination` reports. |
| 2 | **15 Sales Report Endpoints** | Every slug in `REPORT_VIEWSETS` serves `preview/` (JSON), `pdf/` (inline PDF), and `excel/` (`.xlsx` with live formulas/charts). |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Read-Only Smoke Checks (Covered by `tests/sales-production.spec.js`)

> **Authoring Notes:** `sales-production.spec.js` passes `?company=${E2E_COMPANY_ID}` to sales/production routes and leaves `/dashboards/*` bare (HRM int ID vs ERP UUID). Guard `afterAll` `.auth/user.json` writebacks with `hrm_refresh`.

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Setup & Masters** | Visit `sales-configuration`, `customer-groups`, `payment-terms`, `customers` (+ `[id]`), `price-lists` (+ `[id]`). | All APIs return `200`; `customers/bulk` never `404`s as `{pk}`; zero React warnings/overflow. |
| **A2. O2C Documents** | Visit `quotations`, `sales-orders`, `deliveries`, `sales-invoices`, `sales-returns`, `credit-notes`, `debit-notes` and open first `[id]` row on each populated list (`TCL-QTN-*`, `TCL-SO-*`, `TCL-DN-*`, `TCL-SI-*`). | Zero `4xx`/`5xx` (other than permission `403`s skipped by spec); `company=` param sent (not `company_id`). |
| **A3. Collections, AR, Revenue, IC & Reports** | Visit `collections`, `receivables` (cycle `Ageing`, `Statement`, `Dunning`), `write-offs`, `revenue` (cycle all 5 tabs), `intercompany` (+ `[id]`), `sales-reports` (preview 1 report + export). | Zero console errors; `Ageing` customer click navigates to `Statement` with `customer=` set. |

### Suite B — Click-by-Click Transactional O2C Procedures *(non-prod/disposable DB)*

| Step | Action to Perform | Expected DB, Stock, AR & GL Outcomes |
|---|---|---|
| **B1. Quotation → Sales Order (+ Credit Check)** | Create & approve a `Quotation` (`qty 10 @ 200`), convert to `SalesOrder` (`STANDARD`, `STOCK`), confirm credit check (`PASSED`, or test `BLOCK` → `CREDIT_HOLD` → override `RELEASED`). | `Quotation.status` → `CONVERTED`; `SalesOrder.status` → `APPROVED`. **Stock/GL:** zero movement or posting yet (commitment only). |
| **B2. Delivery (Stock Out + COGS)** | From `deliveries`, create from the B1 SO (`qty 10` from `AVAILABLE` warehouse), optionally attach POD file, mark `DISPATCHED`/`DELIVERED`. | `Delivery.status` → `DELIVERED`; `SalesOrder.status` → `DELIVERED`. **Stock:** `-10` `AVAILABLE` (`SALES_ISSUE`). **GL:** `Dr COGS / Cr Inventory` balanced voucher. |
| **B3. Sales Invoice & Return / Credit Note** | Create `SalesInvoice` from the B2 delivery (`DELIVERY` source), submit & post (`POSTED`). Then create a `SalesReturn` (`qty 2`, `GOOD` + test `DAMAGED` separately) linked to the invoice, receive it (`RECEIVED`), and post the linked `CreditNote` (`POSTED`). | **Invoice:** `PaymentStatus = UNPAID`; **GL:** `Dr AR / Cr Revenue (+ Output VAT)`. **Return (`GOOD`):** `+2` `AVAILABLE` (`SALES_RETURN`) + `Dr Inventory / Cr COGS`; (`DAMAGED` lands in `QUARANTINE`). **Credit Note:** reduces AR open balance (`Dr Revenue/VAT / Cr AR`). |
| **B4. Collections, VDS/AIT Certificate & Write-Off** | On `collections`, allocate a posted customer `Receipt` (or `AutoMatchModal`), verify duplicate `WithholdingCertificate` `(customer, certificate_type, certificate_no)` returns `400`, post a valid VDS/AIT certificate (`POSTED`), and test a `SMALL_BALANCE` `ARWriteOff` if residual remains. | `ARSettlement` rows (`ACTIVE`) reduce open amount; `SalesInvoice.PaymentStatus` shifts `UNPAID → PARTIALLY_PAID → PAID`; `receivables` `Ageing` & `Statement` reflect the exact same reduced balance. |
| **B5. Deferred Revenue & Month-End Run** | On a `SERVICE` invoice, open `ServicePeriodsModal` (`PUT /service-periods/`), verify `DeferredRevenueSchedule` created on `revenue?tab=schedules`, then run `Month-end Runs` (`DEFERRED_RELEASE` / `ACCRUAL`). | `RevenueRun.status` → `POSTED`; `DeferredRevenueSchedule.released_amount` advances; **GL:** `Dr Deferred Revenue / Cr Revenue` (balanced). |

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 16 Frontend Unit Tests (all 11 local sales suites + 5 root sales/IC suites + 2 guards = 18 suites)
npx vitest run `
  "src/app/(admin)/sales-management/_shared/__tests__/salesO2cContracts.test.js" `
  "src/app/(admin)/sales-management/_shared/__tests__/salesSchemasAndDetails.test.js" `
  "src/app/(admin)/sales-management/collections/__tests__/collectionsWorkbench.test.js" `
  "src/app/(admin)/sales-management/customer-groups/__tests__/customerGroups.test.js" `
  "src/app/(admin)/sales-management/customers/__tests__/customers.test.js" `
  "src/app/(admin)/sales-management/intercompany/__tests__/intercompanyModule.test.js" `
  "src/app/(admin)/sales-management/payment-terms/__tests__/paymentTerms.test.js" `
  "src/app/(admin)/sales-management/price-lists/__tests__/priceLists.test.js" `
  "src/app/(admin)/sales-management/sales-configuration/__tests__/salesConfiguration.test.js" `
  "src/app/(admin)/sales-management/sales-reports/__tests__/salesReports.test.js" `
  "src/app/(admin)/sales-management/write-offs/__tests__/writeOffs.test.js" `
  "src/__tests__/salesCalculations.test.js" `
  "src/__tests__/salesDashboard.test.js" `
  "src/__tests__/salesFoundation.test.js" `
  "src/__tests__/salesHelpers.test.js" `
  "src/__tests__/intercompany.test.js" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/sales-management"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (existing read-only sweep; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
$env:E2E_COMPANY_ID="<erp_company_uuid>"
npx playwright test tests/sales-production.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 16 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-16-sales-management.md` created from `20-DAY-PLAN.md` and grounded in all 18 submodules / 28 `page.jsx` routes (`TCL-HRM-SITE`), 28 guidance files, 18 Vitest suites, and ERP backend models/routers (`customer_management`, `sales`, `accounting/intercompany`).
- **Pre-Verified Carry-Forward Notes (from 2026-12-22 E2E Sweep):**
  - `tests/sales-production.spec.js` previously saw `[PERF ALERT]` console noise on some routes; re-verify cleanly with `E2E_COMPANY_ID` set.
- **Stage 2 (Day 16 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/sales-production.spec.js` + transactional O2C smoke):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit all 18 Day 16 sales submodules, run all 18 unit suites + CodeRabbit, and re-run `tests/sales-production.spec.js` with `E2E_COMPANY_ID`)
