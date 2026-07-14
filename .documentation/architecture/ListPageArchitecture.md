# Standardized List Page Architecture

This document establishes the official project-wide standard for structuring List pages, Registry views, search panels, and paginated data grids across all modules.

> [!NOTE]
> For details on structuring details views, CRUD editing forms, and workflow actions, refer to the [Details Page Architecture](DetailsPageArchitecture.md) guide.

---

## 🏗️ Core Architecture Blueprint

```mermaid
graph TD
    Page[Page Component] --> Guard[PageAccessGuard]
    Guard --> StateGuard[ModuleStateGuard]
    
    StateGuard --> Filters[Filters Component]
    StateGuard --> Table[SmartTableSection / GroupedSmartTableSection]
    StateGuard --> Modals[Create / Update Modals]
    StateGuard --> ActionModals[ModuleActionModals]
    
    Page -.-> Permissions[useModulePermissions]
    Page -.-> ActionsHook[useRecordActions]
    Page -.-> FetchHook[useFetchList]
    
    subgraph Pattern A: Flat Filters
        Page -.-> Utils[useModuleUtils]
        Page -.-> FiltersHook[useModuleFilters]
    end
    
    subgraph Pattern B: Cascading Filters
        Page -.-> CompanyHook[useCompanyFilter]
        Page -.-> DropdownsHook[useDependencyDropdowns]
    end
```

### Hook Orchestration Flow

Every standard list page coordinates global hooks to handle permissions, dropdown options, filter URL sync, API list fetching, and row-level/model-level record actions. There are two primary patterns:

#### Pattern A: Flat / Independent Filters
Best suited for pages with simple, flat filters (e.g. Status, active flag) that do not depend on each other and do not require server-side lazy pagination/searching inside the dropdown.
1. **`useModulePermissions`**: Resolves camelCase permission flags (e.g., `can.view`, `can.create`, `can.delete`).
2. **`useModuleUtils`**: Fetches flat lookup lists (requires company scope). See the [Module Utilities Architecture Guide](ModuleUtilsArchitecture.md) for details.
3. **`useModuleFilters`**: Bidirectionally synchronizes page filters with URL query parameters.
4. **`useFetchList`**: Handles paginated API list loading, data mapping, and error states.
5. **`useRecordActions`**: Centralizes navigation to details pages, deletion confirmations, and history modals.

#### Pattern B: Cascading / Dependent Filters (Modern standard)
Required for pages with cascading dropdown fields (e.g. Company → Location → Manager) or dropdowns requiring server-side typing search and infinite load-more pagination.
1. **`useModulePermissions`**: Resolves permission flags.
2. **`useCompanyFilter`**: Manages the root company selection context and URL company query synchronization.
3. **`useDependencyDropdowns`**: Combines cascading lookup fetching, URL param synchronization, search debouncing, and recursive dependent dropdown clearing in a single declarative hook.
4. **`useFetchList`**: Handles paginated API list loading (configured with values from the dropdowns hook).
5. **`useRecordActions`**: Centralizes navigation, deletion, and history modals.

---

## 🚦 Integration Scaffolding Boilerplate

This standard implementation demonstrates how hooks, UI components, and action modals connect:

```jsx
'use client'

import { useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'

// Module-Specific API, Components, and Table Config
import { itemCategoryApi } from './utils/itemCategoryApi'
import ItemCategoryFilters from './components/ItemCategoryFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useItemCategoryTableConfig } from './hooks/useItemCategoryTableConfig'
import CreateCategoryModal from './modals/CreateCategoryModal'

export default function ItemCategoryPage() {
  const FEATURE_NAME = 'item-category'
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)
  const [company, setCompany] = useState('')

  // 1. Fetch Lookups (Utils) with Chained Dependencies
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
    item_categories: parentCategoryOptions = [],
    valuation_method: valuationMethodOptions = {},
  } = useModuleUtils(
    itemCategoryApi.getUtils,
    {
      companies: [],
      item_categories: { default: [], deps: [company] },
      valuation_method: { default: {}, deps: [company] },
    },
    { companyId: company, setCompanyId: setCompany }
  )

  // 2. Sync Filters and Pagination with URL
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
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['parent_id', 'valuation_method', 'is_active'],
  })

  // 3. Fetch Paginated List
  const {
    dataList: categories,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchCategories,
  } = useFetchList(itemCategoryApi.list, {
    errorMessage: 'Failed to fetch item categories.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchCategories(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchCategories, initLoading])

  // Modals & Row Actions Setup
  const createModal = useModal()
  const recordActions = useRecordActions({
    modelName: 'Item Category',
    basePath: '/inventory-management/item-category',
    selectedCompany: company,
    deleteApiFn: itemCategoryApi.delete,
    historyApiFn: itemCategoryApi.getHistory,
    modelHistoryApiFn: itemCategoryApi.getModelHistory,
    onDeleteSuccess: () => {
      refetchUtils()
      fetchCategories(company, pageNo, pageSize, activeFilters)
    },
  })

  // Table columns & row action configurations hook
  const { columns, actions, searchPlaceholder } = useItemCategoryTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  // Memoized standardized dropdown options
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const parentOptions = useOpt(parentCategoryOptions, 'id', 'name')
  const valuationOptions = useOpt(valuationMethodOptions)

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Item Category"
      >
        <PageTitle title="Item Category" />
        <Row>
          <Col xl={12}>
            <ItemCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              parentCategoryOptions={parentOptions}
              valuationMethodOptions={valuationOptions}
              filters={activeFilters}
              activeFilterCount={activeFilterCount}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              data={categories}
              columns={columns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={recordActions.handleView}
              emptyText="No Item Categories Found."
              selectCompanyText="Select A Company To Load Item Categories."
            />
          </Col>
        </Row>

        <CreateCategoryModal
          show={createModal.open}
          onHide={createModal.hide}
          company={company}
          parentCategoryOptions={parentOptions}
          valuationMethodOptions={valuationOptions}
          onSuccess={() => fetchCategories(company, pageNo, pageSize, activeFilters)}
        />

        {/* Global Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
```

---

## 🚦 Cascading Dropdowns Integration Boilerplate (Pattern B)

This pattern demonstrates how to integrate cascading dropdown filters using `useCompanyFilter` and `useDependencyDropdowns`:

### 1. Main Page Orchestrator (`page.jsx`)
```jsx
'use client'

import React, { useState, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Module-Specific API, Components, and Table Config
import { projectApi } from './utils/projectApi'
import ProjectFilters from './components/ProjectFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useProjectTableConfig } from './hooks/useProjectTableConfig'
import ProjectCreateModal from './components/ProjectCreateModal'
import { showToast } from '@/utils/toast'

export default function ProjectPage() {
  const FEATURE_NAME = 'project'
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)

  // 1. Declare the dependency schema statically
  const dropdownFieldsConfig = useMemo(() => ({
    location: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      searchParam: 'location_search',
      pageParam: 'location_page',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'location_name',
    },
    employee: {
      dependsOn: 'location',
      apiKey: 'employee',
      queryParamKey: 'manager_id',
      responseKey: 'employees',
      searchParam: 'employee_search',
      pageParam: 'employees_page',
      label: 'Manager',
      valueKey: 'employee_id',
      labelKey: (e) => e.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e.employee_id,
    },
  }), [])

  // 2. Fetch companies list & manage active company selection context
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(() => projectApi.getUtils({ static: 'true' }).then((r) => r.companies || []))

  // 3. Setup cascading dropdown filters & standard URL sync
  const {
    appliedFilters,
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    patchUrl,
  } = useDependencyDropdowns(projectApi.getUtils, {
    company: { value: company, queryParamKey: 'company_id' },
    location: dropdownFieldsConfig.location,
    employee: dropdownFieldsConfig.employee,
  }, {
    defaultPageSize: 20,
  })

  // 4. Fetch Paginated List
  const {
    dataList: projects,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchProjects,
  } = useFetchList(projectApi.get, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: {
      location_id: activeFilters.location_id || undefined,
      manager_id: activeFilters.manager_id || undefined,
      search: activeFilters.search || undefined,
    },
    passAsObject: true,
    autoFetch: !initLoading,
    errorMessage: 'Failed to fetch projects.',
  })

  // Modals & Row Actions Setup
  const projectModal = useModal()
  const [submitting, setSubmitting] = useState(false)
  const recordActions = useRecordActions({
    modelName: 'Project',
    basePath: '/project-management/project',
    selectedCompany: company,
    deleteApiFn: projectApi.delete,
    historyApiFn: projectApi.getHistory,
    modelHistoryApiFn: projectApi.getHistory,
    onDeleteSuccess: () => fetchProjects(company, pageNo, pageSize, activeFilters),
  })

  const { columns, actions } = useProjectTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Project Management"
        title="Project"
      >
        <PageTitle title="Projects" />
        <Row>
          <Col xl={12}>
            <ProjectFilters
              companyOptions={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleClearFilters}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              canCreate={can.create}
              onCreateProject={projectModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              data={projects}
              columns={columns}
              actions={actions}
              searchPlaceholder="Search projects..."
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={recordActions.handleView}
            />
          </Col>
        </Row>

        <ProjectCreateModal
          show={projectModal.open}
          onHide={projectModal.hide}
          companyId={company}
          onSuccess={() => fetchProjects(company, pageNo, pageSize, activeFilters)}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
```

### 2. Presentational Filters Component (`ProjectFilters.jsx`)
```jsx
import React from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

export default function ProjectFilters({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  onFilterChange,
  onResetFilters,
  activeFilterCount = 0,
  appliedFilters = [],
  canCreate = false,
  onCreateProject,
  canAuditViewModel = false,
  onOpenHistory,
}) {
  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => onFilterChange(key, '')}
    >
      <Row className="align-items-end g-2">
        <Col xs={12} md={3}>
          <UniversalSearchableDropdown
            label="Company"
            required
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company..."
            showIcon={false}
            isClearable={false}
            valueKey="id"
            labelKey="company_name"
          />
        </Col>

        {fields.map((field) => (
          <Col xs={12} md={3} key={field.queryParamKey}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options}
              fetchOptions={field.fetchOptions}
              value={field.value}
              onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
              placeholder={field.placeholder}
              showIcon={false}
              disabled={field.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
            />
          </Col>
        ))}
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreateProject}
            createDisabled={!company}
            showReset={true}
            onReset={onResetFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}
```

---

## 🔍 Filters Panel Architecture (`*Filters.jsx`)

To preserve data density and ensure standard visual alignment across the entire ERP, Filter panels must adhere to the high-density grid design system:

```javascript
import React from 'react'
import { Card, CardHeader, CardBody, Row, Col, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/AppButton'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
```

### 1. Header Structure & Active Badge
The header displays a title, a filter icon, and a badge listing the count of active filtering criteria (excluding the root `company` scope):
```jsx
<Card className="mb-3 border">
  <CardHeader className="py-2 border-bottom bg-transparent">
    <div className="d-flex justify-content-between align-items-center">
      <span className="fw-semibold d-flex align-items-center gap-2 text-dark fs-13">
        <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
        Filters
        {activeFilterCount > 0 && (
          <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
            {activeFilterCount}
          </Badge>
        )}
      </span>
    </div>
  </CardHeader>
```

### 2. High-Density Form Controls Grid
* Use `<CardBody className="py-2">` to maintain visually compact margins.
* Always group controls in a `<Row className="g-2 align-items-stretch">` so inputs stretch to matching visual heights.
* Use `.d-flex` on filter wrapping `<Col>` columns to prevent height differences between dropdown wrappers and native date/text inputs.
* Target layout spacing: `Col xs={12} sm={6} md={3} lg={...}` matching density goals.
* **Dropdown Selection**: Always wrap selectors inside the global `<UniversalSearchableDropdown>` component.

### 3. Filters Actions Block
* Placed at the bottom inside the body within a separate row: `<Row className="mt-2">`.
* Align actions to the right: `<Col xs={12} className="d-flex justify-content-end gap-2 pb-1">`.
* Buttons must have `size="sm"` and height of `38` to align flush with form inputs.
* Button order, iconography, and soft-styling colors:
  1. **Audit History** (leftmost): Gated by `canAuditViewModel`. Variant: `soft-secondary` | Icon: `solar:history-broken`.
  2. **Reset/Clear Filters**: Variant: `outline-secondary` | Icon: `solar:restart-broken`.
  3. **Create/New Document** (rightmost): Gated by `canCreate`. Variant: `soft-primary` | Icon: `solar:add-circle-broken`.

---

## 📊 Standard & Grouped Data Grids

### 1. Standard Registry Layout (`SmartTableSection`)
The `SmartTableSection` component standardizes list layouts, table controls, paginated bars, and search inputs:

* **No Custom Tables**: Standard lists must not create custom table components. Standard tables must call `<SmartTableSection>` directly.
* **Inline Search**: Placed on the right of the action card header. Uses `<TableSearch>` component, which automatically handles debounced text inputs (e.g. 450ms query delay) and is disabled until `company` is selected.
* **Row Navigation**: Row click maps directly to `onRowClick={recordActions.handleView}` which triggers details navigation automatically.

#### Component Props API
```javascript
<SmartTableSection
  data={dataList}               // Array of data records
  columns={columns}             // Column structure configurations
  actions={actions}             // Row actions list (Dropdown menu)
  searchPlaceholder="Search..." // Placeholder text inside search bar
  pagination={pagination}       // Paginated API response object {currentPage, totalPage, totalRecords}
  tableLoading={loading}        // Table loading spinner boolean
  searchText={searchText}       // Real-time search query state
  onSearchChange={setSearchText}// Setter for search text state
  pageSize={pageSize}           // Items per page parameter
  onPageSizeChange={onPageSize} // Page size change callback (resets page parameter to 1)
  onPageChange={onPageChange}   // Page change callback
  company={companyId}           // Root company context value (required to display rows)
  onRowClick={onRowClick}       // Row action navigation handler
  emptyText="No Records Found"  // Text for empty tables
  selectCompanyText="Select..." // Text before company context is supplied
  showSerial={true}             // Generates sequential serial numbers at the first column
/>
```

### 2. Grouped Layout Grid (`GroupedSmartTableSection`)
For registry views displaying items categorized by specific group structures (e.g. Budget Items, BOQ Items) containing collapsible row groupings, developers must use `<GroupedSmartTableSection>`.

#### Component Props API
```javascript
<GroupedSmartTableSection
  sections={groupedData}        // Grouped records object (e.g., { category_key: { categories: [...] } })
  renderSectionTable={renderFn} // Custom render function to output individual sub-tables
  labelMap={labelMapping}       // Mapping dictionary for headers (e.g. { CAPEX: 'Capital Expenditure' })
  pagination={pagination}       // Standard pagination object
  tableLoading={tableLoading}   // Loading state trigger
  searchText={searchText}       // Search filter query string
  onSearchChange={setSearch}    // Search input change callback
  pageSize={pageSize}           // Paginated page limits
  onPageSizeChange={onPageSize} // Callback for page size limits
  onPageChange={onPageChange}   // Callback for page index changes
  company={companyId}           // Root company scope
  emptyText="No items..."       // Standard empty message
  selectCompanyText="Select..." // Empty message fallback
  pageTotalComponent={Totals}   // Custom summation card component rendered below section list
/>
```

---

## 🛠️ Table Configuration Standards (`use*TableConfig.js`)

A submodule's table structure is defined inside a localized hook file returning `columns`, `actions`, and `searchPlaceholder`.

### 1. Column Alignment Rules
Developers must match column cell alignment based on data type rules to guarantee a balanced table:

| Data Type | Alignment Style | Config Parameter | CSS Font style |
| :--- | :--- | :--- | :--- |
| **Text Data** (Name, Remarks, SKU, ID, Code) | **Left-Aligned** | *(default)* | standard |
| **Numeric Count** (Qty, Item Count, Line Count) | **Center-Aligned** | `align: 'center'` | `font-monospace` |
| **Dates** (Created At, Expected Delivery) | **Center-Aligned** | `align: 'center'` | standard |
| **Financial Values** (Rates, Prices, Total Cost) | **Right-Aligned** | `align: 'end'` | `font-monospace` |
| **Status Badges** (Active/Draft/Approved) | **Center-Aligned** | `align: 'center'` | standard (*placed leftmost of actions*) |

### 2. Row Hover Underline Style
Clickable identifier columns (e.g., Code, Name, Requisition No.) must apply standard hover styling. 
* Add `underlineOnHover: true` directly to the column configuration object.
* Do **not** inject manual styling, pointer cursors, or text colors (e.g. `.text-primary` or `cursor-pointer`) to individual cell contents if the parent row handles details navigation.

### 3. Soft-Styled Row Actions
System row actions in the dropdown must utilize soft background variant colors matching the styling theme. 
* Avoid solid background colors. Use soft variants (`soft-info`, `soft-danger`, `soft-secondary`).
* Guard row history menu actions using `can.auditView` permissions and row deletes using `can.delete`.

#### Configuration Hook Example:
```javascript
import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useItemCategoryTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Category Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="fw-semibold text-dark fs-13">{value || '—'}</div>
        ),
      },
      {
        key: 'code',
        label: 'Category Code',
        width: 120,
        render: (value) => (
          <div className="fw-semibold font-monospace text-dark fs-13">{value || '—'}</div>
        ),
      },
      {
        key: 'category_priority',
        label: 'Priority',
        align: 'center',
        width: 70,
        render: (value) => (
          <Badge bg="light" className="text-dark border rounded-pill font-monospace fs-12">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 80,
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.delete, can.auditView, onView, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by category name...' }
}
```

---

## 💬 Toast Notifications Standards

To ensure a seamless and non-intrusive feedback flow across all registry views and forms:

* **No Inline Error Alerts**: Avoid using static `<Alert variant="danger">` or `<Alert variant="info">` elements inside modal dialogues or registry pages for rendering form validations or API errors.
* **Global Toast Utility**: Use the global `showToast` utility imported from `@/utils/toast` for all user feedback.
* **API/Form Submission Failures**: Catch API response errors in the submit action `catch` block and toast the message immediately:
  ```javascript
  try {
    await api.submit(data)
    showToast('Record saved successfully.', 'success')
  } catch (err) {
    showToast(err.message || 'Failed to save record.', 'danger')
  }
  ```
* **Local Modal Validations**: Local constraint validation checks that block submission must also trigger standard danger toasts using `showToast(errorMessage, 'danger')` instead of displaying inline alert banners.
