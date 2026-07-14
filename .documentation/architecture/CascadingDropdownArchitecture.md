# Declarative Cascading Dropdown Architecture (`useDependencyDropdowns`)

This document establishes the official project-wide standard for implementing dependent (cascading) filter dropdowns with automatic state cleanup, dynamic UI rendering, and pagination support.

---

## 🏗️ Core Architecture Blueprint

The cascading filter system separates configuration (schema) from the presentation (UI component). By utilizing the global `useDependencyDropdowns` hook, the page orchestrator defines dependencies as a schema, while the UI component maps dynamically over derived configuration props.

```mermaid
graph TD
    Page[Page Component - orchestrator] --> Schema[Centralized dropdownFields Schema]
    Page --> Hook[useDependencyDropdowns Hook]
    
    Hook --> Fetch[Mount/Dependency Fetcher]
    Hook --> Fields[Dynamic computed fields Array]
    
    Page --> UI[Dumb Filters Component]
    Fields --> UI
    
    UI --> RenderLoop[fields.map Loop]
    RenderLoop --> Dropdown[UniversalSearchableDropdown]
```

---

## 🚦 Hook Signature & Configuration Reference

```javascript
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const {
  options,
  fetchers,
  loading,
  appliedFilters,
  getDependentKeysToClear,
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
} = useDependencyDropdowns(fetchUtilsFn, schemaConfig, options)
```

### 1. The Schema Config Configuration

The `schemaConfig` is an object where each key represents a dropdown field name. It configures the dependencies, query strings, and payload mappings:

```javascript
const dropdownFields = {
  location: {
    apiKey: 'location',                // API query parameter to trigger fetch
    queryParamKey: 'location_id',      // URL state query parameter key
    label: 'Location',                 // Dropdown label in UI
    valueKey: 'id',                    // Field inside API response to use as value
    labelKey: 'location_name',         // Field inside API response to use as label
  },
  employee: {
    dependsOn: 'location',             // Parent field key this dropdown depends on
    apiKey: 'employee',
    queryParamKey: 'manager_id',
    responseKey: 'employees',          // Plural/nested object key inside API response
    searchParam: 'employee_search',    // API query key for user search
    pageParam: 'employee_page',        // API query key for page index
    label: 'Manager',
    valueKey: 'employee_id',
    labelKey: (item) => `${item.employee_full_name} (${item.employee_id})`,
  }
}
```

#### Field Options Reference
* **`dependsOn`** (string, optional): The configuration key of the parent dropdown. If the parent value is falsy, this dropdown will be disabled and cleared automatically.
* **`apiKey`** (string): The boolean flag sent to the utils API to request this list (e.g. `location=true`).
* **`queryParamKey`** (string): The parameter key mapped in URL state.
* **`responseKey`** (string, optional): Plural wrapper key in the JSON payload (defaults to `apiKey`).
* **`searchParam`** (string, optional): API query key for user search inputs.
* **`pageParam`** (string, optional): API query key for lazy-loaded page indices.
* **`valueKey`** (string): The property in API items used as dropdown option values.
* **`labelKey`** (string | Function): The property or mapping callback used as dropdown option display labels.

---

### 2. Return Values

* **`options`** (object): Map of options arrays for each field.
* **`fetchers`** (object): Map of search/page fetcher functions for each field.
* **`loading`** (boolean): True while dropdown fetching is in-flight.
* **`appliedFilters`** (Array<{key, label, value}>): Pre-computed list of active filter badges with resolved display labels.
* **`getDependentKeysToClear(changedKey)`** (Function): Traverses the dependency tree recursively to return all descendant keys that must be reset when a parent key changes.
* **`fields`** (Array): Pre-computed array of dropdown field properties, directly consumable by `<UniversalSearchableDropdown />`.
* **`handleFilterChange(key, value)`** (Function): Updates URL query string and clears dependent keys recursively.
* **`handleClearFilters()`** (Function): Clears all filters except company context.
* **`searchText`** (string): Real-time search query string synced with URL query.
* **`setSearchText`** (Function): Setter for `searchText`.
* **`pageNo`** (number): Selected page number.
* **`pageSize`** (number): Selected page size.
* **`activeFilters`** (object): Map of all query parameters currently active.
* **`activeFilterCount`** (number): Count of active filters (excluding company).
* **`patchUrl`** (Function): Updates URL query string.

#### Pre-computed Field Properties
Each element in the `fields` array contains:
```javascript
{
  queryParamKey,    // URL parameter key
  label,            // Dropdown label
  value,            // Current selected value
  options,          // Mapped {value, label} options array
  fetchOptions,     // Server search/load fetcher function
  disabled,         // Boolean disabled state
  placeholder,      // Text placeholder
  hasMore,          // Boolean representing if a next page exists on server
  nextUrl,          // Backend-provided next page URL string (optional)
}
```

---

## 💎 Concrete Integration Patterns

### 1. Parent Page Orchestrator (`page.jsx`)

The parent page tracks company using `useCompanyFilter`, hook state, and URL filter synchronization. It passes `fields` to the UI filters component and handles updates via a recursive clearing handler:

```jsx
'use client'

import React, { useMemo } from 'react'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useFetchList from '@/hooks/useFetchList'
import projectApi from './utils/projectApi'
import ProjectFilters from './components/ProjectFilters'

const dropdownFields = {
  location: {
    dependsOn: 'company',
    apiKey: 'location',
    queryParamKey: 'location_id',
    label: 'Location',
    valueKey: 'id',
    labelKey: 'location_name',
  },
  project_type: {
    dependsOn: 'company',
    apiKey: 'project_type',
    queryParamKey: 'project_type',
    label: 'Project Type',
    valueKey: 'id',
    labelKey: 'type_name',
  },
  employee: {
    dependsOn: 'location',
    apiKey: 'employee',
    queryParamKey: 'manager_id',
    responseKey: 'employees',
    searchParam: 'employee_search',
    pageParam: 'employee_page',
    label: 'Manager',
    valueKey: 'employee_id',
    labelKey: (e) => e.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e.employee_id,
  },
}

export default function ProjectRegistry() {
  // 1. Fetch companies list & manage active company selection context
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(() => projectApi.getUtils({ static: 'true' }).then((r) => r.companies || []))

  // 2. Setup cascading dropdown filters & standard URL sync (search, page, activeFilters)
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
    location: dropdownFields.location,
    project_type: dropdownFields.project_type,
    employee: dropdownFields.employee,
  }, {
    defaultPageSize: 20,
  })

  // 3. Fetch Paginated List with project_code mapping for row actions compatibility
  const {
    dataList: projects,
    pagination,
    loading: tableLoading,
    fetchList: fetchProjects,
  } = useFetchList(projectApi.get, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: {
      location_id: activeFilters.location_id || undefined,
      projectType: activeFilters.project_type || undefined,
      manager_id: activeFilters.manager_id || undefined,
      search: activeFilters.search || undefined,
    },
    passAsObject: true,
    autoFetch: !initLoading,
    errorMessage: 'Failed to fetch projects.',
    mapData: (res) => (res?.results || []).map(item => ({
      ...item,
      id: item.project_code,
    }))
  })

  return (
    <>
      <ProjectFilters
        company={company}
        companyOptions={companies}
        onCompanyChange={handleCompanyChange}
        fields={fields}
        onFilterChange={handleFilterChange}
        onResetFilters={handleClearFilters}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        utilsLoading={initLoading}
      />
      
      {/* Render table/list with projects, pagination, tableLoading... */}
    </>
  )
}
```

---

## 🧭 Hook Selection Decision Tree

Developers often ask when to use `useCompanyFilter` + `useDependencyDropdowns` versus the older, heavier `useModuleUtils` hook:

### 1. Use `useCompanyFilter` + `useDependencyDropdowns` when:
* You are building a **Registry / List Page**.
* You need **cascading filter dropdowns** (like Location → Manager) that sync to the URL parameters.
* You need automatic, recursive clearing of child filters when a parent filter is updated or reset.
* You want a highly presentational, declarative code structure inside the filter components.

### 2. Use `useModuleUtils` when:
* You are inside a **CRUD Modal or Form**.
* You need to fetch non-URL-synced dropdown lookups.
* You need to generate **singular, reactive, paginated autocomplete fetchers** (like `fetchProjects` or `fetchEmployees`) to pass down to select inputs inside modals.

---

### 2. Presentational Filters Component (`*Filters.jsx`)

The filters component should be entirely presentational (a "dumb" component). It maps over the dynamic `fields` array and handles removal badge clicks:

```jsx
import React from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const ProjectFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  onFilterChange,
  onResetFilters,
  activeFilterCount = 0,
  appliedFilters = [],
}) => {
  const handleRemoveFilter = (key) => {
    onFilterChange(key, '')
  }

  return (
    <FilterContainer 
      activeFilterCount={activeFilterCount} 
      appliedFilters={appliedFilters} 
      onRemoveFilter={handleRemoveFilter}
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

        {/* Dynamically Rendered Cascading Filters */}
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
            showReset={true}
            onReset={onResetFilters}
            resetDisabled={activeFilterCount === 0}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ProjectFilters
```

---

## ⚡ Pagination & State Synchronization Mechanics

To optimize network payloads and support pagination efficiently, the architecture implements the following mechanics:

1. **Mount-Time Fetch**:
   * Initial page mount triggers a batch utils fetch request for all root dropdown options (e.g. `location=true&project_type=true`).
   * The hook determines if a pagination pointer exists (`data?.next`) and stores it in `hasMoreMap`.
2. **Synchronized Dropdown Open**:
   * When opening a searchable dropdown (e.g., Manager), the component checks if it already has pre-loaded options from the mount fetch.
   * If preloaded options exist, it copies them and the `hasMore` boolean flag into local dropdown state, rendering the **"Load More..."** button immediately **without firing an extra API call**.
3. **Scroll/Load More Fetching**:
   * Clicking "Load More..." calls the generated `fetchOptions(search, page, nextUrl)` function, passing the exact absolute or relative `next` URL string received in the previous page response (e.g. `...&employees_page=2`).
   * The hook parses these query parameters using the native `URL` parser and calls the `apiFn` (e.g. `projectApi.getUtils`) with the parsed query parameters object, avoiding domain/proxy/CORS mismatches.
   * The returned results are mapped and appended to the local dropdown options, and `hasNext` is refreshed.
