# Module Utilities Architecture (`useModuleUtils`)

This document establishes the official project-wide standard for retrieving and managing dropdown lookup tables, option sets, and searchable autocomplete datasets using the centralized `useModuleUtils` hook.

> [!NOTE]
> For standardizing list registry page structures, query filtering, and detail views, refer to the [List Page Architecture](ListPageArchitecture.md) and [Details Page Architecture](DetailsPageArchitecture.md) guides.

---

## 🏗️ Core Architecture Blueprint

The `useModuleUtils` hook acts as a declarative data orchestrator for components needing lookup data (e.g. Companies, Employees, Projects, Status codes, Warehouses). It manages loading states, coordinates cascading/dependent fetches, synchronizes active company contexts, and generates paginated autocomplete endpoints for `<UniversalSearchableDropdown />`.

```mermaid
graph TD
    UI[React Page / Modal] --> Hook[useModuleUtils]
    Hook --> Config[Declarative Field Schema]
    Hook --> API[API getUtils / utils Endpoint]
    
    Config --> Mount[Mount Fields - e.g., companies]
    Config --> Dep[Dependent Fields - e.g., warehouses]
    Config --> Paginated[Paginated Fields - e.g., employees]
    
    Paginated -.-> Fetcher[fetchEmployees / fetchProjects]
    Fetcher --> Dropdown[UniversalSearchableDropdown]
```

---

## 🚦 Hook Signature & Options Reference

```javascript
import useModuleUtils from '@/hooks/useModuleUtils'

const utils = useModuleUtils(fetchUtilsFn, config, options)
```

### 1. Parameters

#### `fetchUtilsFn` (Async Function)
The API client method responsible for querying lookups (e.g. `planningCommonApi.getUtils` or `portfolioApi.utils`). This endpoint should accept optional query parameters to return subsets of data.

#### `config` (Object Schema)
A declarative schema defining how each lookup option key is managed:
```javascript
{
  // Simple field: uses default value, fetched on initial mount with no params
  companies: [],

  // Dependent field: fetches when companyId or show changes
  warehouses: { 
    default: [], 
    deps: [show, companyId], 
    key: 'warehouses' 
  },

  // Paginated/Searchable autocomplete field: creates a dynamic query fetcher function
  employees: {
    default: {},
    deps: [show, companyId],
    paginated: true,
  }
}
```

* **`default`** (any): The initial fallback state of the field before data loads.
* **`deps`** (Array, optional): The array of reactive triggers. If any value in the dependency array changes:
  - If the primary dependency (the first element, e.g. `show` or `companyId`) is falsy, the state automatically resets to its `default` value without hitting the backend.
  - If the primary dependency is truthy, the hook fires a combined API call with the dependencies passed as arguments.
* **`key`** (string, optional): Overrides the API response property key if it differs from the local state key name.
* **`keepIf`** (any, optional): Prevents clearing/overwriting the field if specified condition evaluates to true.
* **`paginated`** (boolean, optional): If `true`, indicates the field is a search-capable paginated lookup. It prevents the hook from fetching this data on load or dependency change. Instead, it generates a custom fetch function: `fetch[FieldNameCamelCase]` (e.g. `fetchEmployees`).
* **`singularKey`** (string, optional): Custom singular form of the key name used in paginated query strings (defaults to stripping trailing `s`).
* **`responseKey`** (string, optional): The property key inside the returned JSON payload where results list reside (defaults to the field name).
* **`searchParam`** (string, optional): The query parameter key used for search string inputs (defaults to `${singularKey}_search`).
* **`pageParam`** (string, optional): The query parameter key used for requested page numbers (defaults to `${field}_page`).

---

### 2. Options Configuration

An optional third parameter providing global controls:

* **`skipMount`** (boolean, default: `false`): If `true`, disables the initial zero-parameter fetch on component mount and prevents automatic URL company sync.
* **`urlKey`** (string, default: `'company'`): The query parameter key in the URL where the active company ID is synced (e.g. `'company_id'`).
* **`errorMessage`** (string, default: `'Failed to load options'`): Text shown inside toast notifications if the network request fails.
* **`companyId`** (string, optional): Links to an external company selection state.
* **`setCompanyId`** (Function, optional): State setter function for the external company state.
* **`useParamsObject`** (boolean, default: `false`): If `true`, the hook passes dependencies to `fetchUtilsFn` as a single object containing parameter keys rather than raw positional arguments (e.g. `fetchUtilsFn({ company_id: 42 })`). Additionally, on initial mount (when `skipMount` is `false`), it calls `fetchUtilsFn({ static: 'true' })` to retrieve global/static lists like companies.

---

### 3. Return Values

The hook returns a single unified object containing:

* **`initLoading`** (boolean): True while the mount/initial query is running.
* **`selectedCompany`** (string): The active company selection ID.
* **`setSelectedCompany`** (Function): Updates the active company selection state.
* **`refetch`** (Function): Triggers manual refetching of all mount-level and active dependent utility lookups.
* **`...data`**: Destructured local lookup states matching keys inside the `config` schema (e.g. `companies`, `warehouses`, `status`).
* **`...paginatedFetchers`**: Dynamically generated fetcher functions for paginated lookups (e.g. `fetchEmployees`, `fetchProjects`).

---

## 🔍 In-Depth Hook Behavior

### A. Initial Mount Fetches (No Parameters or Static Param)
When `skipMount: false`, the hook performs a mount-level query:
1. Calls `fetchUtilsFn({ static: 'true' })` if `useParamsObject` is `true`, otherwise calls `fetchUtilsFn()` with no arguments.
2. Extracts keys mapped in the config that lack dependencies (`deps`).
3. Auto-selects the company:
   - Checks the URL query parameter (configured via `urlKey`).
   - If a valid company exists in the URL, that company is selected.
   - Otherwise, defaults to the first company found in the returned `companies` lookup list.

### B. Dependent & Cascading Fetches
When a dependency array is declared, the hook monitors changes:
1. If the first dependency (the trigger) goes falsy, the hook resets the corresponding state to its `default` value without calling the backend.
2. If dependencies change and the trigger is truthy, the hook launches a backend query:
   - If `useParamsObject: true`, it passes the parameters as an object (e.g., `{ company_id: selectedCompany, static: 'true' }`).
   - If `useParamsObject: false`, it passes raw dependencies as individual parameters: `fetchUtilsFn(...deps)`.
3. To prevent duplicate concurrent network requests, fields sharing the **exact same dependency array** are automatically grouped and fetched in a single network call.

### C. Paginated Searchable Autocomplete
Declaring `{ paginated: true }` instructs `useModuleUtils` to generate a dynamic handler for dropdown fields that contain thousands of rows:
1. It creates `fetch[FieldName]` (e.g., `fetchEmployees` or `fetchPortfolios`).
2. When called with search keywords and target page offsets, it invokes `fetchUtilsFn` requesting only that specific subset:
   ```javascript
   // Under the hood query params for fetchPortfolios(search, page):
   {
     portfolio: 'true',              // singularKey indicator
     portfolio_search: search,       // searchParam
     portfolios_page: page,          // pageParam
     company_id: selectedCompany     // active company context
   }
   ```
3. Returns `{ results, next }` containing sliced rows and the URL string for next page availability, matching the required integration format for `<UniversalSearchableDropdown />`.

---

## 💎 Concrete Integration Patterns

### 1. Main Page Level (Registry View)
At the parent list page level, `useModuleUtils` runs on mount to fetch companies, sync the company selection with URL parameter keys, and feed selectors.

```jsx
'use client'

import { useState } from 'react'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useOpt from '@/hooks/useOpt'
import { planningCommonApi } from '../_shared/planningApi'

export default function StructurePage() {
  const [company, setCompany] = useState('')

  // 1. Setup lookup utility hook
  const {
    initLoading,
    companies = [],
  } = useModuleUtils(
    planningCommonApi.getUtils,
    {
      companies: [],
    },
    {
      urlKey: 'company_id',
      companyId: company,
      setCompanyId: setCompany,
    }
  )

  // 2. Sync filters in URL (handles pagination, clear filters)
  const { handleCompanyChange } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    urlCompanyKey: 'company_id',
  })

  const companyOptions = useOpt(companies, 'id', 'company_name')
  // ...
}
```

### 2. Dialog Modal Level (Dependent & Paginated Dropdowns)
Inside modals or creation forms, set `skipMount: true` so utility network requests only trigger when the modal is opened (`show` goes `true`), avoiding redundant load payloads.

```jsx
import React, { useState, useEffect } from 'react'
import { Modal, Form } from 'react-bootstrap'
import useModuleUtils from '@/hooks/useModuleUtils'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { programApi } from '../../../utils/structureApi'

const StructureModal = ({ show, onHide, companyId }) => {
  const [manager, setManager] = useState('')
  const [portfolio, setPortfolio] = useState('')

  // Declare lookup dependencies reactive to the modal's open state (show)
  const {
    status: statusData = {},
    fetchEmployees,
    fetchPortfolios,
  } = useModuleUtils(
    programApi.utils,
    {
      // Static lookup: Fetched once when modal opens
      status: { default: {}, deps: [show, 'static'] },

      // Searchable Paginated Autocomplete: Fetched inside dropdown on demand
      employees: {
        default: {},
        deps: [show, companyId],
        paginated: true,
      },

      // Searchable Paginated Autocomplete: Fetched inside dropdown on demand
      portfolios: {
        default: {},
        deps: [show, companyId],
        paginated: true,
        singularKey: 'portfolio',
        searchParam: 'portfolio_search',
      },
    },
    { skipMount: true, companyId, useParamsObject: true }
  )

  const statusOptions = useOpt(statusData)

  return (
    <Modal show={show} onHide={onHide}>
      <Form>
        <Modal.Body>
          {/* Autocomplete Selector for Employees */}
          <UniversalSearchableDropdown
            value={manager}
            onChange={(e) => setManager(e.target.value)}
            label="Program Manager"
            fetchOptions={fetchEmployees}
            valueKey="employee_id"
            labelKey="{employee_full_name} ({employee_id})"
            showIcon={false}
          />

          {/* Autocomplete Selector for Portfolios */}
          <UniversalSearchableDropdown
            value={portfolio}
            onChange={(e) => setPortfolio(e.target.value)}
            label="Portfolio"
            fetchOptions={fetchPortfolios}
            valueKey="id"
            labelKey="{name} ({code})"
            showIcon={false}
          />
        </Modal.Body>
      </Form>
    </Modal>
  )
}
```

---

## 🛠️ Developer Checklist for New Submodules / Tabs

Follow this checklist whenever configuring a new module tab or section:

1. **Verify Backend Endpoint**: Confirm that the submodule has a corresponding `/utils/` or `/get_utils/` endpoint in the API file, accepting filtering query keys.
2. **Determine Mount vs. Dependent Lookups**:
   - Is it global static lookup (e.g. companies, item groups)? Load on **mount** (no `deps`).
   - Does it change based on the active company? Load with `deps: [companyId]`.
   - Is it a massive dataset (e.g. 500+ employees, items, projects)? Configure with `paginated: true` and load reactively via the generated `fetch[Field]` function.
3. **Configure Modal Hooks with `skipMount: true`**: Always ensure modal-based lookup utility declarations set `skipMount: true` and pass `show` as the primary dependency trigger to prevent background fetching.
4. **Use Standard UI Selectors**: Integrate lookups with `<UniversalSearchableDropdown />`. Standardize list items formatting via `valueKey` and `labelKey` keys.
