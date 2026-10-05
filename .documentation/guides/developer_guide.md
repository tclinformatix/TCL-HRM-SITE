# Nexora ERP - Developer Implementation & Coding Structure Guide

This document establishes the official architectural standards, folder structures, design guidelines, and code implementation patterns for the Nexora ERP application. All developers must follow these patterns strictly to maintain codebase consistency, code quality, and optimal performance.

> [!NOTE]
> For detailed guides on reusable global UI components (like `SmartTableSection`, `UniversalSearchableDropdown`, `AppButton`, and `FilterContainer`), refer to the [Global Components Guide](global_components.md).

---

## Table of Contents
1. [Application Architecture & Folder Structure](#1-application-architecture--folder-structure)
2. [Submodule Directory Structure](#2-submodule-directory-structure)
3. [Global Hooks Reference (API & Usage)](#3-global-hooks-reference-api--usage)
4. [Standardized page.jsx Registry Boilerplate](#4-standardized-pagejsx-registry-boilerplate)
5. [Dropdown Sourcing & Data Binding Guidelines](#5-dropdown-sourcing--data-binding-guidelines)
6. [UI/UX Design & Layout Consistency Guidelines](#6-uiux-design--layout-consistency-guidelines)
7. [Precision & Decimal Formatting Rules](#7-precision--decimal-formatting-rules)
8. [Action Confirmations & Access Controls](#8-action-confirmations--access-controls)
9. [Iconography & Button Standard Styles](#9-iconography--button-standard-styles)
10. [Menu & Navigation Registration](#10-menu--navigation-registration)

---

## 1. Application Architecture & Folder Structure

The application is built using **Next.js 14 (App Router)** and structured to keep hooks, utilities, and components organized:

```text
src/
├── app/                  # Route entrypoints and pages
│   ├── (admin)/          # Admin-protected submodules (route group)
│   │   ├── inventory-management/
│   │   ├── requisition-management/
│   │   ├── procurement-management/
│   │   └── ...
│   ├── (other)/          # Public or unauthenticated routes (e.g. login, verify)
│   └── api/              # API proxy routes
├── assets/               # Shared stylesheets (SCSS), images, and fonts
├── components/           # Global reusable UI components
├── context/              # Global state management providers and constants
├── helpers/              # Helper functions and business logic utilities
├── hooks/                # Global React hooks
├── store/                # Redux or global store files
└── utils/                # API helpers, token managers, and formatters
```

---

## 2. Submodule Directory Structure

When scaffolding a submodule (e.g. `batch`), group all of its local components, hooks, modals, and API logic within its route directory under `src/app/(admin)/[parent-module]/[submodule-name]/`:

```text
src/app/(admin)/[parent_module]/[submodule_route_name]/
├── page.jsx                      # Main registry page (Entrypoint)
├── components/
│   └── [SubmoduleName]Filters.jsx # Filtering component
├── hooks/
│   └── use[SubmoduleName]TableConfig.js # Column and actions configuration hook
├── modals/
│   ├── Create[SubmoduleName]Modal.jsx  # Create form modal
│   └── Update[SubmoduleName]Modal.jsx  # Edit/Update form modal
└── utils/
    └── [submodule_route_name]Api.js   # API helper functions
```

> [!IMPORTANT]
> Do **NOT** create custom table containers (like `*TableSection.jsx` or `*Table.jsx`) for list registry views. Use the global `<SmartTableSection>` component directly in the main `page.jsx`.

---

## 3. Global Hooks Reference (API & Usage)

The application provides a suite of custom hooks to automate permissions, state management, filter-to-URL synchronization, data fetching, and modal triggers.

> [!TIP]
> To understand the relationships between these hooks, when to use which, and how to orchestrate them in page lifecycles vs. modal forms, read the [Global Hooks Relationship & Orchestration Guide](../hooks/hooks_relationship_guide.md).

### `useModulePermissions(featureName, actions?)`
Maps application permission checks to camelCase boolean flags.

> [!NOTE]
> For the comprehensive API reference, examples, and best practices, see the [useModulePermissions Guide](../hooks/useModulePermissions.md).

- **Parameters**: 
  - `featureName` (string): The feature key (e.g., `'item-category'`).
  - `actions` (Array<string>, optional): Defaults to `['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']`.
- **Returns**: `{ loading, can }`
  - `can.view` (boolean)
  - `can.create` (boolean)
  - `can.update` (boolean)
  - `can.delete` (boolean)
  - `can.auditView` (boolean) -> *gated for row-level record history*
  - `can.auditViewModel` (boolean) -> *gated for module-level global history*

### `useModuleFilters(options)`
Synchronizes page state (search query, selected company, page index, and custom filters) bidirectionally with URL parameters.

> [!NOTE]
> For the comprehensive API reference, usage patterns, and behaviors, see the [useModuleFilters Guide](../hooks/useModuleFilters.md).

- **Options Object**:
  - `selectedCompany` (string): Current selected company ID state.
  - `setSelectedCompany` (function): State setter.
  - `filterKeys` (Array<string>): Custom query keys (e.g., `['status', 'warehouse']`).
  - `urlCompanyKey` (string, optional): Defaults to `'company'`.
- **Returns**:
  - `pageNo` (number): Current active page.
  - `pageSize` (number): Current page size limit.
  - `searchText` (string): Real-time text search.
  - `setSearchText` (function): Search text setter.
  - `patchUrl` (function): Triggers query-string patches.
  - `activeFilters` (object): Formatted query parameters currently set.
  - `activeFilterCount` (number): Count of active custom filters (excluding company).
  - `handleFilterChange(key, value)` (function): Sets individual filter option.
  - `handleClearFilters()` (function): Clears all inputs and resets pagination (preserves company).
  - `handleCompanyChange(value)` (function): Updates company, resets pagination and search queries.

### `useCompanyFilter(fetchFn, options?)`
Encapsulates the URL-driven "get companies → auto-select first → sync URL" pattern that is repeated across every page.

> [!NOTE]
> For the comprehensive API reference and integration boilerplate, see the [useCompanyFilter Guide](../hooks/useCompanyFilter.md).

- **Parameters**:
  - `fetchFn` (async function): Async function that resolves to an array of company objects. Called once on mount.
  - `options` (object, optional):
    - `urlKey` (string, default: `'company'`): The URL search-param key used to store/read the selected company ID.
    - `onCompanySelected` (function, optional): Callback fired whenever a company becomes active.
    - `onError` (function, optional): Callback when fetchFn rejects.
- **Returns**:
  - `companies` (Array): Raw list returned by fetchFn.
  - `companyId` (string): Active company ID ('' if none).
  - `selectedCompany` (object | null): Full company object corresponding to `companyId`.
  - `loading` (boolean): True while fetchFn is in-flight.
  - `handleCompanyChange(id)` (function): Updates the selected company ID and patches URL (clears other parameters).

### `useFetchList(fetchApiFn, options?)`
Manages fetching of paginated database tables, handling loading state and errors.

> [!NOTE]
> For the comprehensive API reference, manual vs. auto-fetch modes, and examples, see the [useFetchList Guide](../hooks/useFetchList.md).

- **Parameters**:
  - `fetchApiFn` (async function): API method signature: `(companyId, limit, page, activeFilters) => Promise`
- **Options Object**:
  - `errorMessage` (string): Fallback toast text.
  - `mapData` (function): Maps response to rows (default: `(res) => res?.results || []`).
  - `mapPagination` (function): Standardizes pagination responses.
  - `companyId` (string, optional): Active company ID to trigger auto-fetch.
  - `page` (number, optional): Current page number to trigger auto-fetch.
  - `pageSize` (number, optional): Current page size to trigger auto-fetch.
  - `filters` (object, optional): Active filters object to trigger auto-fetch.
  - `passAsObject` (boolean, default: `false`): Whether to pass parameters to `fetchApiFn` as a single object: `{ companyId, page, pageSize, ...filters }` instead of separate parameters.
  - `autoFetch` (boolean, default: `true`): Whether to automatically trigger fetch on parameter change.
- **Returns**: `{ dataList, setDataList, pagination, setPagination, loading, setLoading, apiError, setApiError, fetchList }`

### `useModuleUtils(fetchUtilsFn, config, options?)`
Manages option lookups (dropdown source lists) declaratively with automatic dependency triggering.

> [!NOTE]
> For the comprehensive API reference, examples, and dynamic autocomplete configurations, see the [useModuleUtils Guide](../hooks/useModuleUtils.md). Also check the [Module Utilities Architecture](../architecture/ModuleUtilsArchitecture.md) guide.

- **Parameters**:
  - `fetchUtilsFn` (async function): API method to fetch lookup data.
  - `config` (object): Declarative key-dependency config:
    ```javascript
    const config = {
      companies: [], // Fetched on initial mount (no params)
      warehouses: { default: [], deps: [companyId], key: 'warehouses' } // Fetched when companyId changes
    }
    ```
- **Returns**: `{ initLoading, selectedCompany, setSelectedCompany, refetch, ...utilsFields }`

### `useDependencyDropdowns(apiFn, config, options?)`
A declarative hook for managing cascading dropdown selections with automatic recursive state cleanup, server-side pagination, searching, and standard URL filter states.

> [!NOTE]
> For the comprehensive API reference, options mapping, and modal integration configurations, see the [useDependencyDropdowns Guide](../hooks/useDependencyDropdowns.md). Also refer to the [Cascading Dropdown Architecture](../architecture/CascadingDropdownArchitecture.md) guide.

- **Parameters**:
  - `apiFn` (async function): The API method to retrieve options lookups.
  - `config` (object): Config object mapping query parameter keys, dependencies, and formatting details.
  - `options` (object, optional):
    - `defaultPageSize` (number, default: 10): Default page size.
- **Returns**:
  - `options` (object): Map of options arrays for each field key.
  - `fetchers` (object): Map of page-load / search fetchers for each field.
  - `loading` (boolean): Fetch loading state.
  - `appliedFilters` (Array): Computed list of active filters with labels (excluding root company filter).
  - `getDependentKeysToClear(key)` (function): Retrieves dependent query param keys that should be cleared recursively.
  - `fields` (Array): Compiled list of dropdown fields configuration, directly consumable by `UniversalSearchableDropdown`.
  - `handleFilterChange(key, value)` (function): Handles filter state change with recursive clearing.
  - `handleClearFilters()` (function): Clears all filters except company context.
  - `searchText` (string): Real-time search query.
  - `setSearchText` (function): Setter for `searchText`.
  - `pageNo` (number): Active page number.
  - `pageSize` (number): Active page size limit.
  - `activeFilters` (object): Formatted query parameters currently set.
  - `activeFilterCount` (number): Count of active custom filters (excluding company).
  - `patchUrl` (function): Utility to patch URL search params.

### `useOpt(source, valueKey?, labelKey?)`
Converts raw lists or dictionaries into standardized `{ value, label }` arrays for select elements, fully memoized.
- **Usage**: `const companyOptions = useOpt(companies, 'id', 'company_name')`

### `useModal(initialState?)`
Provides lightweight modal show/hide state management.

> [!NOTE]
> For the API reference and orchestration best practices, see the [useModal Guide](../hooks/useModalView.md).

- **Returns**: `{ open, show, hide }`

### `useRecordActions(options)`
Handles common row operations like detail navigation, deletion confirm dialogs, and modification history tracking.

> [!NOTE]
> For the API signature, confirmation patterns, and mounting of ModuleActionModals, see the [useRecordActions Guide](../hooks/useRecordActions.md).

- **Returns**: `{ selectedRecord, setSelectedRecord, modelName, deleteApiFn, historyApiFn, modelHistoryApiFn, recordLabel, handleView, modelHistoryModal, recordHistoryModal, deleteConfirmModal }`

---

## 4. Standardized page.jsx Registry Boilerplate

> [!TIP]
> For a comprehensive guide on List/Registry page design standards, including table columns, grid alignments, filter sections, and hooks orchestration, check the [List Page Architecture Guide](../architecture/ListPageArchitecture.md).

This boilerplate demonstrates how to integrate all the core hooks and components together.

```jsx
'use client'

import React, { useState, useEffect } from 'react'
import PageAccessGuard from '@/components/PageAccessGuard'
import SmartTableSection from '@/components/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import NotFound from '@/components/NotFound'
import ErrorPage from '@/components/ErrorPage'

import { useModulePermissions } from '@/hooks/useModulePermissions'
import { useModuleUtils } from '@/hooks/useModuleUtils'
import { useModuleFilters } from '@/hooks/useModuleFilters'
import { useFetchList } from '@/hooks/useFetchList'
import { useModal } from '@/hooks/useModalView'

import batchApi from './utils/batchApi'
import BatchFilters from './components/BatchFilters'
import useBatchTableConfig from './hooks/useBatchTableConfig'

import CreateBatchModal from './modals/CreateBatchModal'
import UpdateBatchModal from './modals/UpdateBatchModal'

export default function BatchRegistryPage() {
  const FEATURE_NAME = 'batch'
  const { loading: authLoading, can } = useModulePermissions(FEATURE_NAME)
  
  // 1. Fetch Lookups (utils)
  const utilsConfig = {
    companies: [],
    items: { default: [], deps: [companyId], key: 'items' }
  }
  const {
    initLoading,
    selectedCompany: companyId,
    setSelectedCompany: setCompanyId,
    companies,
    items,
    refetch: refetchUtils
  } = useModuleUtils(batchApi.getUtils, utilsConfig)

  // 2. Manage filters sync
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: setCompanyId,
    filterKeys: ['item_id']
  })

  // 3. Manage Fetching List
  const {
    dataList,
    pagination,
    loading: listLoading,
    apiError,
    fetchList,
  } = useFetchList(batchApi.list)

  useEffect(() => {
    if (companyId) {
      fetchList(companyId, pageSize, pageNo, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchList])

  // Modals state
  const createModal = useModal()
  const updateModal = useModal()
  const [selectedRecord, setSelectedRecord] = useState(null)
  
  // Table columns and actions configuration
  const { columns, actions, searchPlaceholder } = useBatchTableConfig({
    can,
    onEdit: (row) => {
      setSelectedRecord(row)
      updateModal.show()
    },
    onDelete: (row) => {
      setSelectedRecord(row)
      // Trigger delete confirmation modal
    }
  })

  if (apiError?.status === 404) return <NotFound />
  if (apiError?.status === 500) return <ErrorPage />

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <div className="container-fluid py-3">
        <BatchFilters
          companyId={companyId}
          companies={companies}
          items={items}
          activeFilterCount={activeFilterCount}
          onCompanyChange={handleCompanyChange}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          onCreateClick={createModal.show}
          can={can}
        />

        <SmartTableSection
          data={dataList}
          columns={columns}
          actions={actions}
          searchPlaceholder={searchPlaceholder}
          pagination={pagination}
          tableLoading={listLoading || initLoading || authLoading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          company={companyId}
          emptyText="No Batch Records Found."
          selectCompanyText="Select A Company To Load Batch Records."
        />

        <CreateBatchModal
          show={createModal.open}
          onHide={createModal.hide}
          onSuccess={() => fetchList(companyId, pageSize, pageNo, activeFilters)}
          companyId={companyId}
        />

        <UpdateBatchModal
          show={updateModal.open}
          onHide={updateModal.hide}
          record={selectedRecord}
          onSuccess={() => fetchList(companyId, pageSize, pageNo, activeFilters)}
        />
      </div>
    </PageAccessGuard>
  )
}
```

---

## 5. Dropdown Sourcing & Data Binding Guidelines

To prevent performance leaks and ensure form validity:

- **Utils Sourcing**: All dropdown options must be fetched from standard `utils` endpoints (e.g. `/api/inventory-management/batch/utils/`).
- **No List Fetching**: Never call paginated index lists (e.g., `list()` or `fetch()`) to gather options for selector elements. Paginated endpoints return incomplete datasets.
- **First-Company Autofill**: Ensure the first company returned in the `utils` response is auto-selected as default.
- **Cascading Filters**: Design dropdown chaining cleanly. Selecting a company should call `getUtils(companyId)` to gather filtered locations, items, or projects.

---

## 6. UI/UX Design & Layout Consistency Guidelines

### Layout, Margins & Padding (High Density)
To maximize data density and minimize unnecessary screen scrolling:
- **Card Wrapper**: Wrap forms or tables in `<Card className="mb-3 border">` with `<CardHeader className="py-2 border-bottom">`.
- **Card Padding**: Use `<CardBody className="p-3">` (Never use `p-4` or higher).
- **Row Gutters**: Use `<Row className="g-2">` or `<Row className="g-3">` for grid groupings.
- **Filters Row**: Use `<Row className="g-2 align-items-stretch">` inside filters. Columns (`<Col>`) must contain the `.d-flex` class so inputs stretch vertically to matching heights.
- **Details Overview Grid**: Keep metadata grids aligned using:
  ```jsx
  <Row className="gy-3 gx-3">
    <Col xl={3} lg={4} sm={6}>
      <span className="text-muted fs-12 mb-1 d-block">Requisition No</span>
      <span className="text-dark fw-semibold fs-13 font-monospace">REQ-2026-001</span>
    </Col>
  </Row>
  ```

### Table Column Alignment Guidelines
Standardize alignment depending on the type of data displayed in table headers and body columns:
- **Text content** (names, remarks, SKUs, references): **Left-aligned** (default).
- **Numeric counts** (quantities, total item counts, lines): **Center-aligned** (`align: 'center'`).
- **Date columns** (Created At, Deadlines, Expiry Dates): **Center-aligned** (`align: 'center'`).
- **Financial/Amounts** (debits, rate, prices, total cost): **Right-aligned** (`align: 'end'`), styled with a clear `font-monospace` font.
- **Status Badges**: Position the "Status" column immediately before the final action buttons/action columns. Align it in the **center** (`align: 'center'`).

### Link Hover Effect
For clickable ID/No. columns inside lists:
- Set `underlineOnHover: true` in the column configuration object.
- The global style applies standard colors and handles underline decoration on hover automatically.
- Do not add custom classes (such as `cursor-pointer` or `text-primary`) on the inner clickable span if the parent table row handles click actions.

---

## 7. Precision & Decimal Formatting Rules

Maintain financial accuracy using the rounding standard of exactly **3 decimal points** for quantity, rates, and totals:

- **Calculations/Payloads**: Apply ceiling rounding: `Math.ceil(val * 1000) / 1000`.
- **Display Formatting**: Format amounts to precisely 3 decimal digits with locale separation.
- **Standard Helpers**: Import these helpers from `@/utils/numberFormatter`:
  - `ceilTo3Decimals(value)`: Returns number rounded up to 3 decimal places.
  - `formatCeil3Decimals(value)`: Returns formatted locale string with exactly 3 decimals.

---

## 8. Action Confirmations & Access Controls

- **No Native Prompts**: Native `window.confirm()` or `window.alert()` calls are strictly forbidden. They lock UI threads and break design uniformity.
- **ActionConfirmModal**: Always prompt the user prior to critical actions (e.g. deleting, reversing, locking, or submitting document workflows) using:
  ```jsx
  import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

  <ActionConfirmModal
    show={showConfirm}
    onHide={() => setShowConfirm(false)}
    onConfirm={handleConfirmSubmit}
    actionName="Submit"
    variant="success" // warning, danger, success
    icon="solar:check-read-broken"
    message="Are you sure you want to submit this document?"
    submitting={isSubmitting}
  />
  ```
- **Strict RBAC Enforcement (No Hardcoded Permissions)**:
  - **NEVER** hardcode permissions or visibility to `true` (e.g. `visible: true`, `canAuditViewModel={true}`, `canCreate={true}`).
  - **NEVER** use default-to-true fallbacks like `(can?.create ?? true)` or `(can.view || true)`.
  - Every action button, tab, and modal trigger MUST strictly bind to the backend permission returned by `can` from `useModulePermissions` (e.g. `visible: Boolean(can?.update)`, `visible: Boolean(can?.auditView)`). Hardcoding permissions bypasses security roles and allows unauthorized access.
- **Page Guards**: Wrap page entries with `<PageAccessGuard featureName="feature-key" requiredAction="view">`.
- **Tab Access Denied**: For multi-tab forms, do **not** hide unauthorized tab panes. Instead, render `<AccessDeniedView tabName="..." />` inside the `<Tab.Pane>` to inform the developer/user and maintain route-linking integrity.

---

## 9. Iconography & Button Standard Styles

Use unified iconography from the `solar` collection to denote system operations:

| Action | Iconify Icon String |
| :--- | :--- |
| **Add / Create** | `solar:add-circle-broken` |
| **Save / Submit** | `solar:diskette-broken` (Never checkmarks for saves) |
| **Edit / Modify** | `solar:pen-2-broken` |
| **Cancel / Close / Remove**| `solar:close-circle-broken` |
| **Reset / Reload** | `solar:restart-broken` |
| **Audit Trails / History** | `solar:history-broken` |
| **Filter Section Icon** | `solar:filter-broken` |

### Button Variants
- For list actions and detail headers, prefer **soft-style button variants** (e.g., `soft-success`, `soft-primary`, `soft-secondary`, `soft-danger`) to maintain a clean aesthetic.
- Avoid using strong solid buttons (e.g. solid `danger`, solid `success`) inline inside table actions.

### Standardized Reusable Button (`AppButton`)
Developers must always use the custom `AppButton` component (imported from `@/components/AppButton` or `@/components/AppButton` as `Button`) instead of legacy Bootstrap `<Button>` or manual layouts. It automatically handles icon centering, spacing, vertical text alignment, and loading spinners natively.

* **Adding Icons**: Pass the icon string directly to the `icon` prop instead of rendering `<IconifyIcon>` as a child.
  ```jsx
  import AppButton from '@/components/AppButton'

  // Correct ✅
  <AppButton variant="primary" icon="solar:pen-2-broken">Edit</AppButton>

  // Incorrect ❌
  <AppButton variant="primary">
    <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
    <span>Edit</span>
  </AppButton>
  ```
* **Loading / Submitting States**: Pass the loading state boolean to the `loading` prop. When `true`, it automatically disables the button and displays a spinner in place of the icon.
  ```jsx
  // Correct ✅
  <AppButton variant="success" icon="solar:diskette-broken" loading={submitting}>
    Save Changes
  </AppButton>

  // Incorrect ❌
  <AppButton variant="success" disabled={submitting}>
    {submitting ? <Spinner size="sm" /> : <IconifyIcon icon="solar:diskette-broken" />}
    <span>Save Changes</span>
  </AppButton>
  ```

---

## 10. Menu & Navigation Registration

Once the submodule route is finalized, register it in the sidebar menu config located in the app's router/menu navigation store:

```javascript
{
  key: 'batch',
  label: 'Batch',
  url: '/inventory-management/batch',
  parentKey: 'inventory-management',
}
```
Ensure permissions corresponding to the key `'batch'` are mapped to the user profile settings to enable navigation visibility.
