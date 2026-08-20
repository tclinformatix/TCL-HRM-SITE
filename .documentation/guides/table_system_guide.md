# Nexora ERP - Table System Developer Guide

This guide explains the architecture, components, and hooks that make up the unified, high-density table system in Nexora ERP. 

By adhering to this pattern, you ensure consistent design aesthetics, automatic permission checking, seamless search and pagination, and optimal performance across all list registries in the application.

---

## 1. System Architecture

The table system follows a clean separation of concerns between state management, layout configuration, and stateless UI rendering:

```mermaid
graph TD
    Page[Page Component<br/>e.g., page.jsx] -->|1. Setup handlers & fetch data| Page
    Page -->|2. Pass handlers| ConfigHook[Table Config Hook<br/>e.g., useEntityTableConfig.js]
    ConfigHook -->|3. Return columns & actions| Page
    Page -->|4. Render with columns & actions| SmartTable[SmartTableSection<br/>SmartTableSection.jsx]
    SmartTable -->|5. Render search & pagination| SmartTable
    SmartTable -->|6. Delegate core grid rendering| TableView[TableView<br/>TableView.jsx]
    TableView -->|7. Render rows, badges & actions| TableView
```

1. **Table Config Hook (`use*TableConfig.js`)**: Encapsulates column metadata, cell rendering rules, and row-level action definitions.
2. **Smart Table Section (`SmartTableSection.jsx`)**: The high-level page container. Integrates the table with a panel card layout, page headers, debounced search, active company validation, and pagination.
3. **Table View (`TableView.jsx`)**: The low-level, pure stateless table component that renders the actual DOM table elements, serial numbers, checkboxes, and row actions.

---

## 2. The Table Config Hook Pattern

Instead of defining column arrays and action layouts inline inside page components, you must encapsulate them in a dedicated custom hook. This makes configurations reusable, easy to maintain, and separates presentation metadata from business logic.

### File Location
Config hooks should live in a `hooks/` directory next to the page or feature that uses them:
`src/app/(admin)/[module]/[feature]/hooks/use[Entity]TableConfig.js`

### Implementation Example

```javascript
import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useVoucherTypeTableConfig = ({
  selectedCompany,
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  // Columns definition memoized to prevent unnecessary re-renders
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        copyable: true,
        render: (value) => <span className="font-monospace text-secondary">{value || '—'}</span>,
      },
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-semibold text-dark">{value || '—'}</span>,
      },
      {
        key: 'category',
        label: 'Type',
        align: 'center',
        render: (value, record) => (
          <Badge
            bg="primary"
            className="bg-opacity-10 text-primary fw-semibold"
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation()
              window.open(`/accounting/voucher-management?company=${selectedCompany}&journal_id=${record.id}`, '_blank')
            }}
          >
            {value}
          </Badge>
        ),
      },
      {
        key: 'default_currency_name',
        label: 'Currency',
        align: 'center',
      },
    ],
    [selectedCompany]
  )

  // Row-level action definitions mapped to callback handlers
  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'edit',
        onClick: onEdit,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}
```

### Column Configuration Details (`columns`)
Each column definition object can configure the following properties:

| Key | Type | Description |
| :--- | :--- | :--- |
| `key` | `string` | The object key path to pull data from the row record. |
| `label` | `string` | The header label display text. |
| `width` | `string \| number` | Custom CSS width (e.g. `'120px'`, `80`). |
| `align` | `'start' \| 'center' \| 'end'` | Text alignment of both header and body cell. Defaults to `'start'`. |
| `whiteSpace` | `string` | CSS white-space rule for body cells (defaults to `'nowrap'`). |
| `headerWhiteSpace`| `string` | Set to `'normal'` to allow header text to wrap onto two lines instead of stretching columns. |
| `copyable` | `boolean` | When true, renders a copy button next to the cell value. |
| `underlineOnHover` | `boolean` | When true, underlines this text when the table row is hovered. |
| `render` | `Function` | Custom cell renderer: `(value, record) => ReactNode`. |

### Action Configuration Details (`actions`)
Row action definitions support the following fields:

| Key | Type | Description |
| :--- | :--- | :--- |
| `key` | `string` | The action key. Standard keys (`view`, `edit`, `delete`, `history`, `submit`, `resolve`, `close`, `clone`) automatically receive icons, styling variants, and titles. |
| `onClick` | `Function` | Callback fired on button click: `(record) => void`. |
| `label` | `string` | Custom action label (overrides default). |
| `icon` | `string` | Custom icon string (e.g., `'solar:home-broken'`). |
| `variant` | `string` | Custom button variant (e.g., `'soft-primary'`, `'light'`). |
| `title` | `string \| Function` | Tooltip text or function: `(record) => string`. |
| `visible` | `boolean \| Function` | Global toggle or callback: `(record) => boolean`. If false, does not render at all. |
| `visibleWhen` | `Function` | Per-row conditional gate: `(record) => boolean`. Renders only if returns true. |
| `disabled` | `boolean \| Function` | Disables the button: `boolean` or `(record) => boolean`. |
| `loading` | `boolean \| Function` | Shows spinner on button: `boolean` or `(record) => boolean`. |
| `isNavigation` | `boolean` | Defaults to true. If true and the action is navigation-like (`view`), triggers row-level loading indicators while resolving. |

### Controlling Action Loading States (Navigation vs Modal/Inline Actions)

By default, the `view` action is considered a navigation-like action that redirects the user to a separate details page.
* **Navigation-like actions** (`isNavigation: true` / default for `key: 'view'`): Automatically displays a loading indicator on the row/action during navigation. They include an automatic 3-second safety timeout in case the page is slower to transition or unmount.
* **Modal / Inline actions** (`isNavigation: false`): Necessary when the button triggers a modal, side panel, or an inline request.

When `isNavigation: false` is configured:

1. **Automatic Promise-based Loading**: If your `onClick` handler returns a `Promise` (e.g., an `async` function calling an API), the button automatically spins until the promise resolves or rejects:
   ```javascript
   {
     key: 'view',
     isNavigation: false,
     onClick: async (record) => {
       await fetchDetailsAndOpenModal(record.id); // Loader spins during the request
     }
   }
   ```

2. **Controlled Loading (Explicit state)**: You can wire the `loading` property to custom state from your page component:
   ```javascript
   {
     key: 'view',
     isNavigation: false,
     onClick: onView,
     loading: (record) => record.id === loadingId // Spins only for the specific row
   }
   ```

---


## 3. TableView (`TableView.jsx`)

`TableView` is a pure, stateless, low-level wrapper component around the HTML table interface. It handles raw rendering, style application, cell decorations, and standard action layout flow.

### Key Internal Behaviors

1. **Standard Action Sorting Order**:
   Regardless of the order actions are listed in the hook, `TableView` enforces a canonical rendering order. This guarantees design consistency across all lists in the application.
   - **Order**: `[Utility / Neutral (view, edit, clone)]` ➔ `[Negative / Audit (delete, history)]` ➔ `[Forward / Positive (acknowledge, resolve, submit, close)]`
2. **Permission Gating via `can`**:
   If a `can` permission object (returned by `useModulePermissions`) is passed, `TableView` automatically checks the corresponding permission keys before showing action buttons:
   - `'edit'` maps to `can.update`
   - `'delete'` maps to `can.delete`
   - `'history'` maps to `can.auditView` or `can.auditViewModel`
   - `'view'` maps to `can.view`
   - `'submit'` maps to `can.submit`
3. **Automatic Badges**:
   Columns ending in `'status'`, `'status_display'`, `'is_active'`, `'active'`, or `'is_current'` automatically render formatted status labels using the `<StatusBadge />` component if no custom `render` is provided.

### Component Props API

```javascript
import TableView from '@/components/table/TableView'
```

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `data` | `Array<Object>` | `[]` | The array of records to render. |
| `columns` | `Array<Object>` | `[]` | List of column structure declarations. |
| `actions` | `Array<Object>` | `[]` | Row action configurations. |
| `loading` | `boolean` | `false` | Shows a full-table loading spinner. |
| `emptyText` | `string` | `'No records found.'` | Displayed when `data` is empty. |
| `emptyAction` | `Object` | `null` | Optional button configuration `{ onClick, label, icon, variant }` shown when empty. |
| `striped` | `boolean` | `false` | Apply Bootstrap's table striping. |
| `bordered` | `boolean` | `true` | Apply borders to the grid. |
| `onRowClick` | `Function` | `null` | Fired when a row is clicked (excluding action buttons/dropdowns/links). |
| `rowLoading` | `Function \| boolean \| any`| `null` | Evaluates if a specific row is loading (renders spinner next to serial number). |
| `showSerial` | `boolean` | `true` | Renders sequence/serial number `#` column. |
| `srStartsFrom` | `number` | `0` | Offset value for serial numbers (used with pagination). |
| `rowClassName` | `Function \| string` | `null` | Custom classes applied to rows: `(record) => string`. |
| `underlineColumn` | `string` | `''` | Key of the column to highlight/underline on row hover. |
| `can` | `Object` | `null` | Module permissions context to gate action buttons. |
| `footerCells` | `Array<Object>` | `null` | Configuration array for rendering a sum/average `<tfoot>` row. |

---

## 4. Smart Table Section (`SmartTableSection.jsx`)

`SmartTableSection` is the high-level layout container that wraps `TableView` in a Card shell. It adds search inputs, filters, action triggers, titles, and pagination controls.

### Key Features

1. **Routing Title Inference**:
   If no `title` or `label` is provided, the component scans the active path (`usePathname`) and matches it against `MENU_ITEMS` or falls back to segment parsing to automatically render a clean header title (e.g. `/accounting/voucher-type-management` automatically infers `"Voucher Types List"`).
2. **Active Context Search Guard**:
   If `company` is falsy, the component hides standard controls and prompts the user to select a company first (customizable using `selectCompanyText`).
3. **Collapsible Table Layout**:
   If `collapsible` is true, the entire grid panel can expand/collapse by clicking the title section.

### Component Props API

```javascript
import SmartTableSection from '@/components/table/SmartTableSection'
```

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `company` | `string` | `''` | Active company ID string. |
| `data` | `Array<Object>` | `[]` | Core record rows. |
| `columns` | `Array<Object>` | `[]` | Header/cell layout rules. |
| `actions` | `Array<Object>` | `[]` | Row action callbacks. |
| `tableLoading` | `boolean` | `false` | Toggles table loading state. |
| `pagination` | `Object` | `null` | Pagination stats: `{ currentPage, totalPage, totalRecords }`. |
| `pageSize` | `number` | `20` | Current rows-per-page. |
| `searchText` | `string` | `''` | Active query filter value. |
| `onSearchChange` | `Function` | `null` | Callback for filter search input. |
| `onPageChange` | `Function` | `null` | Callback when page is switched. Defaults to patching URL query. |
| `onPageSizeChange`| `Function` | `null` | Callback when page size changes. Defaults to patching URL query. |
| `onRowClick` | `Function` | `null` | Click handler for table rows. |
| `rowClassName` | `string` | `'entity-list-row'`| Default style classes applied to body rows. |
| `selectCompanyText`| `string` | `'Select a company...'`| Prompt string when company context is missing. |
| `emptyText` | `string` | `'No records found.'` | Text shown when no data is loaded. |
| `title` / `label` | `string` | `''` | Title string. If omitted, parsed automatically from route. |
| `titleIcon` | `string` | `''` | Header Iconify icon key. |
| `headerActions` | `ReactNode` | `null` | Triggers (like primary buttons, export tools) placed on the top-right card header. |
| `searchActions` | `ReactNode` | `null` | Custom controls rendered next to the search input. |
| `bulkActionsSection`| `ReactNode` | `null` | Section for bulk operations (like select edit/delete) next to the title. |
| `collapsible` | `boolean` | `false` | Activates panel collapse toggle. |
| `defaultCollapsed` | `boolean` | `true` | Collapsed state at initial mount. |
| `can` | `Object` | `null` | Permissions object to gate row-level operations. |

---

## 5. Implementation Walkthrough

Follow these steps to wire a new list registry using the table system:

### Step 1: Define the Config Hook

Create a configuration hook describing columns and actions:

`src/app/(admin)/project-management/project-types/hooks/useProjectTypeTableConfig.js`
```javascript
import React, { useMemo } from 'react'

export const useProjectTypeTableConfig = ({ onView, onEdit, onDelete }) => {
  const columns = useMemo(() => [
    { key: 'code', label: 'Code', copyable: true },
    { key: 'name', label: 'Name', underlineOnHover: true },
    { key: 'description', label: 'Description', whiteSpace: 'normal' },
  ], [])

  const actions = useMemo(() => [
    { key: 'view', onClick: onView },
    { key: 'edit', onClick: onEdit },
    { key: 'delete', onClick: onDelete },
  ], [onView, onEdit, onDelete])

  return { columns, actions }
}
```

### Step 2: Set Up Parent Page and Render `SmartTableSection`

Instantiate pagination, fetch logic, filter hooks, and bind them with `SmartTableSection`:

`src/app/(admin)/project-management/project-types/page.jsx`
```jsx
'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import SmartTableSection from '@/components/table/SmartTableSection'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useProjectTypeTableConfig } from './hooks/useProjectTypeTableConfig'

const FEATURE_NAME = 'project-type-management'

export default function ProjectTypesPage() {
  const router = useRouter()
  const [company, setCompany] = useState('1') // Active company ID

  // 1. Fetch permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete'
  ])

  // 2. Setup standard search & filters
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    defaultPageSize: 20,
  })

  // 3. Setup list fetch hook (mock fetch function shown)
  const fetchProjectTypes = useCallback(async (companyId, size, pageNum, filters) => {
    // Call your actual API endpoint here
    return { results: [], count: 0 } 
  }, [])

  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList
  } = useFetchList(fetchProjectTypes)

  useEffect(() => {
    if (company) {
      fetchList(company, pageNo, pageSize, { ...activeFilters, search: searchText })
    }
  }, [company, pageNo, pageSize, activeFilters, searchText, fetchList])

  // 4. Retrieve Columns and Actions using the config hook
  const { columns, actions } = useProjectTypeTableConfig({
    onView: (record) => router.push(`/project-management/project-types/${record.id}`),
    onEdit: (record) => console.log('Edit clicked', record),
    onDelete: (record) => console.log('Delete clicked', record),
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        title="Project Types"
      >
        <PageTitle title="Project Types" />

        <SmartTableSection
          title="All Project Types"
          titleIcon="solar:case-minimalistic-broken"
          company={company}
          data={dataList}
          recordCount={pagination?.totalRecords}
          columns={columns}
          actions={actions}
          can={can}
          pagination={pagination}
          tableLoading={tableLoading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          
          // Header action buttons (e.g. Create Button)
          headerActions={
            can.create && (
              <AppButton
                variant="soft-success"
                icon="solar:add-circle-broken"
                onClick={() => console.log('Create Clicked')}
              >
                Create Type
              </AppButton>
            )
          }
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
```
