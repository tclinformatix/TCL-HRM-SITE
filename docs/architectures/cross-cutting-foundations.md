# Cross-Cutting Foundations & Situational Playbooks (All Architectures A–H)

> **Applies To:** Every single module across **Architectures A through H** (both HRM and ERP). Read this alongside your chosen architecture guide so API clients, dropdown lookups, forms, RBAC, bulk uploads, money/date math, guidance anchors, and tests stay 100% compliant with `@/core`.

---

## 1. Dual-Backend Routing: HRM (`:8000`) vs ERP (`:4000`)

```text
                       src/config/featuresRegistry.js
          ┌───────────────────────────┴───────────────────────────┐
          ▼                                                       ▼
  HRM_FEATURES (isHrm: true)                             ERP_FEATURES (isHrm: false)
  • HTTP client: `http` from '@/core'                    • HTTP client: `erpHttp` from '@/core'
  • Base URL: BaseURL (:8000)                            • Base URL: ERP_BASE_URL (:4000)
  • Signatory: /api/signatory/                           • Signatory: /api/system-manager/...
  • Report companyNameKey: 'name'                        • Report companyNameKey: 'company_name'
  • Bulk upload: routed to BaseURL                       • Bulk upload: routed to ERP_BASE_URL
```

### Situation 1: Choosing the Right API Client (`http` vs `erpHttp`)
- **Rule:** NEVER hardcode `isHrm: true/false` inside `module.config.js` or `page.jsx` — register the feature key once inside `HRM_FEATURES` or `ERP_FEATURES` in `src/config/featuresRegistry.js`.
- **In `utils/<module>Api.js`:**
  - **HRM module:** `createCrudApi(BASE, { ... })` (defaults to `http`).
  - **ERP module:** `createCrudApi(BASE, { client: erpHttp, ... })` (or `{ service: 'erp' }`).
  - **ZERO raw `fetch()`** anywhere in module APIs — `http` and `erpHttp` automatically attach the JWT Bearer token, run silent 1-retry HttpOnly cookie refresh on `401`, strip empty query params, and bubble field-level `400` errors cleanly.

### Situation 2: Handling Special Backend API Quirks in `createCrudApi`
| Backend Quirk | Real Example | Clean `@/core` Pattern in `<module>Api.js` |
|---|---|---|
| **Non-uniform DRF action paths** | `/fetch-items/`, `/create-item/`, `/update-item/`, `/delete-item/` | Pass `listPath`, `detailPath`, `createPath`, `updatePath`, `deletePath`, `historyPath`, `modelHistoryPath`, `updateMethod: 'patch'` verbatim into `createCrudApi`. |
| **`company` instead of `company_id`** | Sales, Production, Customers | Pass `paramKeyMap: { companyId: 'company', company_id: 'company' }` (or `companyParamKey: 'company'`). |
| **`company_uuid` instead of `company_id`** | `accounting/chart-of-accounts` | Pass `paramKeyMap: { companyId: 'company_uuid', company_id: 'company_uuid', company: 'company_uuid' }`. |
| **Company in URL path** | `asset-management/asset` (`/asset/${companyId}/list/`) | Override `get` inside `custom: ({ base, http, normalizeParams }) => ({ get: ({ company_id, companyId, ...rest }) => http.get(\`${base}/${company_id \|\| companyId}/list/\`, { params: normalizeParams(rest) }) })`. |
| **Sibling `/utils/` route** | `procurement/utils/po/utils/`, `asset-management/utils/<slug>/utils/` | Pass `utilsUrl: '/api/procurement/utils/po/utils/'` (or override `getUtils(params)` in `custom`). |
| **Nested `pagination` envelope** | Requisition, Sales, Production, Bulk Jobs | Handled automatically by `normalizePaginatedResponse` inside `useCrudList`, `useCrudTab`, and `useWorkspaceList`. |
| **Multipart file upload** | Delivery POD, Voucher attachments | Pass a `FormData` instance directly to `erpHttp.post(url, formData)` — `httpClient` omits `Content-Type` so the browser sets the multipart boundary. |

---

## 2. Dropdown & Lookup Protocols (System A vs System B)

Before wiring filters or form dropdowns, determine which backend lookup protocol the module uses:

| Situation | Protocol | How Backend Works | How to Wire in `@/core` |
|---|---|---|---|
| **System A — `MetadataBuilder` `/utils/`** *(All HRM + Inventory, Asset, Procurement Core, Accounting, Project/BOQ/Budget, Requisition, Planning, ERP Signatory)* | **`'flag'`** *(default)* | Calling `/utils/` with 0 flags returns **`200 {}`**! Static options need `?static=true`; dynamic datasets need `?<flag>=true&company_id=X&<flag>_page=N&<flag>_search=Q`. | Register key in `src/core/config/dropdownRegistry.js` (or pass per-field `apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey`, `extraParams` on `<RHFDropdown />`). Always forward `params` cleanly in `api.getUtils(params = {})`. |
| **System B — Dedicated `/lookups/` or `/dropdown/`** *(Sales, Production, Customers, Vendors, Suppliers, Vendor Bill/Adj, GRN/Material Issue/Construction pickers)* | **`'lookup'`** | Dedicated endpoints like `/lookups/customers/?company=<uuid>` or `/vendor-types/dropdown/` returning `{ data: [...] }` or paginated `{ results: [...] }`. | Set `utilsMode: 'lookup'` in `module.config.js` (with `filterLookups`) and/or pass `protocol="lookup"` + `lookupFn={...}` on `<RHFDropdown />` / `DROPDOWN_REGISTRY`. |

### Cascading Dropdowns Situation
- **In Forms (`form.config.js` or `CrudModal`):** Use `resetFieldsOnChange={['sub_category', 'item']}` on parent `<RHFDropdown />` and pass `companyId={watchedCompany}` / `dependencies={{ category_id: watchedCategory }}` on child `<RHFDropdown />`.
- **In Workspace Tabs (`useWorkspaceList`):** Pass `dependentFilters: { project: ['cost_center', 'boq_header'] }` — changing `project` recursively clears all descendant URL query params automatically!
- **Never** reintroduce retired `useDependencyDropdowns` or manual `useEffect` reset chains.

---

## 3. Forms: Mode A (`CrudFormModal`) vs Mode B (`CrudModal`)

| Situation | Use **Mode A** (`CrudFormModal` + `form.config.js`) | Use **Mode B** (`CrudModal` + `useForm` in `modals/*.jsx`) |
|---|---|---|
| Standard Create/Edit forms (flat or sectioned fields, conditional `when`, cascading dropdowns, `transformSubmit`) | **ALWAYS YES** — zero modal JSX files, automatic `initializedKeyRef` background-refetch guard, automatic guidance anchors (`subAnchor`). | Only if Mode A genuinely cannot express the UI. |
| Multi-line document grids (`RHFLineItemsGrid` + `useFieldArray` + live `DocumentTotalsCard`) | No — use Mode B. | **YES** (Arch D standard). |
| Custom cross-field live calculators, dynamic attribute schemas, multi-step wizards, or interactive split panels | No — use Mode B. | **YES** (Arch A/D/H complex modals). |
| Arch B standalone master pages (`arch: 'B'`) | **MANDATORY** (enforced by `erpArchitectureGuard.test.js`). | Forbidden for primary Create/Edit on Arch B. |

### Critical Form Rules (Both Mode A & Mode B)
1. **Zod Resolver:** Always import `{ zodResolver }` from `'@/core'` — NEVER from `'@hookform/resolvers/zod'`.
2. **Autonomous Company Field:** Always use `<RHFCompanyField name="company" editDisabled required />` (or `{ name: 'company', type: 'company', editDisabled: true }` in `form.config.js`).
   - **NEVER** pass `companyId={crud.company}` via `createModalProps` / `editModalProps`.
   - **NEVER** set `hidden: true` on the `company` field in Edit mode (that strips `companyId` from downstream company-scoped dropdowns!). Use `editDisabled: true`.
3. **Server Validation Error Mapping:** Always pass `(err, form, fallback)` to **`handleFormError(err, form, 'Failed to save.')`** (or `applyServerErrors(err, form.setError)`). Never swallow `400` field errors into generic toasts.
4. **Full `@/core` RHF Input Suite (17 Controlled Components):**
   `RHFTextInput`, `RHFNumberInput`, `RHFCurrencyInput`, `RHFPercentInput`, `RHFTextarea`, `RHFSwitch`, `RHFCheckbox`, `RHFCheckboxGroup`, `RHFRadioGroup`, `RHFDropdown`, `RHFSearchableDropdown`, `RHFMultiSelectDropdown`, `RHFSearchableCheckboxList`, `RHFCompanyField`, `RHFDatePicker`, `RHFTimePicker`, `RHFFileInput`.

---

## 4. RBAC Permissions & Live Sync

### 3-Tier Action Gating
Every action button on details pages (`DetailsHeader` / `resolveAction.js`) and tables (`SmartTableSection`) is evaluated against **three independent gates**:
1. **Role Permission (`can.<action>`):** Evaluated via `useFeaturePermissions` (single feature) or `useBulkPagePermissions` (Arch E hubs & Arch H workbenches).
2. **API Capability:** The corresponding method exists on `api` (or `customHandlers`).
3. **Backend Record State (`record.can_*`):** Explicit server flags like `record.can_edit`, `record.can_submit`, `record.can_approve`, `record.can_cancel`, `record.can_delete`.

> **Rule:** Never guess editability or workflow visibility purely from `record.status === 'DRAFT'` when the backend provides `record.can_*` flags!

### Menu & Feature Sync Situation
Whenever you add a new route or feature key:
1. Add the key to `FEATURE_KEYS` and `HRM_FEATURES` / `ERP_FEATURES` in `src/config/featuresRegistry.js`.
2. Add the menu entry in `src/assets/data/menu-items.js` (exact matching `key`).
3. Run `npx vitest run src/__tests__/menuRegistryConsistency.test.js` and `npm run export:menu` to keep `menu-features.json` synchronized with Django's `Feature` table.

---

## 5. Enterprise Bulk Operations (Excel, CSV, JSON & Draft Bulk Submit)

### Situation 1: Bulk Import (Excel / CSV / JSON) on Arch A, Arch B, Arch G, or `CrudTabTable`
- `CrudListPage` and `CrudTabTable` automatically detect format-level permissions (`can.bulkUploadExcel`, `can.bulkUploadCsv`, `can.bulkUploadJson`) and resolve `bulkApi` from `api.bulk`, `bulkUpload`, or `createBulkApi(`${apiBasePath}/bulk`, defaultBaseUrl)`.
- Make sure any new ERP API prefix is listed in `ERP_PATH_PREFIXES` (`src/components/bulk/bulkUploadApi.js`) so bulk uploads route to `ERP_BASE_URL` (`:4000`), not HRM (`:8000`).
- Disable bulk upload on a screen explicitly with `bulkUpload: false` in `module.config.js` when the backend does not expose bulk endpoints.

### Situation 2: Multi-Row Draft Bulk Submit (Arch D Lists)
- Combine `useRowSelection` + `makeSelectionColumn` + `<CrudListPage bulkSubmit={{ active, ids, spec, documentLabel, onCompleted }} />` to let users check multiple `DRAFT` documents and submit them as a tracked background job via `BulkSubmitModal`.

---

## 6. Financial Math (`erpMoney`), Dates (`todayDhaka`) & Secure PDFs

| Concern | Forbidden Pattern | Canonical `@/core` Pattern |
|---|---|---|
| **Financial Arithmetic** | `qty * rate`, `total - disc`, `erpMoney(val)` (function call!) | `addMoney`, `subMoney`, `mulMoney`, `divMoney`, `percentOf`, `sumMoney`, `roundMoney`, `computeLineTotal`, `computeDocumentTotals`, `isBalanced` (BigInt `10^4` fixed-point). Format strings with `formatAmount(val, 2)` or `formatCurrency(val)`. |
| **Today's Date Default** | `new Date().toISOString().slice(0, 10)` *(UTC — wrong date after 18:00 UTC in Asia/Dhaka!)* | `todayDhaka()` (plus `shiftDate`, `inclusiveDayCount`) from `@/core`. |
| **Table Date Formatting** | `render: formatDateText` *(passes `row` as 2nd fallback arg!)* | `makeDateColumn('date_field', 'Date')` OR `render: (v) => formatDateText(v)`. |
| **Inline PDF Preview** | Opening backend PDF URL with `?token=<jwt>` or raw `fetch` | `openPdfPreview({ source, id })` (for named documents) or `openPdfPreview({ path, query })` (for reports) — uses `/api/pdf-preview` `POST → 303` short-lived `HttpOnly` cookie! |
| **Excel / File Downloads** | Ad-hoc `fetch` + `URL.createObjectURL` + `<a>` | `erpHttp.blob(url, { params })` + `downloadBlob(blob, filename)` (or `<DocumentDownloadButton />`). |

---

## 7. Interactive Guidance (`Shift+?`) & Command Palette

- **Adding Guidance Anchors:** Attach `{...guideAnchor('my-module.section')}` or `{...subAnchor(guideId, 'field.name')}` from `@/core`. Note that `CrudListPage`, `CrudDetailsPage`, `CrudFormModal`, `CrudConfigPage`, `CrudWorkspaceHub`, and `CrudWorkbenchPage` emit standard anchors automatically when `guideId` is set in `module.config.js`!
- **Verify Zero Broken Anchors:** Run `npx vitest run src/__tests__/guidance.test.js` whenever you add or rename `guideId` / `guideAnchor` identifiers.
- **Command Palette (`PageSearch`):** All `MENU_ITEMS` + `FEATURES_REGISTRY.keywords` are indexed automatically; add deep-linked Arch E tabs to `SEARCH_TAB_ITEMS` in `src/assets/data/searchIndex.js`.

---

## 8. Intentional Backend Contract Spellings & Quirks (Preserve Verbatim!)

> **DO NOT "auto-correct" these live `TCL-NEXORA-ERP-API` spellings!** Fixing them on the frontend alone breaks production API calls.

| ERP Domain | Intentional Live Backend Contract to Preserve |
|---|---|
| **Inventory** | Route `manage-meterials-received`; `po_lines` (`add_value`); `requisitions_general`; `batch` uses `item_search` |
| **Assets** | Route `asset-maintainance-plan`; path-scoped `/asset/${companyId}/list/`; `approval-level` returns `pk` |
| **Procurement** | Route `comparision-cs`; `procurement-accounting-config` returns `id: "-1"` sentinel; `requisition_lines` (`add_value`) |
| **Accounting** | Keys `accouting_configuration_info`, `accounting_condigurations`, `cheque_leafs`; `coa_entity_type` required; `payroll-accounting-config` `id: "-1"` sentinel; COA uses `company_uuid` |
| **Project & Planning** | Key `contract_typer_choice`; `boq_budget_latest_version_pk`; `?project=<code>` scoping; `capacity/utils/?project=CODE` returns `{ company_id }` |
| **Requisition** | Nested `pagination` envelope; `cost_center` & `requisitions` require `project_code` |
| **ERP Signatory** | Composite `ct:<id>` / `tt:<id>:<taskTypeId>` keys |

---

## 9. Generalized Testing (`crudTestKit`) & Pre-Commit Verification

### Standard 30-Line Module Contract Test (`__tests__/<module>.test.js`)
```javascript
import { describe } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { erpHttp } from '@/core';

import { MY_MODULE_CONFIG } from '../config/module.config';
import { myModuleApi } from '../utils/myModuleApi';
import { myModuleSchema } from '../config/form.config';

describe('MyModule Contract Suite', () => {
  testModuleConfig(MY_MODULE_CONFIG);
  testCrudApi(myModuleApi, { basePath: MY_MODULE_CONFIG.apiBasePath, client: erpHttp });
  testZodSchema(myModuleSchema, {
    validPayload: { company: '1', name: 'Sample' },
    invalidCases: [{ label: 'missing name', payload: { company: '1', name: '' } }],
  });
});
```
For Arch C Report Hubs, use `testReportHubConfig(CONFIG, reportApi, { isHrm: false, sampleSlug: '...' })`.

### Mandatory Pre-Commit Verification Commands (PowerShell)
```powershell
# 1. Module unit tests + Architecture Guard + Menu Registry + Guidance Anchors
npx vitest run src/app/(admin)/<domain>/<module>/__tests__/ src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js src/__tests__/guidance.test.js

# 2. TypeScript verification (also catches invalid named exports in page.jsx)
npx tsc --noEmit

# 3. Targeted ESLint with zero warnings
npx next lint --max-warnings=0 --file src/app/(admin)/<domain>/<module>/page.jsx

# 4. Production build check (when touching shared @/core or routes)
npm run build
```

### Locking a New Module Into the Compliance Guard
Once your module passes all tests and developer/SQA verification, append it to `VERIFIED_MODULES` in `src/__tests__/erpArchitectureGuard.test.js` with its architecture tag (`arch: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'`) so CI prevents future regressions automatically.
