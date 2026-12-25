# ERP Menu & Module-Wise Refactoring Playbook

> **PURPOSE:** Hand this playbook (together with [ERP_REFACTORING_MASTER_PLAN.md](./ERP_REFACTORING_MASTER_PLAN.md) and [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md)) to any developer or AI coding agent starting a menu-wise or module-wise ERP refactoring session.
>
> **PREREQUISITE:** Phase 0 (`erpHttp`, `normalizeCompanies`, `normalizePaginatedResponse`, dual-protocol `useDropdownSource` [`'flag'` + per-field `MetadataBuilder` overrides | `'lookup'`], `idParam`/`rowKey`, `ERP_PATH_PREFIXES` fix, ERP `CANONICAL_ACTIONS`, and `testCrudApi` ERP client support) must be merged first.

---

## Table of Contents
1. [60-Second Triage: Identifying Backend Contract & Archetype](#1-60-second-triage-identifying-backend-contract--archetype)
2. [ERP Feature Registration & `module.config.js` Standard](#2-erp-feature-registration--moduleconfigjs-standard)
3. [Standardizing ERP API Clients (`erpHttp` & `createCrudApi`)](#3-standardizing-erp-api-clients-erphttp--createcrudapi)
4. [ERP Utils & Lookups Migration Cookbooks (System A `MetadataBuilder` & System B `/lookups/`)](#4-erp-utils--lookups-migration-cookbooks-system-a-metadatabuilder--system-b-lookups)
5. [Archetype Implementation Blueprints (A through F + Self-Service)](#5-archetype-implementation-blueprints-a-through-f--self-service)
6. [10-Step Menu-Wise Refactoring Session Runbook](#6-10-step-menu-wise-refactoring-session-runbook)
7. [ERP Contract & E2E Testing Templates](#7-erp-contract--e2e-testing-templates)
8. [ERP-Specific Anti-Patterns & Pre-Commit Sign-Off Checklist](#8-erp-specific-anti-patterns--pre-commit-sign-off-checklist)

---

## 1. 60-Second Triage: Identifying Backend Contract & Archetype

> [!CAUTION]
> **NEVER trust the legacy frontend's `useModuleUtils` / positional `getUtils(companyId)` call as proof of the backend contract!**
> On `TCL-NEXORA-ERP-API` (`sifat_erp`), **100% of ERP `/utils/` endpoints** (Inventory, Asset, Procurement, Accounting, Project/BOQ/Budget, Planning & Forecasting, Requisition, ERP Signatory) have **already been migrated to `MetadataBuilder`** (`?static=true` + `?<flag>=true`). Calling those endpoints without flags now returns **`200 {}`**!
> Always cross-check the module's backend contract file listed in [ERP_REFACTORING_MASTER_PLAN.md §7.1](./ERP_REFACTORING_MASTER_PLAN.md#71-authoritative-backend-contract-specs-read-before-refactoring-any-menu) before editing!

### Axis 1: Which Backend Lookup Protocol Does This Module Use?

| Backend Endpoint Pattern (Verified on `sifat_erp`) | Protocol | `module.config.js` Setting | Migration Recipe |
|---|---|---|---|
| **System A (`MetadataBuilder` `/utils/`):** `?static=true` + `?<key>=true&company_id=X` (`<key>_page`, `<key>_search`) — *legacy frontend currently uses positional `useModuleUtils` (`MB*`)* | **`'flag'`** *(default)* | *(omit — `'flag'` is default!)* | [Recipe 4.1 (Stale Legacy → `MetadataBuilder`)](#41-recipe-1-migrating-stale-legacy-usemoduleutils--metadatabuilder) |
| **System A (`MetadataBuilder` `/utils/`):** *legacy frontend already uses `useDependencyDropdowns` + `useCompanyFilter` (`MB`)* | **`'flag'`** *(default)* | *(omit — `'flag'` is default!)* | [Recipe 4.2 (`useDependencyDropdowns` → `@/core`)](#42-recipe-2-migrating-usedependencydropdowns--core-metadatabuilder) |
| **System B (Dedicated `/lookups/` or `/dropdown/`):** Sales, Production, Customers, Vendors, Suppliers, Payment Mgmt, Vendor Bill/Adj, Intercompany, GRN/Material Issue/Construction pickers | **`'lookup'`** | `utilsMode: 'lookup'` *(or `protocol="lookup"` on specific dropdowns)* | [Recipe 4.3 (System B `/lookups/` & `/dropdown/`)](#43-recipe-3-system-b-dedicated-lookups--dropdown-endpoints) |
| **Report Hub (`RH`):** `createReportApi(...)` calling `/catalogue/list/` and `/catalogue/utils/` | **Report Hub** | `defineReportConfig(...)` | [Blueprint 5.3](#53-archetype-c-erp-report-hubs) |

### Axis 2: Which Structural Archetype Fits This Module?

| Module Characteristics | Archetype | Primary `@/core` Containers |
|---|---|---|
| Standard entity with `[id]` (or `[pk]`/`[projectId]`) detail view, workflow/signatory, or child tabs | **A — Lifecycle CRUD** | `CrudListPage` + `CrudDetailsPage` + `CrudTabTable` |
| Compact master data / settings with modal quick-view only (no `[id]` route) | **B — Master / Config** | `CrudListPage (isNavigation={false})` + `CrudFormModal` |
| Backend `report_engine` catalogue + filter preview + PDF/Excel (+ optional interactive explorers) | **C — Report Hub** | `ReportHubPage` + `defineReportConfig` + `createReportApi` |
| Header + dynamic line-items grid with live totals/taxes/discounts, signatory, PDF preview (PO, Voucher, GRN, SO, Invoice, BOQ, Budget, Bill, Payment) | **D — Multi-Line Document** | `CrudListPage` + `CrudDetailsPage` + Mode B RHF `useFieldArray` modal/editor + `CrudSubTable`/`CrudTabTable` |
| Multi-tab workspace or multi-step wizard with per-tab RBAC keys (Accounting Config, Cheque Mgmt, Bank Recon, Stock Mgmt, Planning Structure/Resources/Construction) | **E — Multi-Tab / Wizard Hub** | `ModuleGuard` + `useCompanySolver` + `CrudTabs` + embedded `CrudListPage`/`CrudTabTable` |
| Interactive visual canvas (COA Lazy Tree, Gantt, Kanban, Portfolio Cockpit, Requisition Summarizer, Collections Allocator, MRP, GL Recon) | **F — Specialized Workbench** | Standardize **perimeter** (`ModuleGuard`, `PageTitle`, `erpHttp`, `useCompanySolver`, RHF modals, tests); **preserve domain canvas** |

---

## 2. ERP Feature Registration & `module.config.js` Standard

### Step 2.1: Register Keys in `src/config/featuresRegistry.js`
Always match the **exact `key`** from `src/assets/data/menu-items.js` — including hidden permission keys (e.g., `erp-signatory-layers`, `cheque-book`, `pdc-register`, `bank-accounts`, `payroll-accounting`, `warehouse-stock-balance`)!

```javascript
// src/config/featuresRegistry.js
export const FEATURE_KEYS = {
  // ... existing HRM keys ...

  // ─── ERP Signatory Group (ERP) ──────────────────────────────────────────────
  ERP_SIGNATORY_ENGINE: 'erp-signatory-engine',
  ERP_SIGNATORY_LAYERS: 'erp-signatory-layers',

  // ─── Inventory Management Group (ERP) ───────────────────────────────────────
  ITEM: 'item',
};

// Every entry inside ERP_FEATURES automatically inherits `isHrm: false`!
export const ERP_FEATURES = defineFeatureGroup(false, {
  [FEATURE_KEYS.ERP_SIGNATORY_ENGINE]: {
    key: FEATURE_KEYS.ERP_SIGNATORY_ENGINE,
    label: 'Signatory Engine',
    url: '/erp-signatory/erp-signatory-engine',
    category: 'ERP Signatory',
    parentKey: 'erp-signatory',
    icon: 'solar:pen-new-square-broken',
    keywords: ['signatory', 'approval', 'engine', 'workflow'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ERP_SIGNATORY_LAYERS]: {
    key: FEATURE_KEYS.ERP_SIGNATORY_LAYERS,
    label: 'Signatory Layers',
    url: '/erp-signatory/erp-signatory-layers',
    category: 'ERP Signatory',
    parentKey: 'erp-signatory',
    icon: 'solar:layers-minimalistic-broken',
    keywords: ['signatory', 'layers', 'approvers'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
});
```

> [!IMPORTANT]
> **Never hardcode `isHrm: false` inside individual `module.config.js` files!** Placing the feature in `ERP_FEATURES = defineFeatureGroup(false, { ... })` automatically propagates `isHrm: false` to:
> * `CrudListPage` & `CrudTabTable` (routes bulk upload to `ERP_BASE_URL` port 4000)
> * `DetailsHeader` / `SignatoryCard` (routes approvals to `/api/system-manager/signatory-layer-approval/...`)
> * `ReportHubPage` (sets `companyNameKey: 'company_name'` and `baseUrl: ERP_BASE_URL`)

### Step 2.2: ERP `config/module.config.js` Descriptor
ERP module configs follow the exact 3-Config Standard from HRM, plus optional ERP contract metadata (`utilsMode`, `companyParamKey`, `idParam`, `rowKey`):

```javascript
// src/app/(admin)/<menu>/<module>/config/module.config.js
import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY, EXPORT } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, SUBMIT, CANCEL, REVERSE, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

export const PURCHASE_ORDER_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PURCHASE_ORDER,
  {
    modelName: 'Purchase Order',
    recordLabel: (row) => row?.po_no || `PO #${row?.id}`,
    apiBasePath: '/api/procurement/purchase-order/purchase-orders',

    // ─── ERP Protocol Metadata (only specify when non-default) ──────────────
    // utilsMode defaults to 'flag' (MetadataBuilder); set 'lookup' ONLY for System B modules
    companyParamKey: 'company_id', // 'company_id' (default) | 'company' | 'company_uuid'
    idParam: 'id',                 // Override for [paymentId], [billId], [entryId], [pk], [code]
    rowKey: 'id',                  // Override when PK is 'project_code' or 'pk'

    filterKeys: ['purchase_order_status', 'erp_supplier', 'date_from', 'date_to'],
    headerActions: [CREATE, EXPORT, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [SUBMIT, DETAIL_EDIT, CANCEL, REVERSE, DETAIL_DELETE, DETAIL_HISTORY],

    search: {
      param: 'search',
      placeholder: 'Search by PO number, supplier...',
    },
    emptyText: 'No purchase orders found.',
    guideId: 'purchase-order',
  }
);

export default PURCHASE_ORDER_CONFIG;
```

---

## 3. Standardizing ERP API Clients (`erpHttp` & `createCrudApi`)

### Golden Rules for ERP API Files (`utils/<name>Api.js`)
1. **ZERO local `getHeaders()`, `handleApiError()`, or raw `fetch()` boilerplate.** Always import `erpHttp` and `createCrudApi` from `@/core` (backed by `ERP_BASE_URL` + `authenticatedFetch` silent JWT refresh).
2. **Preserve exact backend URL paths & intentional backend spellings!** ERP Django viewsets have non-uniform action names (`/fetch-items/`, `/fetch/`, `/list/`, `/detail/`, `/get/`, `/update-item/`, `/delete-item/`) and a few live typos (`asset-maintainance-plan`, `comparision-cs`, `manage-meterials-received`). Pass these verbatim into `createCrudApi`.
3. **Pass `params` object directly in `getUtils(params = {})`** so `useDropdownSource` can send `?static=true` or `?<flag>=true&company_id=X&<flag>_page=N&<flag>_search=Q`!
4. **Always expose `basePath` and (when applicable) `bulk` + `pdfPreviewSource`** so `CrudListPage` and `DetailsActionsRenderer` auto-wire bulk upload and PDF previews.

### Canonical ERP API Client Example

```javascript
// src/app/(admin)/inventory-management/item/utils/itemApi.js
import { createCrudApi, createBulkApi, erpHttp } from '@/core';
import { ITEM_CONFIG } from '../config/module.config';

const BASE = ITEM_CONFIG.apiBasePath; // '/api/inventory-management/item'

export const itemBulkApi = createBulkApi(`${BASE}/bulk`, { isHrm: false });

export const itemApi = createCrudApi(BASE, {
  client: erpHttp,
  listPath: '/fetch-items/',
  detailPath: '/fetch-item-detail/',
  utilsPath: '/utils/', // MetadataBuilder: ?static=true | ?categories=true | ?sub_categories=true | ?uom=true | ?tax_codes=true | ?warehouse=true | ?supplier=true
  createPath: '/create-item/',
  updatePath: '/update-item/',
  deletePath: '/delete-item/',
  historyPath: '/get-item-history/',
  modelHistoryPath: '/get-item-model-history/',
  updateMethod: 'patch',
  custom: ({ base, http, normalizeParams }) => ({
    bulk: itemBulkApi,
    clone: (id, payload) => http.post(`${base}/${id}/clone-item/`, payload),
    bulkActivate: (itemIds) => http.post(`${base}/bulk-activate/`, { item_ids: itemIds }),
    bulkDeactivate: (itemIds) => http.post(`${base}/bulk-deactivate/`, { item_ids: itemIds }),
    listSuppliers: (itemId, params = {}) =>
      http.get(`${base}/${itemId}/suppliers/`, { params: normalizeParams(params) }),
  }),
});

export default itemApi;
```

### Handling Special ERP Endpoint Quirks Cleanly

| Backend Quirk | Example Module | Clean Pattern Inside `<name>Api.js` |
|---|---|---|
| **Company in URL path** | `asset-management/asset` (`/asset/${companyId}/list/`) | Override `get` in `custom`: `get: ({ company_id, companyId, ...rest }) => http.get(\`${base}/${company_id \|\| companyId}/list/\`, { params: normalizeParams(rest) })` |
| **`company_uuid` param** | `accounting/chart-of-accounts` | Pass `paramKeyMap: { companyId: 'company_uuid', company_id: 'company_uuid', company: 'company_uuid' }` to `createCrudApi` |
| **`company` param (not `company_id`)** | `sales-management/*`, `production-management/*`, `customers` | Pass `paramKeyMap: { companyId: 'company', company_id: 'company' }` to `createCrudApi` |
| **Separate utility viewset prefix** | `asset-management/*` (`/api/asset-management/utils/<slug>/utils/`), `procurement/utils/po/utils/`, `accounting/accounting-utils/journal-entries/utils/`, `project-management/project-management-utils/<slug>/utils/`, `requisition-management/requisition-management-utils/informations/utils/` | Override `getUtils` in `custom`: `getUtils: (params = {}) => http.get('/api/procurement/utils/po/utils/', { params: normalizeParams(params) })` |
| **Nested `pagination` envelope** | `requisition-management/*`, `sales-management/*`, `production-management/*`, `bulk-operations` | Handled automatically by Phase 0's `normalizePaginatedResponse` in `useCrudList` & `useCrudTab`! |
| **Multipart file upload** | `sales-management/deliveries` (POD), `voucher-management` attachments | Pass `FormData` directly to `erpHttp.post(url, formData)` — `httpClient` omits `Content-Type` so browser sets boundary. |
| **PDF Preview Proxy** | `purchase-order`, `manage-meterials-received`, `voucher-management` | Keep `pdfPreviewSource: 'purchase-order'` on the exported API object so `DetailsActionsRenderer` / `openPdfPreview` opens named PDFs in new tabs. |

---

## 4. ERP Utils & Lookups Migration Cookbooks (System A `MetadataBuilder` & System B `/lookups/`)

### 4.1 Recipe 1: Migrating Stale Legacy `useModuleUtils` → `MetadataBuilder`

**Where used:** Inventory (21 endpoints), Asset (13), Procurement core (9), Accounting core & Banking/Cheque/Cash/EFT/Payroll (19), Requisition (4), BOQ/Budgeting (3), and Planning sub-modules (`MB*`).

#### Before (Legacy — BROKEN against `sifat_erp`! Calls `/utils/` with 0 flags → gets `200 {}`!)
```jsx
// ❌ Legacy item/page.jsx + CreateItemModal.jsx
const { initLoading, companies = [], categories = [], uoms = [], item_types = [] } = useModuleUtils(
  itemApi.getUtils, // called getUtils() then getUtils(company) — NO ?static=true, NO ?categories=true!
  {
    companies: [],
    categories: { default: [], deps: [company] },
    uoms: { default: [], deps: [company] },
    item_types: { default: [], deps: [company] },
  },
  { companyId: company, setCompanyId: setCompany }
);
```

#### After (Modern `@/core` — 100% Aligned with `MetadataBuilder`, Server-Searched & Paginated!)
1. **Verify exact flags in the backend contract test** (`tests/inventory_management_test/test_utils_metadata.py`):
   - `item/utils/?static=true` → `{ companies, item_type, ... }`
   - `item/utils/?categories=true&company_id=X&categories_page=1&categories_search=Q` → `{ categories: { count, next, results } }`
   - `item/utils/?sub_categories=true&company_id=X&category_id=Y&sub_categories_page=1&sub_categories_search=Q` → `{ sub_categories: { count, next, results } }`
   - `item/utils/?uom=true&company_id=X` → `{ uom: { count, next, results } }`
2. **Register reusable ERP keys in `src/core/config/dropdownRegistry.js`** (or pass per-field overrides on `<RHFDropdown />` when a single endpoint uses a bespoke key):
   ```javascript
   // src/core/config/dropdownRegistry.js
   erp_item_category: {
     apiKey: 'categories',          // Exact MetadataBuilder flag (?categories=true)
     responseKey: 'categories',     // Exact response block (res.categories.results)
     queryParamKey: 'category_id',  // Filter URL query param
     searchParam: 'categories_search',
     pageParam: 'categories_page',
     requiresCompany: true,
     valueKey: 'id',
     labelKey: (c) => c?.code ? `${c.name} (${c.code})` : c?.name || '',
     label: 'Category',
     placeholder: 'Select Category...',
     filterPlaceholder: 'All Categories',
   },
   erp_item_sub_category: {
     apiKey: 'sub_categories',
     responseKey: 'sub_categories',
     queryParamKey: 'sub_category_id',
     searchParam: 'sub_categories_search',
     pageParam: 'sub_categories_page',
     requiresCompany: true,
     optionalDependencies: { categoryId: 'category_id' },
     valueKey: 'id',
     labelKey: 'name',
     label: 'Sub-Category',
     placeholder: 'Select Sub-Category...',
     filterPlaceholder: 'All Sub-Categories',
   },
   erp_uom: {
     apiKey: 'uom',
     responseKey: 'uom',
     queryParamKey: 'uom_id',
     searchParam: 'uom_search',
     pageParam: 'uom_page',
     requiresCompany: true,
     valueKey: 'id',
     labelKey: (u) => u?.symbol ? `${u.name} (${u.symbol})` : u?.name || '',
     label: 'Unit of Measure',
     placeholder: 'Select UoM...',
   },
   ```
3. **Wire forms using `<RHFCompanyField />` + `<RHFDropdown />`** (and per-field overrides when an endpoint uses an alternate key like `asset_categories` or `pk`):
   ```jsx
   <RHFCompanyField
     name="company"
     utilsApi={itemApi.getUtils} // Automatically calls ?static=true and displays company_name!
     resetFieldsOnChange={['category', 'sub_category', 'base_uom']}
     required
   />
   <RHFDropdown
     name="category"
     type="erp_item_category"
     utilsApi={itemApi.getUtils}
     companyId={watchedCompany}
     resetFieldsOnChange={['sub_category']}
     required
   />
   <RHFDropdown
     name="sub_category"
     type="erp_item_sub_category"
     utilsApi={itemApi.getUtils}
     companyId={watchedCompany}
     dependencies={{ categoryId: watchedCategory }} // Sends &category_id=<watchedCategory>
   />

   {/* Example of per-field override (Asset Sub-Category Approval Level returns `pk`, not `id`!) */}
   <RHFDropdown
     name="category"
     type="erp_asset_category"
     apiKey="categories"
     responseKey="categories"
     searchParam="categories_search"
     pageParam="categories_page"
     valueKey="pk"
     utilsApi={approvalLevelApi.getUtils}
     companyId={watchedCompany}
     required
   />
   ```

#### Sub-Recipe 4.1b: `MetadataBuilder` Non-Paginated `add_value` Flags
A few `MetadataBuilder` flags return whole objects or plain arrays (NOT `{ count, next, results }`):
- `accounting-configuration/utils/?statistics=true&company_id=X` → `{ statistics: { currency_count, ... } }` *(returns 403 for unauthorized company)*
- `account/utils/?accouting_configuration_info=true&company_id=X` → `{ accouting_configuration_info: { coa_type, ... } }`
- `journal-entries/utils/?accounting_condigurations=true&company_id=X` → `{ accounting_condigurations: { coa_type, ... } }`
- `receiving/grn/utils/?po_lines=true&company_id=X&po_id=Y` → `{ po_lines: [...], po_header: { ... } }`
- `po/utils/?requisition_lines=true&company_id=X&po_creation_type=from_requisition&requisition_pk=Y` → `{ requisition_lines: [...] }`
- `boq-header-lineitem/utils/?work_breakdown_hierarchy=true&...` → nested hierarchy

**Clean Pattern:** Fetch these with a dedicated `useQuery` keyed on the parent IDs (never force a whole config object or PO line table into `useDropdownSource`):
```javascript
const { data: poLinesData, isLoading: linesLoading } = useQuery({
  queryKey: ['grn-po-lines', watchedCompany, watchedPoId],
  queryFn: () => grnApi.getUtils({ po_lines: 'true', company_id: watchedCompany, po_id: watchedPoId }),
  enabled: Boolean(watchedCompany && watchedPoId),
});
// poLinesData?.po_lines (plain array) and poLinesData?.po_header (object)
```

#### Sub-Recipe 4.1c: Project-Scoped `MetadataBuilder` Endpoints (Planning & Requisition)
- **Planning & Forecasting** (`planning/schedules/utils/`, `budget-planning/*/utils/`, `risk/*/utils/`, `stakeholders/*/utils/`, `quality/*/utils/`): pass `companyParamKey="project"` (or `extraParams={{ project: projectCode }}`) so `require_project_company()` resolves the company from `?project=<code>` (or pass `company_id` when outside a project workspace).
- **Requisition & BOQ** (`informations/utils/?cost_center=true&project_code=X`, `summary-lines/informations/utils/?requisitions=true&project_code=X`): pass `dependencies={{ project_code: watchedProjectCode }}` — remember `useDropdownSource` MUST stay disabled until `watchedProjectCode` is selected, because missing `project_code` returns HTTP `400`!

#### Sub-Recipe 4.1d: Handling `CompanyAccountingConfig` Placeholder Sentinel (`id: "-1"`)
In `procurement-accounting-config/utils/?accounts=true` and `payroll-accounting-config/utils/?accounts=true`, if the company has no `CompanyAccountingConfig` yet, the backend returns a 1-row paginated placeholder `[{ id: "-1", ... }]`. Always check `const isUnconfigured = options.length === 1 && String(options[0].value) === '-1'` to display a helpful warning banner linking to `/accounting/accounting-configuration` instead of letting the user submit `"-1"`!

---

### 4.2 Recipe 2: Migrating `useDependencyDropdowns` → `@/core` `MetadataBuilder`

**Where used:** Project Management core (`project`, `project-types`, `work-type`, `work-breakdown`, `project-works`, `project-signatory`), ERP Signatory (`erp-signatory-engine`, `erp-signatory-layers`), and Planning Construction/WIP (`MB`).

#### Before (Legacy — `useCompanyFilter` + `useDependencyDropdowns` + custom `*Filters.jsx`)
```jsx
// ❌ Legacy project/page.jsx (~300 lines)
const { companies, companyId, handleCompanyChange } = useCompanyFilter(
  () => projectApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
);
const { fields, activeFilters, ... } = useDependencyDropdowns(projectApi.getUtils, dropdownFields);
const { dataList, pagination } = useFetchList(projectApi.get, { ... });
```

#### After (Modern `@/core` — Near 1:1 Drop-In!)
Delete `*Filters.jsx`, declare `filterKeys` in `config/module.config.js`, and assemble `page.jsx` in ~20 lines:
```jsx
// src/app/(admin)/project-management/project/page.jsx
'use client';

import { useCrudList, CrudListPage } from '@/core';
import { PROJECT_CONFIG } from './config/module.config';
import { projectApi } from './utils/projectApi';
import { useProjectTableConfig } from './hooks/useProjectTableConfig';
import CreateProjectModal from './modals/CreateProjectModal';
import EditProjectModal from './modals/EditProjectModal';

export default function ProjectListPage() {
  const crud = useCrudList(PROJECT_CONFIG, projectApi);
  const { columns } = useProjectTableConfig({ basePath: PROJECT_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateProjectModal}
      EditModal={EditProjectModal}
    />
  );
}
```

---

### 4.3 Recipe 3: System B — Dedicated `/lookups/` & `/dropdown/` Endpoints

**Where used:**
- **B1 — Bundled `GET .../<resource>/lookups/?company=<uuid>` (`{ data: {...} }`):** Sales Management (all 9 viewsets), Production Management (all 5 viewsets), Customer Management (`customers/lookups/`), Accounting Intercompany (`intercompany/lookups/?seller=X&buyer=Y`).
- **B2 — Per-entity `GET .../<module>/lookups/<entity>/?company_id=<uuid>&search=Q` (`{ results: [...] }`):** Payment Management (`/payment/lookups/*`), Vendor Bill (`/vendor-bill/lookups/*`), Vendor Adjustment (`/vendor-adjustment/lookups/*`), GRN & Material Issue pickers, Construction Contract lookups.
- **B3 — Master `/dropdown/` routes:** Suppliers (`suppliers/dropdown/`), Vendor Types (`vendor-types/dropdown/`), Vendors (`vendors/dropdown/`, `items-dropdown/`, `categories-dropdown/`), Customer Groups (`customer-groups/dropdown/`), Payment Terms (`payment-terms/dropdown/`).

#### Clean Pattern for B2 / B3 (Per-Entity Searchable Lookups — e.g. `payment-management`, `vendor-bill`, `vendors`)
```javascript
// utils/paymentApi.js
export const paymentApi = createCrudApi('/api/accounting/payment', {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/get/',
  createPath: '/create/',
  updatePath: '/update/',
  updateMethod: 'post', // preserve backend POST on /update/!
  custom: ({ base, http, normalizeParams }) => ({
    // Company bridge for useCrudList + RHFCompanyField
    getUtils: async () => {
      const res = await http.get(`${base}/lookups/companies/`);
      return { companies: res?.results || [] };
    },
    lookups: {
      suppliers: (params) => http.get(`${base}/lookups/suppliers/`, { params: normalizeParams(params) }),
      bankAccounts: (params) => http.get(`${base}/lookups/bank-accounts/`, { params: normalizeParams(params) }),
      accounts: (params) => http.get(`${base}/lookups/accounts/`, { params: normalizeParams(params) }),
    },
  }),
});
```
```jsx
<RHFDropdown
  name="supplier"
  type="erp_supplier"
  protocol="lookup"
  lookupFn={paymentApi.lookups.suppliers}
  companyId={watchedCompany}
  required
/>
```

#### Clean Pattern for B1 (Bundled `lookups/?company=<uuid>` — Sales & Production)
1. Replace `erpGet`/`erpPage` (`src/utils/erpHttp.js`) with `createCrudApi(..., { client: erpHttp, paramKeyMap: { companyId: 'company', company_id: 'company' } })`.
2. Expose `getUtils` (for company bootstrap via shared companies endpoint) AND `getLookups: (companyId) => erpHttp.get(\`${base}/lookups/\`, { params: { company: companyId } }).then((r) => r?.data ?? r)`.
3. Inside Sales/Production modals or filters, fetch the company-scoped bundle once via `useQuery({ queryKey: ['sales-lookups', base, companyId], queryFn: () => api.getLookups(companyId), enabled: Boolean(companyId), staleTime: 60_000 })` and feed options directly into `@/core` `<RHFDropdown options={...} />` / `CrudFilterPanel`!
4. Retire `<SalesDocumentList />` and `useServerList` in favor of `<CrudListPage />` + `useCrudList`.

---

## 5. Archetype Implementation Blueprints (A through F + Self-Service)

### 5.1 Archetype A: ERP Full Lifecycle CRUD (with ERP Signatory & Custom Route Params)
Follow `MODULE_REFACTORING_GUIDE.md` Section 2 (Archetype A) with three ERP specifics:
1. If the route folder is `[paymentId]`, `[billId]`, `[entryId]`, `[projectId]`, `[boqHeaderId]`, `[budgetHeaderId]`, `[code]`, or `[pk]`, declare **`idParam`** in `config/module.config.js` (preserve existing URL routes so bookmarks/cross-links never break!).
2. `CrudDetailsPage` automatically passes `isHrm={config.isHrm}` (`false` for all `ERP_FEATURES`) to `DetailsHeader` → `SignatoryCard`, routing approvals to `ERP_BASE_URL` via `signatoryApprovalApi`.
3. If the details page contains a child CRUD table with its own feature permission (e.g., `erp-signatory-layers` inside `erp-signatory-engine/[id]`, or `bin-locations` inside `warehouse-management/[id]`), mount `<CrudTabTable />` backed by `defineTabConfig(FEATURE_KEYS.CHILD_KEY, { parentKey: 'engine' })`.

### 5.2 Archetype B: ERP Master Data / Config (Modal-Only)
Identical to HRM Archetype B (`isNavigation={false}`, Mode A `form.config.js` via `CrudFormModal` — **zero custom modal JSX files** unless dynamic math/cascading layout demands Mode B `<CrudModal />`).

For **single-record-per-company configuration screens** (`sales-configuration`, `production-configuration`, `payroll-accounting-config`, `procurement-accounting-config`):
* Follow HRM's `attendance-settings` & `payroll-settings` pattern: `ModuleGuard` + `PageTitle` + `useCompanySolver` + `CrudFormCard` (RHF + Zod) + `useQuery`/`useMutation` against `erpHttp`, with graceful 404 empty-state initialization (and `id: "-1"` sentinel check where applicable).

### 5.3 Archetype C: ERP Report Hubs (Ultra-Lean 3-File Standard)
All **8 ERP Report Hubs** migrate to the exact HRM Archetype C pattern — **including those with interactive explorers** (`accounting-reports` and `inventory-reports`):

```javascript
// config/module.config.js
import { defineReportConfig, FEATURE_KEYS } from '@/core';

export const INVENTORY_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.INVENTORY_REPORTS, {
  apiBasePath: '/api/inventory-management/reports',
  guideId: 'inventory-reports',
  catalogueBlurb: 'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook.',
});
// Automatically inherits: isHrm: false, companyNameKey: 'company_name', actions: ['view', 'export']!
```

```jsx
// page.jsx (replaces 262-line legacy inventory-reports/page.jsx!)
'use client';

import { ReportHubPage } from '@/core';
import { INVENTORY_REPORTS_CONFIG } from './config/module.config';
import { inventoryReportApi } from './utils/inventoryReportApi';
import StockLedgerReport from './components/StockLedgerReport';
import ValuationReport from './components/ValuationReport';
import GLReconciliationReport from './components/GLReconciliationReport';

const INTERACTIVE_GROUP = {
  key: 'interactive',
  label: 'Interactive Explorers',
  description: 'Drill-down views for investigating a balance or a movement line by line.',
  icon: 'solar:magnifer-broken',
  reports: [
    { slug: 'explorer-ledger', title: 'Stock Ledger Explorer', icon: 'solar:clipboard-list-broken', interactive: StockLedgerReport },
    { slug: 'explorer-valuation', title: 'Valuation Explorer', icon: 'solar:chart-square-broken', interactive: ValuationReport },
    { slug: 'explorer-gl-recon', title: 'GL Reconciliation Explorer', icon: 'solar:wallet-money-broken', interactive: GLReconciliationReport },
  ],
};

export default function InventoryReportsPage() {
  return (
    <ReportHubPage
      config={INVENTORY_REPORTS_CONFIG}
      reportApi={inventoryReportApi}
      interactiveGroup={INTERACTIVE_GROUP}
    />
  );
}
```

### 5.4 Archetype D: Multi-Line Commercial & Financial Documents
Used for Voucher, Payment, Receipt, BOQ, Budget, Requisition, RFQ, Quotation, CS, PO, Vendor Bill, SO, Delivery, Sales Invoice, Return, Credit/Debit Note, GRN, QC, Material Issue, Opening Stock, Stock Adjustment, Stock Transfer, BOM, Production Order.

**Standard Decomposition Pattern:**
1. **Listing Page (`page.jsx`):** Standard 20-line `<CrudListPage />` (with `CreateModal` in Mode B).
2. **Validation Schema (`config/form.config.js` — Lean Mode B):**
   * Header fields + `lines: z.array(lineSchema).min(1, 'At least one line item is required.')` + `.superRefine(...)` for domain invariants (e.g., voucher double-entry `Math.abs(totalDebit - totalCredit) < 0.01`, or PO qty > 0).
   * Keep pure financial calculation helpers in `utils/<name>Calculations.js` and unit-test them directly in `__tests__/`.
3. **Create / Edit Modal or Line Editor (`modals/Create<Doc>Modal.jsx` + `components/<Doc>LinesEditor.jsx`):**
   * Built strictly on `<CrudModal form={form} ...>` + `useFieldArray({ control: form.control, name: 'lines' })` + `@/core` RHF inputs (`RHFCompanyField`, `RHFDropdown`, `RHFNumberInput`, `RHFCurrencyInput`, `RHFDatePicker`).
   * **Zero manual `useState` arrays for lines, zero manual `useMutation`, zero `crud.company` injection!**
4. **Details Page (`[id]/page.jsx`):**
   * `<CrudDetailsPage config={...} detailConfig={...} api={...}>` with KPI `stats` strip, `sections` for header metadata, `tabs` for Line Items (`CrudTabTable` / `CrudSubTable`), Accounting/Voucher Trace (`VoucherLink`), Fulfillment Trace, Attachments, Status History, ERP Signatory (`isHrm: false`), and PDF Preview Proxy!

### 5.5 Archetype E: Multi-Tab & Wizard Operational Hubs
Used for `accounting-configuration` (5-step wizard), `bank-management`, `bank-reconciliation`, `cheque-management`, `stock-management`, `receivables`, `revenue`, `planning-forecasting/{structure,resources,construction,projects/[code]}`.

```text
src/app/(admin)/accounting/cheque-management/
├── config/
│   └── module.config.js            # Parent hub feature + tab registry
├── tabs/
│   ├── cheque-book/                # feature: FEATURE_KEYS.CHEQUE_BOOK
│   │   ├── config/{module.config.js, form.config.js}
│   │   ├── hooks/useChequeBookTableConfig.js
│   │   └── ChequeBookTab.jsx       # Renders <CrudListPage title={false} viewportLocked={false} />
│   ├── pdc-register/               # feature: FEATURE_KEYS.PDC_REGISTER
│   ├── deposit-slip/               # feature: FEATURE_KEYS.DEPOSIT_SLIP
│   └── print-templates/            # feature: FEATURE_KEYS.PRINT_TEMPLATES
├── utils/chequeApi.js
├── page.jsx                        # ~30 lines: ModuleGuard + PageTitle + CrudTabs
└── __tests__/chequeManagement.test.js
```
* Every tab declares its own **`feature: FEATURE_KEYS.XYZ`** matching the hidden menu keys in `src/assets/data/menu-items.js`.
* `CrudTabs` enforces non-destructive URL sync (`?tab=pdc-register&sub_tab=...`) and auto-redirects to the first permitted tab.
* Embedded listings pass `title={false}` and `viewportLocked={false}` to `<CrudListPage />`.

### 5.6 Archetype F: Specialized Visual & Analytical Workbenches
Used for `chart-of-accounts` (lazy tree), `requisition-summarizer`, `collections` (AR allocator), `mrp`, `production-costing`, `gl-reconciliation`, `planning-forecasting/{cockpit,calendars,analytics}`, and Gantt/Kanban/DependencyNetwork canvases.

* **DO Refactor to `@/core`:** Register in `ERP_FEATURES`, create `config/module.config.js`, migrate HTTP calls to `erpHttp` + TanStack Query, wrap in `<ModuleGuard />` + `PageTitle`, use `useCompanySolver` for company bootstrap, convert modals to `<CrudModal />` + Zod, add Vitest tests & guidance.
* **DO NOT Force-Fit Into `CrudListPage`:** Keep specialized visualization canvases (`ChartOfAccountsTree`, `GanttChart`, `KanbanBoard`, `DependencyNetwork`, `CollectionsAllocator`, `RequisitionSummarizerGrid`) intact inside `components/`.

### 5.7 ERP Self-Service Portals (`my-asset-requests`, `my-asset-return-requests`)
* Resolve employee identity & company context via **`useCurrentEmployee()`**.
* Set `requireCompany: false` in `config/module.config.js` if the backend scopes requests to the authenticated employee automatically, and pass `requiresCompany={false}` on self-service `<RHFDropdown />` fields when needed.

---

## 6. 10-Step Menu-Wise Refactoring Session Runbook

Execute **one ERP menu (or one Planning & Forecasting sub-hub) per branch / PR** using this exact 10-step sequence:

1. **Audit Both Frontend AND Backend Contract:**
   * Check the menu in [ERP_REFACTORING_MASTER_PLAN.md §6](./ERP_REFACTORING_MASTER_PLAN.md#6-complete-menu-by-menu--module-by-module-master-inventory).
   * Read the corresponding backend `test_utils_metadata.py` (or `lookup_views.py` / `views.py`) in `TCL-NEXORA-ERP-API` to confirm **exact** flag names, search/page params, parent params, row keys (`id` vs `pk` vs `project_code`), `add_value` flags, and any intentional backend typos!
   * Verify every visible AND hidden `key` in `src/assets/data/menu-items.js` for this menu.
2. **Register Features:**
   * Add all visible and hidden menu keys to `FEATURE_KEYS` and `ERP_FEATURES = defineFeatureGroup(false, { ... })` in `src/config/featuresRegistry.js`.
3. **Register Reusable ERP Dropdowns:**
   * Add shared ERP lookup keys (`erp_warehouse`, `erp_supplier`, `erp_customer`, `erp_item`, `erp_account`, `erp_project`, `erp_asset_category`, `erp_uom`, etc.) to `src/core/config/dropdownRegistry.js`; use per-field overrides for one-off endpoint key differences.
4. **Standardize API Clients (`utils/<name>Api.js`):**
   * Migrate onto `erpHttp` + `createCrudApi` (+ `createBulkApi(..., { isHrm: false })` or `createReportApi`). Remove all duplicated `getHeaders`/`handleApiError` blocks. Ensure `getUtils(params = {})` passes query params cleanly to `MetadataBuilder`.
5. **Create the 3 Configs (`config/`):**
   * `config/module.config.js` (with `utilsMode` if `'lookup'`, `companyParamKey`, `idParam`, `rowKey`, `filterKeys`, `headerActions`, `listActions`, `detailsActions`, `guideId`).
   * `config/detail.config.js` (referencing `<MODULE>_CONFIG.detailsActions`, `stats`, `sections`, `tabs`).
   * `config/form.config.js` (Zod schema + `sections` for Mode A, or Lean schemas-only for Mode B/D).
6. **Build Table Hooks & Modals:**
   * `hooks/use<Name>TableConfig.js` returning **only `{ columns }`** (use `makeCodeColumn`, `makeCurrencyColumn`, `makeStatusColumn`, `makeDateColumn`, `makeEntityLinkColumn` from `@/core`).
   * Mode A: delete old modal files! Mode B/D: rewrite modals on `<CrudModal />` + `@/core` RHF inputs + `RHFCompanyField` (zero `useMutation` / `companyId` props).
7. **Assemble Clean Pages & Tabs:**
   * `page.jsx` (~20–35 lines via `CrudListPage` / `ReportHubPage` / `CrudTabs`), `[id]/page.jsx` (~30–50 lines via `CrudDetailsPage`), and `tabs/[tabKey]/` (`CrudTabTable`).
   * Delete dead legacy files (`*Filters.jsx`, redundant hooks/modals) once replaced!
8. **Write Automated Contract Tests (`__tests__/<module>.test.js`):**
   * Cover `testModuleConfig`, `testCrudApi(..., { client: erpHttp })`, `testZodSchema`, `MetadataBuilder` flag param assertions, and custom calculation/workflow tests.
9. **Add Guidance & Playwright Smoke Spec:**
   * Add `src/guidance/content/<menu>/<feature>.guide.js` and register in `src/guidance/registry.js`.
   * Add `tests/erp-<menu>.spec.js` Playwright smoke test.
10. **Verify & Sync Global Docs:**
    * Run `npx vitest run src/app/(admin)/<menu>` and `npx vitest run src/__tests__/`.
    * Run `npm run build` to confirm zero broken imports across cross-menu links (Voucher ↔ Payment ↔ Vendor Bill ↔ PO ↔ GRN ↔ Requisition).
    * If any global file (`@/core`, `featuresRegistry.js`, `dropdownRegistry.js`, `bulkUploadApi.js`) changed, update `guides/MODULE_REFACTORING_GUIDE.md` in the same PR.

---

## 7. ERP Contract & E2E Testing Templates

### 7.1 Vitest Module Contract Suite (`__tests__/<name>.test.js`)

```javascript
import { describe, it, expect, vi } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { ITEM_CONFIG } from '../config/module.config';
import { itemApi, itemBulkApi } from '../utils/itemApi';
import { itemSchema, editItemSchema } from '../config/form.config';

describe('Inventory Item Module Contracts (ERP)', () => {
  // 1. Verifies registration in ERP_FEATURES & enforces isHrm === false
  testModuleConfig(ITEM_CONFIG);

  // 2. Verifies CRUD calls hit erpHttp (ERP_BASE_URL, port 4000) with exact paths
  testCrudApi(itemApi, {
    basePath: ITEM_CONFIG.apiBasePath,
    client: erpHttp,
  });

  // 3. Verifies Zod create validation
  testZodSchema(itemSchema, {
    validPayload: {
      company: 'comp-uuid-1',
      name: 'Portland Cement 50kg',
      category: 'cat-1',
      base_uom: 'uom-1',
    },
    invalidCases: [
      { description: 'missing item name', payload: { company: 'comp-uuid-1', name: '' }, expectedPath: 'name' },
    ],
  });

  // 4. Verifies ERP domain routing & MetadataBuilder flag pass-through
  it('enforces ERP domain routing and MetadataBuilder flag params', async () => {
    expect(ITEM_CONFIG.isHrm).toBe(false);
    expect(itemBulkApi.basePath).toBe('/api/inventory-management/item/bulk');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ categories: { count: 0, next: null, results: [] } });
    await itemApi.getUtils({ categories: 'true', company_id: 'comp-uuid-1', categories_page: 1 });
    expect(getSpy).toHaveBeenCalledWith(
      '/api/inventory-management/item/utils/',
      expect.objectContaining({
        params: expect.objectContaining({ categories: 'true', company_id: 'comp-uuid-1', categories_page: 1 }),
      })
    );
    getSpy.mockRestore();
  });

  it('allows edit schema without immutable company field', () => {
    const parsed = editItemSchema.safeParse({ name: 'Updated Cement', category: 'cat-1', base_uom: 'uom-1' });
    expect(parsed.success).toBe(true);
  });
});
```

### 7.2 Vitest Report Hub Contract Suite (Archetype C)

```javascript
import { describe, it, expect } from 'vitest';
import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { SALES_REPORTS_CONFIG } from '../config/module.config';
import { salesReportApi } from '../utils/salesReportApi';

describe('Sales Reports Hub Contracts (ERP)', () => {
  testModuleConfig(SALES_REPORTS_CONFIG);

  it('targets ERP_BASE_URL with company_name label key', () => {
    expect(SALES_REPORTS_CONFIG.isHrm).toBe(false);
    expect(SALES_REPORTS_CONFIG.companyNameKey).toBe('company_name');
    expect(salesReportApi.baseUrl).toBe(ERP_BASE_URL);
    expect(salesReportApi.reportPdfPath('sales-register')).toBe('/api/sales/reports/sales-register/pdf/');
  });
});
```

---

## 8. ERP-Specific Anti-Patterns & Pre-Commit Sign-Off Checklist

### Critical ERP Anti-Patterns to Reject in Code Review

| Anti-Pattern | Why It Breaks ERP | Correct Pattern |
|---|---|---|
| Calling a `MetadataBuilder` `/utils/` endpoint without `?static=true` or `?<flag>=true` | Backend returns **`200 {}` (empty object)**! Legacy positional `getUtils(companyId)` fails silently on `sifat_erp`! | Always use `useDropdownSource` / `RHFCompanyField` (sends `?static=true` or `?<key>=true&company_id=X`) or explicit `useQuery` for `add_value` flags |
| Sending a `MetadataBuilder` list flag without `company_id` (or required `project_code` / parent ID) | Backend raises **HTTP `400`** (via `require_company()` / `require_project()`) | Keep `requiresCompany: true` (default) and declare required parent `dependencies` so `useDropdownSource` stays disabled until parent is selected |
| Assuming HRM singular `apiKey` / plural `responseKey` without checking `test_utils_metadata.py` | ERP `MetadataBuilder` frequently uses matching plural flags (`?categories=true`, `?asset_categories=true`, `?company_journals=true`) and occasional `pk` / `project_code` row keys | Verify exact keys in the domain's `test_utils_metadata.py` and use per-field overrides when needed |
| "Fixing" intentional backend typos in frontend API URLs or flags | Causes 404 or missing response keys! | Preserve verbatim: `asset-maintainance-plan`, `comparision-cs`, `accouting_configuration_info`, `accounting_condigurations`, `cheque_leafs`, `contract_typer_choice` |
| Importing `http` instead of `erpHttp` | Sends ERP requests to HRM port 8000 (`BaseURL`) → 404 | Import `erpHttp` from `@/core` (targets `ERP_BASE_URL` port 4000) |
| Hardcoding `labelKey="name"` on company dropdowns | ERP company objects use `company_name` — dropdowns show raw UUIDs! | Let `CompanyFilter` / `DROPDOWN_REGISTRY.company` resolve `company_name \|\| name \|\| label` |
| Assuming flat `data.count` pagination everywhere | `requisition_management`, `bulk_operations`, `sales`, `production` return nested `data.pagination.total_count` | Rely on Phase 0's `normalizePaginatedResponse` in `useCrudList` / `useCrudTab` |
| Dropping hidden menu keys from `ERP_FEATURES` | Hidden tabs (`cheque-book`, `bank-accounts`, `erp-signatory-layers`, `warehouse-stock-balance`) fail RBAC checks | Register every visible AND hidden key from `menu-items.js` in `ERP_FEATURES` |
| Calling `createBulkApi('/api/new-erp-prefix/...')` without checking `ERP_PATH_PREFIXES` | Unlisted prefixes silently route to HRM port 8000 if `isHrm` isn't passed | Pass `{ isHrm: false }` AND ensure prefix is in `ERP_PATH_PREFIXES` |
| Forgetting `idParam` on non-`[id]` routes (`[paymentId]`, `[entryId]`, `[billId]`, `[projectId]`, `[pk]`, `[code]`) | `useCrudDetails` reads `params.id === undefined` → blank details page | Declare `idParam: 'paymentId'` (etc.) in `module.config.js` |
| Passing `companyId={crud.company}` or `onSuccess={crud.refetch}` into modal closures | Breaks Autonomous Company Protocol & duplicates modal lifecycle | Pass `CreateModal={MyModal}` directly; use `<RHFCompanyField utilsApi={api.getUtils} />` inside modal |
| Hardcoding `isHrm: false` in `module.config.js` instead of registering in `ERP_FEATURES` | Breaks `testModuleConfig` registry alignment & `PermissionsStore` | Register in `ERP_FEATURES = defineFeatureGroup(false, { ... })` |
| Copying `getHeaders()` / `handleApiError()` / raw `fetch()` into `*Api.js` | Loses `authenticatedFetch` silent refresh & structured 400 server-error mapping | Use `createCrudApi(..., { client: erpHttp })` exclusively |

### Pre-Commit Sign-Off Checklist (ERP Module/Menu PR)

- [ ] **Backend Contract Verified:** Checked exact URLs, flags, search/page params, parent params, `add_value` keys, and row keys against `TCL-NEXORA-ERP-API` (`test_utils_metadata.py` or `lookup_views.py`).
- [ ] **Feature Registry:** All visible AND hidden menu keys registered in `FEATURE_KEYS` and `ERP_FEATURES` (`isHrm: false` inherited automatically).
- [ ] **HTTP Client:** 100% of API calls go through `erpHttp` / `createCrudApi(..., { client: erpHttp })` / `createReportApi` / `createBulkApi(..., { isHrm: false })` — zero raw `fetch()` with local `getHeaders()`.
- [ ] **Lookup Protocol Clean:** `MetadataBuilder` endpoints send `?static=true` and `?<key>=true` (zero 0-flag `{}` calls, zero premature 400 calls without `company_id`/parent); System B endpoints use `protocol: 'lookup'` / `lookupFn` or shared company-scoped `useQuery`.
- [ ] **Company & Pagination Verified:** Multi-company and single-company flows tested (`company_name` displays properly; single-company auto-hides; both flat `Pagination` and nested `pagination.total_count` paginate cleanly).
- [ ] **Route Params & Cross-Links Intact:** All `[id]` / `[paymentId]` / `[billId]` / `[entryId]` / `[projectId]` / `[code]` / `[pk]` routes and cross-module links (`VoucherLink`, PO↔GRN↔Bill↔Payment, Requisition↔RFQ↔CS↔PO) navigate cleanly.
- [ ] **3-Config Standard:** `config/module.config.js`, `config/detail.config.js`, `config/form.config.js` complete; `detailsActions` single source of truth; `use<Name>TableConfig` returns `{ columns }` only.
- [ ] **Forms & Modals:** Zero raw `<Controller>` boilerplate; Mode A via `CrudFormModal` or Mode B/D via `<CrudModal />` + `@/core` RHF inputs + `RHFCompanyField` + `useFieldArray` for line grids; zero inline modal closures.
- [ ] **ERP Signatory & Exports:** `DetailsHeader` / `SignatoryCard` resolves `isHrm={false}`; PDF preview proxy (`pdfPreviewSource`) and Excel exports work.
- [ ] **Bulk Upload (if applicable):** Uses `createBulkApi` + `BulkUploadModal` + `ERP_PATH_PREFIXES` verified.
- [ ] **Strict Contract Rules:** Zero arbitrary fallbacks (`|| '—'`, `|| 0`, `|| 1`), strict backend flags (`can_edit`, `can_submit`, `can_cancel`, `can_reverse`, `can_post`), dynamic backend toasts, and `id: "-1"` sentinel handled where applicable.
- [ ] **Tests Green:** `__tests__/<module>.test.js`, `src/__tests__/`, and `npm run build` all pass cleanly.
- [ ] **Guidance & Global Docs:** `src/guidance/content/<menu>/<feature>.guide.js` added; `guides/MODULE_REFACTORING_GUIDE.md` updated if any global file changed.
