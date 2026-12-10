# Architecture D — Multi-Line Commercial & Financial Document

> **Use When:** A module manages transactional commercial, inventory, manufacturing, construction, or financial documents consisting of a **Document Header + Dynamic Line Items**, live money/tax/discount or Debit/Credit balance math, approval/posting/reversal workflows, attachments, PDF previews, and Accounting GL traceability.
>
> **Core `@/core` Engines:** `CrudListPage` (list), `CrudDetailsPage` (`[id]` detail), `RHFLineItemsGrid`, `CrudDocumentLinesSection`, `DocumentTotalsCard`, `AccountingTraceCard`, `GLPreviewPanel`, `DocumentAttachmentsSection`, `WorkflowActionModal`, `VoucherLink`, `erpMoney`, `todayDhaka`.

---

## 1. When to Choose Architecture D vs Adjacent Architectures

| Compare Against | Choose **Arch D** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch A (Full Lifecycle CRUD)** | The entity has document line items (editable in create/edit or inline/modal on `[id]`), fixed-point money waterfalls (`Subtotal → Discount → VAT/AIT → Total`) or Dr/Cr balancing, or posts vouchers to Accounting GL. | The entity is a lifecycle master or single-header record without commercial/journal line math (**Arch A**). |
| **Arch H (Interactive Workbench)** | The workflow follows the standard Document Lifecycle (`List → Create/Edit Modal with Lines → [id] Details → Submit/Approve/Post/Reverse → GL Voucher`). | The workflow is a non-document visual canvas like AR Collections Allocation, AI Summarizer, or Gantt (**Arch H**). |

---

## 2. Core Building Blocks & Data Flow

```text
CREATE / EDIT MODAL (Mode B: CrudModal + useForm)
┌─────────────────────────────────────────────────────────────────────────┐
│ Header Fields (RHFCompanyField, RHFDropdown, RHFDatePicker[todayDhaka]) │
│   │                                                                     │
│   ▼                                                                     │
│ <RHFLineItemsGrid                                                       │
│   mode="editable" | "pick"   (add/remove/duplicate OR select source PO) │
│   control={form.control}     (useFieldArray + row-indexed errors!)      │
│ />                                                                      │
│   │                                                                     │
│   ▼                                                                     │
│ <DocumentTotalsCard                                                     │
│   mode="commercial" | "journal"  (powered by erpMoney BigInt 10^4 math) │
│ />                                                                      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ POST -> Redirect to /[id]
                                    ▼
DOCUMENT DETAILS PAGE ([id]/page.jsx via CrudDetailsPage)
┌─────────────────────────────────────────────────────────────────────────┐
│ DetailsHeader                                                           │
│  ├─ Lifecycle Actions: Submit / Approve / Post / Certify / PDF / Excel  │
│  ├─ WorkflowActionModal (auto-triggered by requiresReason / promptFields│
│  │   for Reverse, Cancel, Reject, Hold, Revise with mandatory reason &  │
│  │   reversal_date defaulting to todayDhaka())                          │
│  └─ SignatoryCard (multi-layer approval timeline)                       │
├─────────────────────────────────────────────────────────────────────────┤
│ DetailsGrid (Header summary, party, dates, reference links)             │
├─────────────────────────────────────────────────────────────────────────┤
│ <CrudDocumentLinesSection                                               │
│   mode="modal" | "inline"    (auto-falls back to TableView if readOnly) │
│   showTotals totalsMode="commercial" | "journal"                        │
│ />                                                                      │
├─────────────────────────────────────────────────────────────────────────┤
│ <AccountingTraceCard record={record} glLines={previewLines} />          │
│  ├─ Posted / Reversed VoucherLinks (clickable -> /voucher-details/[id]) │
│  └─ <GLPreviewPanel /> (pre-posting Dr/Cr preview with Balanced badge)  │
├─────────────────────────────────────────────────────────────────────────┤
│ <DocumentAttachmentsSection /> (drag/drop upload, AppModal PDF/img view)│
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Standard Folder Structure

```text
src/app/(admin)/<domain>/<document-module>/
├── config/
│   ├── module.config.js           # Endpoints, filterKeys, headerActions (incl. BULK_SUBMIT)
│   ├── detail.config.js           # Header metadata, stats, sections, workflow actions
│   └── form.config.js             # Zod header + line-item array schema (z.array(...).min(1))
├── utils/
│   └── <doc>Api.js                # createCrudApi + submit/post/reverse/cancel/lines + pdfPreviewSource
├── hooks/
│   ├── use<Doc>TableConfig.js     # Listing columns (doc_no, party, total, status, VoucherLink)
│   └── use<Doc>LinesConfig.js     # Line grid columns + display columns
├── modals/
│   └── <Doc>Modal.jsx             # CrudModal + RHFLineItemsGrid + DocumentTotalsCard
├── page.jsx                       # CrudListPage (with optional draft bulkSubmit + createOptions)
├── [id]/
│   └── page.jsx                   # CrudDetailsPage + CrudDocumentLinesSection + AccountingTraceCard
└── __tests__/
    └── <doc>.test.js              # Config + API + Zod + erpMoney calculation tests
```

---

## 4. Canonical Implementation Blueprint

### 4.1 Create/Edit Modal With `RHFLineItemsGrid` + `DocumentTotalsCard`
```jsx
'use client';

import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Row, Col } from 'react-bootstrap';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFLineItemsGrid,
  DocumentTotalsCard,
  zodResolver,
  todayDhaka,
  computeLineTotal,
  computeCommercialTotals,
} from '@/core';
import { poSchema } from '../config/form.config';

export default function PurchaseOrderModal({ show, onHide, onSubmit, submitting, utilsApi }) {
  const form = useForm({
    resolver: zodResolver(poSchema),
    defaultValues: {
      company: '',
      supplier: '',
      order_date: todayDhaka(),
      lines: [{ item: '', quantity: 1, unit_price: 0, discount_pct: 0, tax_pct: 0 }],
    },
  });

  const watchedLines = useWatch({ control: form.control, name: 'lines' }) || [];
  const totals = useMemo(() => computeCommercialTotals(watchedLines), [watchedLines]);

  const lineColumns = useMemo(
    () => [
      { name: 'item', label: 'Item', type: 'dropdown', required: true, options: [], minWidth: 200 },
      { name: 'quantity', label: 'Qty', type: 'quantity', required: true, min: 0.001, width: 110 },
      { name: 'unit_price', label: 'Rate', type: 'currency', required: true, min: 0, width: 120 },
      { name: 'tax_pct', label: 'VAT %', type: 'percent', min: 0, max: 100, width: 95 },
      {
        key: 'line_total',
        label: 'Total',
        type: 'computed',
        isCurrency: true,
        bold: true,
        compute: (row) => computeLineTotal({
          quantity: row?.quantity,
          unitPrice: row?.unit_price,
          discountPct: row?.discount_pct,
          taxPct: row?.tax_pct,
        }).total,
      },
    ],
    []
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Purchase Order"
      size="xl"
      form={form}
      onSubmit={(data) => onSubmit(data, form)}
      submitting={submitting}
    >
      <Row className="g-3 mb-3">
        <Col md={4}><RHFCompanyField name="company" editDisabled required /></Col>
        <Col md={4}><RHFDropdown name="supplier" type="erp_proc_po_supplier" utilsApi={utilsApi} required /></Col>
        <Col md={4}><RHFDatePicker name="order_date" label="Order Date" required /></Col>
      </Row>

      <RHFLineItemsGrid
        control={form.control}
        setValue={form.setValue}
        name="lines"
        title="Order Lines"
        columns={lineColumns}
        emptyRow={{ item: '', quantity: 1, unit_price: 0, discount_pct: 0, tax_pct: 0 }}
        minRows={1}
        allowDuplicate
      />

      <div className="mt-3">
        <DocumentTotalsCard compact mode="commercial" totals={totals} currencySymbol="৳" />
      </div>
    </CrudModal>
  );
}
```

---

## 5. Working With Architecture D — Based on Situations

### Situation 1: Creating a Document by Picking Lines From an Upstream Source (PO → GRN, SO → Delivery, Delivery → Invoice, Requisition → PO)
- **Problem:** Users should select a subset of remaining lines from an upstream document and cap entered quantities at `remaining_qty`.
- **How to Handle:** Switch `RHFLineItemsGrid` to **`mode="pick"`**!
  - Automatically renders a header Select All (with indeterminate state) + per-row checkboxes (`pickField="selected"`).
  - Unchecked rows are visually dimmed and disabled automatically.
  - Add **`maxField: 'remaining_qty'`** on the quantity column — `RHFLineItemsGrid` validates exceeding quantity inline (`Max allowed: X`)!

### Situation 2: Double-Entry Accounting Documents (Vouchers, Manual Journals)
- **Problem:** Debit and Credit totals must match to the exact paisa/cent before allowing Submit/Post.
- **How to Handle:**
  1. Set `<DocumentTotalsCard mode="journal" lines={watchedLines} />` — renders Total Debit, Total Credit, Difference, and a green **Balanced** / red **Unbalanced** badge using `erpMoney` BigInt arithmetic.
  2. Gate the Submit/Resubmit actions in `CrudDetailsPage` using `isBalanced(debit, credit)` (or `sumMoney` + `subMoney`) so unbalanced drafts cannot be submitted.

### Situation 3: Editing Lines on the `[id]` Details Page — Modal vs Inline Mode
Choose based on how the backend exposes line updates:
- **Backend has per-line endpoints (`POST /lines/`, `PATCH /lines/:id/`, `DELETE /lines/:id/`):** Use **`<CrudDocumentLinesSection mode="modal" ... />`** with `formConfig` (or `LineModal`) + `onAddLine`, `onEditLine`, `onDeleteLine`.
- **Backend saves the entire lines array in one batch (`PATCH /document/:id/` or `PUT /lines/`):** Use **`<CrudDocumentLinesSection mode="inline" ... />`** with `gridColumns`, `schema`, and `onSaveLines`. It automatically displays an "Unsaved changes" badge + Save / Discard toolbar, maps row-indexed `400` server errors (`lines.2.quantity`) via `handleFormError`, and automatically degrades to a clean read-only `TableView` whenever `readOnly={!record.can_edit}`!

### Situation 4: Reversing, Cancelling, Holding, or Rejecting a Posted Document
- **Problem:** Financial/inventory reversals need a mandatory audit reason and often a `reversal_date` (defaulting to Dhaka local date, never UTC!).
- **How to Handle:** Declare the action in `CrudDetailsPage`'s `actions` array with `requiresReason: true` and `promptFields`:
  ```javascript
  {
    key: 'reverse',
    visibleWhen: (record, { can }) => record?.status === 'POSTED' && Boolean(can?.reverse),
    requiresReason: true,
    reasonField: 'reason',
    reasonLabel: 'Reversal Reason',
    promptFields: [
      { name: 'reversal_date', label: 'Reversal Date', type: 'date', required: true, defaultValue: todayDhaka(), col: 12 },
    ],
  }
  ```
  `DetailsHeader` automatically launches `WorkflowActionModal` with Zod validation and passes `{ reason, reversal_date }` to your `api.reverse(id, payload)` handler!

### Situation 5: Displaying GL Impact Preview Before Posting & Clickable Vouchers After Posting
- **How to Handle:** Render **`<AccountingTraceCard record={record} companyId={companyId} glLines={previewGlLines} />`** on `[id]/page.jsx`:
  - Before posting: `GLPreviewPanel` shows anticipated Dr/Cr lines with a live Balanced/Unbalanced check.
  - After posting/reversing: `normalizeAccountingVouchers` auto-extracts posted/reversal vouchers from `record` and renders unified clickable **`<VoucherLink />`** pills pointing to `/accounting/voucher-details/[entryId]`.

### Situation 6: Document Attachments (POD Uploads, Supplier Bills, Voucher Supporting Docs)
- **How to Handle:** Render **`<DocumentAttachmentsSection attachments={record.attachments} readOnly={!record.can_edit} onUpload={...} onDelete={...} />`**. It handles drag-and-drop, file size validation (`maxSizeMb`), image/PDF preview inside `AppModal` (with safe `URL.revokeObjectURL` cleanup), and `ActionConfirmModal` delete confirmation.

### Situation 7: Multiple Creation Paths + Draft Bulk Submit on the Listing Page
- **Example:** `manage-meterials-received` (GRN) supports "From PO" vs "General GRN" creation AND multi-row draft bulk submission.
- **How to Handle:**
  1. Pass `createOptions` to `CrudListPage` for multi-path creation.
  2. Wire `useRowSelection` + `makeSelectionColumn` + `CrudListPage` `bulkSubmit={{ active, ids, spec, documentLabel }}` for selecting multiple `DRAFT` documents and submitting them in one batch via `BulkSubmitModal`.

### Situation 8: Document PDF Preview & Excel Export
- **How to Handle:** Export `pdfPreviewSource: 'purchase-order'` (matching the backend source allowlist in `src/app/api/pdf-preview/pdfPreviewUtils.js`) on your `<doc>Api.js`. `CrudDetailsPage` / `DetailsHeader` automatically wires `export` to `openPdfPreview({ source, id })` and `excel_export` to `downloadBlob`.

### Situation 9: Exact Financial Math Without Floating-Point Drift
- **Rule:** NEVER compute prices, taxes, discounts, or Dr/Cr checks with raw JS `+`, `-`, `*`, `/` (`0.1 + 0.2 === 0.30000000000000004` breaks strict ledger balance checks!).
- **How to Handle:** Use `addMoney`, `subMoney`, `mulMoney`, `divMoney`, `percentOf`, `sumMoney`, `roundMoney`, `computeLineTotal`, `computeDocumentTotals`, `isBalanced` (or `erpMoney.add(...)`) from `@/core`. Format display strings with `formatAmount(val, 2)` — never call `erpMoney(val)` as a function!

---

## 6. Real Production Examples in This Codebase

- **Double-Entry Financial Document (Inline lines, Balanced guard, PDF/Excel, Reversal `promptFields`):** `src/app/(admin)/accounting/voucher-management/` & `voucher-details/[entryId]/`
- **Commercial P2P Documents (Inline lines, `RHFLineItemsGrid`, `erpMoney`):** `src/app/(admin)/procurement-management/purchase-order/`, `request-for-quotation/`, `vendor-bill/`
- **Inbound Inventory (Pick-lines from PO, Bulk Submit, Reversal, Voucher trace):** `src/app/(admin)/inventory-management/manage-meterials-received/`, `qc-inspection/`, `material-issue/`
- **Sales O2C Documents (Quotations → SO → Delivery POD → Sales Invoice → Returns/Notes):** `src/app/(admin)/sales-management/sales-orders/`, `deliveries/`, `sales-invoices/`
- **Manufacturing Documents (7-tab Production Order, BOM, Overhead True-Up):** `src/app/(admin)/production-management/bom/`, `production-orders/`
- **Construction Documents (IPC, RA, RevRec, Contracts, VOs, WIP Relief):** `src/app/(admin)/planning-forecasting/construction/ipc/[id]/`, `contracts/[id]/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'D'`):
- **Must use `@/core` document primitives** (`RHFLineItemsGrid`, `CrudDocumentLinesSection`, `DocumentTotalsCard`, `AccountingTraceCard`, `GLPreviewPanel`, `DocumentAttachmentsSection`) — legacy forks (`SalesDocumentModal`, `SalesLinesEditor`, `PickLinesModal`, `ReasonModal`, `DocumentLinesTable`, `SalesTotals`, `NoteDetail`, `Reverse*Modal`) are forbidden.
- **Detail `[id]` routes must use `CrudDetailsPage`.**
- **Never call `erpMoney(...)` as a function** — it is an arithmetic namespace object; use `formatAmount` / `formatCurrency` for display.
- **Never use `new Date().toISOString().slice(0, 10)`** — always use `todayDhaka()` so documents created after 6:00 PM UTC (midnight Dhaka) never get yesterday's accounting date!
- **Always pass `(err, form)` to `handleFormError(err, form, fallback)`** (or `(err, form.setError)` to `applyServerErrors`) so nested backend line errors (`lines[1].quantity`) highlight the exact failing cell inside `RHFLineItemsGrid`.
