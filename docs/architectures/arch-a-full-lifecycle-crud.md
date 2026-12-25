# Architecture A — Full Lifecycle CRUD

> **Use When:** An entity has its own bookmarkable detail page (`/[id]`, `/[pk]`, `/[code]`), approval or signatory workflow, multi-section metadata, or child collections / tabs.
>
> **Core `@/core` Engines:** `CrudListPage`, `useCrudList`, `CrudDetailsPage`, `useCrudDetails`, `CrudTabTable`, `CrudSubTable`, `CrudTabs`, `CrudFormModal` / `CrudModal`, `WorkflowActionModal`.

---

## 1. When to Choose Architecture A vs Adjacent Architectures

| Compare Against | Choose **Arch A** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch B (Master / Quick View)** | Records need a dedicated `[id]` URL, signatory approvals, audit sections, KPI cards, or child tabs/sub-tables. | Compact lookup/master records can be viewed & edited entirely inside quick modals on the list page (**Arch B**). |
| **Arch D (Multi-Line Document)** | The entity is a lifecycle master or single-header request (e.g., Vendor, Item, Asset, Project, Resignation, Asset Request) — even if it has child tabs. | The record is a transactional commercial/financial document with a dynamic line-items grid (`RHFLineItemsGrid`), live tax/discount or Dr/Cr balance math (`erpMoney`), or GL voucher trace (**Arch D**). |
| **Arch E (Workspace Hub)** | The route lists ONE primary entity type whose rows drill down into `/[id]`. | The top-level route combines multiple peer features/modules under `?tab=` / `?sub_tab=` (**Arch E**). |

---

## 2. Core Building Blocks & Data Flow

```text
LISTING PAGE (page.jsx)                         DETAILS PAGE ([id]/page.jsx)
┌─────────────────────────────────────────┐     ┌─────────────────────────────────────────┐
│ useCrudList(CONFIG, api)                │     │ CrudDetailsPage                         │
│  • URL <-> page/page_size/search/filters│     │  └─ useCrudDetails(config, api, id)     │
│  • Company bootstrap (useListCompany)   │     │      • TanStack Query getById(id)       │
│  • TanStack Query + keepPreviousData    │     │      • 3-Tier Action Resolver:          │
│  • useRecordActions (Delete + History)  │     │        RBAC + api method + record.can_* │
└───────────────────┬─────────────────────┘     └───────────────────┬─────────────────────┘
                    │ crud                                          │
                    ▼                                               ▼
┌─────────────────────────────────────────┐     ┌─────────────────────────────────────────┐
│ CrudListPage                            │     │ DetailsStateGuard                       │
│  ├─ ModuleGuard + PageTitle             │     │  ├─ DetailsHeader (SignatoryCard +      │
│  ├─ CrudFilterPanel (from filterKeys)   │     │  │   WorkflowActionModal + PDF/Export)  │
│  ├─ CrudHeaderActions (Create/Bulk/Exp) │     │  ├─ KpiTile Strip (detail.config.stats) │
│  ├─ statsStrip (optional KpiStrip)      │     │  ├─ DetailsGrid (detail.config.sections)│
│  ├─ SmartTableSection (row click ───────┼────►│  ├─ CrudTabs / CrudTabTable / SubTable  │
│  │   navigates to basePath/[id])        │     │  ├─ CrudFormModal or EditModal          │
│  ├─ CrudFormModal / CreateModal         │     │  └─ ModuleActionModals (Delete/History) │
│  └─ BulkUpload + ModuleActionModals     │     └─────────────────────────────────────────┘
└─────────────────────────────────────────┘
```

### Key `@/core` Exports Used
- **Listing:** `useCrudList`, `CrudListPage`, `make*Column` factories (`makeCodeColumn`, `makeEntityLinkColumn`, `makeStatusColumn`, `makeDateColumn`, `makeCurrencyColumn`, `makeEmployeeColumn`).
- **Details:** `CrudDetailsPage`, `useCrudDetails`, `DetailsHeader`, `DetailsGrid`, `WorkflowActionModal`.
- **Child Collections:** `CrudTabs` (tab navigation), `CrudTabTable` (server-paginated child module with its own CRUD/bulk), `CrudSubTable` (client-sliced or server-paginated nested grid with `${tableKey}_page` URL isolation).
- **Forms:** Mode A `CrudFormModal` (`form.config.js`) or Mode B `CrudModal` (`modals/Create*Modal.jsx`).

---

## 3. Standard Folder Structure

```text
src/app/(admin)/<domain>/<module>/
├── config/
│   ├── module.config.js           # defineModuleConfig(FEATURE_KEYS.X, { ... })
│   ├── detail.config.js           # title, subtitle, status, stats, actions, sections, tabs
│   └── form.config.js             # Zod schema + declarative sections (or schema-only for Mode B)
├── utils/
│   └── <module>Api.js             # createCrudApi(...) using `http` (HRM) or `erpHttp` (ERP)
├── hooks/
│   ├── use<Module>TableConfig.js  # Listing columns & optional extra row actions
│   └── use<Child>TableConfig.js   # (Optional) Sub-table / child tab columns
├── modals/                        # (Optional — Mode B only when custom UX/math is needed)
│   └── <Module>Modal.jsx
├── tabs/                          # (Optional — for multi-tab detail pages)
│   └── <tabKey>/
│       ├── config/
│       │   ├── tab.config.js      # defineTabConfig(...)
│       │   └── table.config.js
│       └── <TabKey>Tab.jsx        # Renders <CrudTabTable />
├── page.jsx                       # ~25–45 lines via useCrudList + CrudListPage
├── [id]/
│   └── page.jsx                   # ~25–60 lines via CrudDetailsPage
└── __tests__/
    └── <module>.test.js           # testModuleConfig + testCrudApi + testZodSchema
```

---

## 4. Canonical Implementation Blueprint

### 4.1 `config/module.config.js`
```javascript
import { defineModuleConfig, FEATURE_KEYS, HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

export const VENDOR_CONFIG = defineModuleConfig(FEATURE_KEYS.VENDORS, {
  modelName: 'Vendor',
  recordLabel: (row) => row?.name || `Vendor #${row?.id}`,
  apiBasePath: '/api/supplier-management/vendors',
  companyParamKey: 'company_id', // 'company_id' (default) | 'company' | 'company_uuid'
  filterKeys: ['erp_vendor_type', 'erp_vendor_origin', 'is_active'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.BULK_UPLOAD, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  search: { param: 'search', placeholder: 'Search by vendor name or code...' },
  emptyText: 'No vendors found.',
  guideId: 'vendors',
});
```

### 4.2 `page.jsx` (Listing)
```jsx
'use client';

import { CrudListPage, useCrudList } from '@/core';
import { VENDOR_CONFIG } from './config/module.config';
import { VENDOR_FORM_CONFIG } from './config/form.config';
import { vendorApi } from './utils/vendorApi';
import { useVendorTableConfig } from './hooks/useVendorTableConfig';

export default function VendorsPage() {
  const crud = useCrudList(VENDOR_CONFIG, vendorApi);
  const { columns } = useVendorTableConfig({ companyId: crud.company });

  return (
    <CrudListPage
      config={VENDOR_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={VENDOR_FORM_CONFIG}
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select a company to load vendors.',
      }}
    />
  );
}
```

### 4.3 `[id]/page.jsx` (Details)
```jsx
'use client';

import { CrudDetailsPage, CrudTabTable } from '@/core';
import { VENDOR_CONFIG } from '../config/module.config';
import { VENDOR_DETAIL_CONFIG } from '../config/detail.config';
import { VENDOR_FORM_CONFIG } from '../config/form.config';
import { vendorApi } from '../utils/vendorApi';

export default function VendorDetailsPage() {
  return (
    <CrudDetailsPage
      config={VENDOR_CONFIG}
      detailConfig={VENDOR_DETAIL_CONFIG}
      api={vendorApi}
      formConfig={VENDOR_FORM_CONFIG}
    />
  );
}
```

---

## 5. Working With Architecture A — Based on Situations

### Situation 1: Non-Standard Primary Key or Route Parameter (`project_code`, `pk`, `[employeeId]`)
- **Problem:** Your entity's route is `/projects/[code]` or `/employees/[employeeId]`, or rows use `project_code` / `pk` instead of `id`.
- **How to Handle:**
  1. Set `rowKey: 'project_code'` and `idParam: 'code'` in `module.config.js`.
  2. `CrudListPage` automatically reads `config.rowKey` for post-create redirect (`router.push(`${basePath}/${newId}`)`) and row navigation.
  3. On `[code]/page.jsx`, pass `recordId={code}` (from `useParams()`) to `<CrudDetailsPage recordId={code} ... />` if the param name differs from `id`.

### Situation 2: Standard Form vs Complex Custom Form (Mode A vs Mode B)
- **Situation A — Standard fields & cascading dropdowns:** Pass `formConfig={MY_FORM_CONFIG}` to both `CrudListPage` and `CrudDetailsPage`. Zero modal JSX files needed.
- **Situation B — Dynamic attributes, multi-step wizard, or cross-field live calculations:** Pass `CreateModal={MyModal}` and `EditModal={MyModal}` built with `<CrudModal />` + `@/core` RHF inputs.
  - **CRITICAL:** Never pass `companyId={crud.company}` via `createModalProps` or `editModalProps`. Use `<RHFCompanyField name="company" editDisabled />` inside the modal so the modal is 100% autonomous.

### Situation 3: Approval & Signatory Workflows (HRM vs ERP)
- **Problem:** Record moves through `DRAFT → SUBMITTED → APPROVED / REJECTED / CANCELLED` with multi-layer signatories.
- **How to Handle:**
  1. Register the feature under `HRM_FEATURES` (routes signatory to `/api/signatory/`) or `ERP_FEATURES` (routes signatory to `/api/system-manager/signatory-layer-approval/`). Never hardcode `isHrm`.
  2. Declare workflow actions in `detail.config.js` (or `config.detailsActions`): `['submit', 'edit', 'cancel', 'reverse', 'delete', 'history']`.
  3. For actions that require a mandatory audit reason or extra inputs (e.g. `cancel`, `reject`, `reverse`), use an action descriptor object with `requiresReason: true` and/or `promptFields: [...]` — `DetailsHeader` automatically opens `WorkflowActionModal`!
  4. Rely on backend flags (`record.can_edit`, `record.can_submit`, `record.can_cancel`) rather than checking status strings manually.

### Situation 4: Adding Child Tables on the `[id]` Details Page
Choose the right child engine based on how the backend serves the child data:
- **Server-paginated child API with its own Create/Edit/Delete/Bulk:** Use **`<CrudTabTable />`** inside `CrudDetailsPage` `children` or `detailConfig.tabs`. Pass `config={defineTabConfig(...)}`, `api={childApi}`, `parentRecord={record}`, `columns`, and `formConfig`. It auto-gates mutations against parent editability (`parentRecord.can_edit`) and namespaces URL params!
- **Embedded array already returned inside `record.items` (or lightweight read/select grid):** Use **`<CrudSubTable tableKey="contacts" data={record.contacts} columns={columns} searchable pagination />`**. Its `tableKey` isolates URL params as `contacts_page`, `contacts_page_size`, `contacts_search` so multiple sub-tables never collide.

### Situation 5: Self-Service ("My") vs Admin ("All") Pairs
- **Example:** `my-asset-requests` + `all-asset-requests`, `my-leave-requests` + `employee-leave-management`.
- **How to Handle:**
  1. Register **two separate `FEATURE_KEYS`** in `featuresRegistry.js` (separate RBAC permissions & URLs).
  2. Share `detail.config.js`, `form.config.js`, and table column builders between them via a sibling folder or shared helper.
  3. On the "My" screen, auto-scope via `useCurrentEmployee()` or the backend's self-service endpoint (`/my-requests/`) and omit employee filter keys.

### Situation 6: List Page Needs KPI Summary Cards or Collapsible Analytics Drawer
- **How to Handle:** Pass `statsStrip` directly to `<CrudListPage />` (never hand-roll cards above `ModuleGuard`):
  - **Always-visible tiles:** `statsStrip={[{ label: 'Active Assets', value: stats.active, icon: '...', variant: 'success' }]}`
  - **Collapsible analytics drawer:** `statsStrip={{ collapsible: true, label: 'Analytics', loading, items: [...] }}`

### Situation 7: Entity Does Not Require a Company Filter (`requireCompany: false`)
- **Example:** Global lookup entities like Industry Types, Company Groups, or global UOMs.
- **How to Handle:** Set `requireCompany: false` in `module.config.js`. `useCrudList` skips company bootstrap and `CrudListPage` automatically enables bulk upload without waiting for `crud.company`.

### Situation 8: Multiple Create Flows from One List Page (e.g., Direct vs From Requisition)
- **How to Handle:** Pass `createOptions` array to `<CrudListPage createOptions={[{ label: 'Create Direct', icon: '...', onClick: ... }, { label: 'From Request', onClick: ... }]} />` to render a split Create dropdown button automatically.

---

## 6. Real Production Examples in This Codebase

- **Clean Mode A Arch A + `CrudTabTable` child section:** `src/app/(admin)/erp-signatory/erp-signatory-engine/page.jsx` & `[id]/page.jsx`
- **Multi-tab Master Entity (5 child `CrudTabTable`s + clone + bulk):** `src/app/(admin)/inventory-management/item/`
- **Custom `rowKey: 'project_code'` + `AnalyticsDrawerStrip` + `quickCreate`:** `src/app/(admin)/project-management/project/`
- **Self-Service + Admin Request Pair:** `src/app/(admin)/asset-management/my-asset-requests/` & `all-asset-requests/`
- **Complex Mode B Modal (dynamic attributes & capabilities):** `src/app/(admin)/vendor-management/vendors/`
- **Planning Standalone Arch A Entities:** `src/app/(admin)/planning-forecasting/calendars/`, `projects/`, `resources/[id]/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'A'`):
- **Must use `CrudListPage` + `useCrudList`** on root `page.jsx` — do NOT hand-roll `ModuleGuard`, `PageTitle`, `useCompanySolver`, `ModuleActionModals`, or `useFeaturePermissions(*_CONFIG)`.
- **Must use `CrudDetailsPage`** on `[id]/page.jsx` — do NOT wrap `BoundEditModal` with a `companyId` prop.
- **Keep row actions in `config.listActions` or `use*TableConfig.js`** — do NOT write inline `const actions = useMemo(...)` inside `page.jsx`.
- **Never hide `company` on edit in `form.config.js`:** Use `editDisabled: true` instead of `hidden: true` so company-dependent dropdowns keep their `companyId` in Edit mode.
- **Never use `<Form.Select>` or raw `<Modal>`** — always use `@/core` RHF inputs and `CrudFormModal` / `CrudModal`.
- **Never pass bare `render: formatDateText`** in table columns (it receives `(val, row)` and treats `row` as a fallback!) — always write `render: (v) => formatDateText(v)` or use `makeDateColumn(...)`.
