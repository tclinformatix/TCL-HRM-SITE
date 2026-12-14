# Architecture B — Master Data & Quick-View Modal CRUD

> **Use When:** A module manages compact master records, reference tables, settings lists, or lightweight workflow queues that live **entirely on the listing screen** with **no `[id]` detail route**.
>
> **Core `@/core` Engines:** `CrudListPage (isNavigation={false})`, `useCrudList`, `CrudFormModal`, `CrudDetailModal`, `WorkflowActionModal`.

---

## 1. When to Choose Architecture B vs Adjacent Architectures

| Compare Against | Choose **Arch B** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch A (Full Lifecycle CRUD)** | Records have ~3–12 fields, no child tabs/sub-tables, and users expect instant quick-view/edit modals without leaving the table (50% fewer files, zero `[id]` folder). | Records need a deep `[id]` URL, signatory chains, KPI strips, or child tables (**Arch A**). |
| **Arch F (Company-Singleton Config)** | Each company has **many** rows (e.g., many Payment Terms, Voucher Types, Batches, Customer Groups). | Each company has **at most one** settings record (**Arch F**). |
| **Arch E (Workspace Hub)** | The master table stands alone at its own sidebar route. *(Note: Arch B tables are also frequently hosted as leaf tabs inside an Arch E hub!)* | Multiple master tables belong together under one tabbed menu (**Arch E** hosting Arch B tabs). |

---

## 2. Core Building Blocks & Data Flow

```text
                       page.jsx (Zero [id]/ folder!)
┌─────────────────────────────────────────────────────────────────────────┐
│ useCrudList(MODULE_CONFIG, moduleApi)                                   │
│   • Permissions (can.view / create / update / delete / auditViewModel)  │
│   • Company scope + URL filters + Search + Pagination (TanStack Query)  │
│   • Delete confirmation + Record/Model History modals                   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ <CrudListPage                                                           │
│   isNavigation={false}                                                  │
│   formConfig={FORM_CONFIG}     ──► Auto-wires Create & Edit             │
│                                    <CrudFormModal /> (zero JSX!)        │
│   detailConfig={DETAIL_CONFIG} ──► Auto-wires Row Click & View action   │
│                                    to <CrudDetailModal /> (zero JSX!)   │
│ />                                                                      │
│   • Optional: fetchDetail: true in formConfig / detailConfig fetches    │
│     fresh api.getById(id) automatically when opening View / Edit!       │
│   • Optional: WorkflowActionModal for queue actions (Approve/Reverse)   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Standard Folder Structure

```text
src/app/(admin)/<domain>/<module>/
├── config/
│   ├── module.config.js           # hasDetailsPage: false, isNavigation: false
│   ├── form.config.js             # Zod schema + declarative fields/sections (Mode A!)
│   └── detail.config.js           # Title, status, sections for CrudDetailModal
├── utils/
│   └── <module>Api.js             # createCrudApi(...)
├── hooks/
│   └── use<Module>TableConfig.js  # Columns using make*Column factories
├── page.jsx                       # ~25–40 lines — ZERO custom Create/Edit/View modals!
└── __tests__/
    └── <module>.test.js           # testModuleConfig + testCrudApi + testZodSchema
```

---

## 4. Canonical Implementation Blueprint

### 4.1 `config/module.config.js`
```javascript
import { defineModuleConfig, FEATURE_KEYS, HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

export const PAYMENT_TERMS_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYMENT_TERMS, {
  modelName: 'Payment Term',
  recordLabel: (row) => row?.name || `Term #${row?.id}`,
  apiBasePath: '/api/sales/payment-terms',
  hasDetailsPage: false,
  isNavigation: false,
  filterKeys: ['is_active'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  search: { param: 'search', placeholder: 'Search payment terms by name or code...' },
  emptyText: 'No payment terms found.',
  guideId: 'payment-terms',
});
```

### 4.2 `config/form.config.js` (Mode A — Declarative)
```javascript
import { z } from 'zod';
import { zRequiredId, zNonNegativeNumber } from '@/core';

export const paymentTermSchema = z.object({
  company: zRequiredId('Company is required.'),
  code: z.string().trim().min(1, 'Code is required.'),
  name: z.string().trim().min(1, 'Name is required.'),
  due_days: zNonNegativeNumber('Due days must be 0 or greater.'),
  is_active: z.boolean().default(true),
});

export const PAYMENT_TERM_FORM_CONFIG = {
  modelName: 'Payment Term',
  schema: paymentTermSchema,
  defaultValues: { company: '', code: '', name: '', due_days: 30, is_active: true },
  fields: [
    { name: 'company', type: 'company', label: 'Company', required: true, editDisabled: true, col: 12 },
    { name: 'code', type: 'text', label: 'Term Code', required: true, placeholder: 'NET-30', col: 6 },
    { name: 'name', type: 'text', label: 'Term Name', required: true, placeholder: 'Net 30 Days', col: 6 },
    { name: 'due_days', type: 'number', label: 'Due Days', required: true, min: 0, col: 6 },
    { name: 'is_active', type: 'switch', label: 'Active', col: 6 },
  ],
};
```

### 4.3 `config/detail.config.js` (Quick-View Modal)
```javascript
import { formatDateText } from '@/core';

export const PAYMENT_TERM_DETAIL_CONFIG = {
  title: (record) => record?.name,
  subtitle: (record) => record?.code,
  status: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  sections: [
    {
      title: 'Term Details',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Code', key: 'code' },
        { label: 'Name', key: 'name' },
        { label: 'Due Days', key: 'due_days' },
        { label: 'Created At', key: 'created_at', format: (v) => formatDateText(v) },
      ],
    },
  ],
};
```

### 4.4 `page.jsx`
```jsx
'use client';

import { CrudListPage, useCrudList } from '@/core';
import { PAYMENT_TERMS_CONFIG } from './config/module.config';
import { PAYMENT_TERM_FORM_CONFIG } from './config/form.config';
import { PAYMENT_TERM_DETAIL_CONFIG } from './config/detail.config';
import { paymentTermsApi } from './utils/paymentTermsApi';
import { usePaymentTermsTableConfig } from './hooks/usePaymentTermsTableConfig';

export default function PaymentTermsPage() {
  const crud = useCrudList(PAYMENT_TERMS_CONFIG, paymentTermsApi);
  const { columns } = usePaymentTermsTableConfig();

  return (
    <CrudListPage
      config={PAYMENT_TERMS_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={PAYMENT_TERM_FORM_CONFIG}
      detailConfig={PAYMENT_TERM_DETAIL_CONFIG}
    />
  );
}
```

---

## 5. Working With Architecture B — Based on Situations

### Situation 1: List API Returns Slim Rows — Need Full Record on View or Edit
- **Problem:** The list endpoint omits large nested fields (e.g., long notes, linked accounts, or child metadata) that you need in `CrudDetailModal` or `CrudFormModal` edit mode.
- **How to Handle:** Set **`fetchDetail: true`** in `detailConfig` and/or `formConfig`!
  - `CrudListPage` automatically triggers a TanStack `useQuery` calling `crud.api.getById(id)` when the user opens View or Edit, shows a loading spinner in `CrudDetailModal`, and disables Save until the fresh record arrives (with `staleTime: 0` on edit!).

### Situation 2: Read-Only Workflow Queue (No Create/Edit Form — Only View + Approve/Reverse/Cancel)
- **Example:** `sales-management/write-offs` (write-offs are created from Collections workbench, then reviewed/approved/reversed from the Write-Offs queue).
- **How to Handle:**
  1. Omit `HEADER_ACTIONS.CREATE` from `module.config.js` and omit `formConfig` on `CrudListPage`.
  2. Pass `detailConfig={...}` so row clicks open `CrudDetailModal`.
  3. Add queue row actions (`approve`, `reverse`, `cancel`) in `use*TableConfig.js` that open `<WorkflowActionModal requiresReason />` and call `crud.refetch()` on success.
  4. In `erpArchitectureGuard.test.js`, register with `{ path: '...', arch: 'B', readOnlyWorkflowQueue: true }`.

### Situation 3: Row Click Should Cross-Navigate to a Filtered Related Module Instead of Quick View
- **Example:** `vendor-management/vendor-types` — clicking a Vendor Type row navigates to `/vendor-management/vendors?company=X&type_code=Y`, while the row action menu's **View** action still opens `CrudDetailModal`.
- **How to Handle:** Pass an explicit `onRowClick={handleRowClick}` prop alongside `isNavigation={false}` and `detailConfig={...}`. `CrudListPage` binds row clicks to your custom handler while still wiring the table's `View` action to `CrudDetailModal`.

### Situation 4: Secondary Domain Modal Alongside Standard Mode A CRUD
- **Example:** `vendor-management/vendor-types` uses Mode A `formConfig` for Vendor Type create/edit, PLUS a dedicated `VendorTypeAttributesModal` triggered by a custom row action ("Manage Attributes").
- **How to Handle:** Keep Create/Edit 100% on `formConfig` (never replace them with `CreateModal`/`EditModal`). Render only the specialized extra modal beside `<CrudListPage />` controlled by `useModal()`.

### Situation 5: Quick-View Modal Needs Action Shortcuts (Edit / Audit History / Custom Button)
- **How to Handle:** `CrudListPage` automatically wires `onEdit` (when `can.update` and `record.can_edit !== false`) and `onHistory` (when `can.auditView`) into `CrudDetailModal`'s footer! If you render `CrudDetailModal` standalone inside an Arch E tab, pass `footerActions={({ record, can, onHide }) => ...}` for custom buttons.

### Situation 6: Compact Master Lives Inside an Arch E Hub Tab
- **Example:** `accounting/accounting-configuration` hosts 8 Arch B steps (Currencies, FX Rates, Fiscal Years, Cost Centers, Tax Codes, etc.) inside `CrudWorkspaceHub`.
- **How to Handle:** Pass `title={false}` to `<CrudListPage title={false} ... />` (or use `CrudTabTable` with `formConfig` + `detailConfig`) so the parent hub owns the `PageTitle` and company selector.

### Situation 7: Form Fields Depend on Other Form Fields or Edit Mode
- **How to Handle:** Inside `form.config.js` (supported natively by `CrudFormModal` + `FormFieldRenderer`):
  - Conditional visibility: `when: (values, { isEdit }) => values.kind === 'BANK'`
  - Edit-only lock: `editDisabled: true` (always use this on `company`, never `hidden: true`!)
  - Cascading clear: `resetFieldsOnChange: ['sub_category']`
  - Payload transformation before POST/PATCH: `transformSubmit: (data, { isEdit }) => ({ ...data })`
  - Separate edit validation: `editSchema: mySchema.partial()`

---

## 6. Real Production Examples in This Codebase

- **Canonical Mode A + Cross-Navigation + Extra Modal:** `src/app/(admin)/vendor-management/vendor-types/`
- **Read-Only Workflow Queue with `WorkflowActionModal`:** `src/app/(admin)/sales-management/write-offs/`
- **Accounting Masters with KPI Strip & Lifecycle Actions:** `src/app/(admin)/accounting/voucher-type-management/`, `cash-management/`, `electronic-banking/`
- **Inventory & Sales Masters:** `src/app/(admin)/inventory-management/batch/`, `serial/`, `adjustment-reason-accounts/`, `sales-management/customer-groups/`, `payment-terms/`
- **HRM Masters:** `src/app/(admin)/payroll/payroll-signatory/`, `payroll-approval/`, `salary/salary-grades/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'B'`):
- **Must use `CrudListPage` + `useCrudList`** — zero hand-rolled `ModuleGuard`, `PageTitle`, `useCompanySolver`, `ModuleActionModals`, `CrudTabTable`, or `useFeaturePermissions(*_CONFIG)`.
- **Must pass declarative `formConfig={...}`** (unless `readOnlyWorkflowQueue: true`, which requires `detailConfig={...}`).
- **Must NOT pass `CreateModal=` or `EditModal=`** on Arch B `page.jsx` — keep standard Arch B forms 100% declarative in `form.config.js`.
- **Must NOT render a duplicate `<CrudDetailModal>`** when `detailConfig` is already passed to `CrudListPage` (it renders `CrudDetailModal` automatically!).
- **Zero raw `<Modal>` or `<Form.Select>`**, zero inline `const actions = useMemo(...)` in `page.jsx`.
