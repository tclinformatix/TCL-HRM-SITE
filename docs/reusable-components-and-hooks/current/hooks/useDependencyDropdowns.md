# `useDependencyDropdowns`

> **File Path:** [`src/hooks/useDependencyDropdowns.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useDependencyDropdowns.js)  
> **Type:** React Custom Hook  
> **Role:** Cascading Dropdown Dependency Engine & Multi-Selector Orchestrator

---

## 📌 Overview

`useDependencyDropdowns` is the enterprise-grade engine that manages complex, cascading dropdown relationships. When Dropdown B depends on Dropdown A (e.g., Selecting a **Company** loads **Departments**, which loads **Designations**, which loads **Employees**), this hook automatically:
1. Triggers child fetches when the parent value changes.
2. Clears stale child, grandchild, and descendant selections recursively.
3. Automatically maps backend array/object payloads into standardized `{ value, label }` options.
4. Supports lazy fetching, dynamic autocomplete searching, and scroll-to-load pagination.
5. Caches static option lookups to avoid duplicate network calls.

---

## 📥 Import

```javascript
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
```

---

## ⚙️ Schema Configuration Structure

The hook accepts an array of field configuration objects:

```javascript
const fields = [
  {
    field: 'company_id',
    label: 'Company',
    apiKey: 'companies',      // Key in utils response or API endpoint
    isStatic: true,           // If true, cached and not re-fetched per selection
  },
  {
    field: 'department_id',
    label: 'Department',
    apiKey: 'departments',
    dependsOn: 'company_id',  // Only enabled when company_id is selected
  },
  {
    field: 'employee_id',
    label: 'Employee',
    apiKey: 'employees',
    dependsOn: 'department_id',
    labelKey: (item) => `${item.full_name} (${item.employee_id})`, // Custom formatting
    valueKey: 'id',
  },
];
```

---

## ⚙️ Parameters API

```typescript
useDependencyDropdowns(fieldsConfig: Array<object>, options?: object): UseDependencyDropdownsReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `fieldsConfig` | `Array<object>` | `[]` | **Yes** | Array of field descriptor objects declaring keys, dependencies, and label/value selectors. |
| `options.fetchUtils` | `Function` | — | No | Async function to fetch options dictionary: `(params) => Promise<object>`. |
| `options.syncWithUrl` | `boolean` | `true` | No | Automatically synchronizes selected filter values with URL query parameters. |
| `options.initialFilters` | `object` | `{}` | No | Default filter values on initial mount. |
| `options.onFilterChange` | `Function` | — | No | Callback fired whenever any dropdown value changes: `(field, value, allFilters) => void`. |

---

## 📤 Return Value

The hook returns an object containing:

- **`options`** (`Record<string, Array<{ value: string, label: string }>>`): Standardized option arrays keyed by field name.
- **`appliedFilters`** (`Record<string, string>`): Active selected filter values.
- **`loading`** (`Record<string, boolean>`): In-flight loading status mapped by field key.
- **`handleFilterChange(field, value)`**: Handler to update a field value, automatically triggering descendant clears and fetches.
- **`handleClearFilters()`**: Resets all active filters to empty strings.
- **`activeFilterCount`** (`number`): Count of non-empty active filters.
- **`handleSearch(field, query)`**: Dynamic server-side autocomplete search handler.
- **`handleLoadMore(field)`**: Infinite scroll pagination handler for large datasets.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import myModuleApi from './utils/myModuleApi';

const DROPDOWN_FIELDS = [
  { field: 'company_id', label: 'Company', apiKey: 'companies' },
  { field: 'branch_id', label: 'Branch', apiKey: 'branches', dependsOn: 'company_id' },
  { field: 'employee_id', label: 'Employee', apiKey: 'employees', dependsOn: 'branch_id' },
];

export default function CascadingFilterBar() {
  const {
    options,
    appliedFilters,
    loading,
    handleFilterChange,
    handleClearFilters,
  } = useDependencyDropdowns(DROPDOWN_FIELDS, {
    fetchUtils: myModuleApi.getUtils,
    syncWithUrl: true,
  });

  return (
    <div className="d-flex gap-3 align-items-center">
      {/* 1. Company Dropdown */}
      <UniversalSearchableDropdown
        label="Company"
        options={options.company_id || []}
        value={appliedFilters.company_id || ''}
        loading={loading.company_id}
        onChange={(val) => handleFilterChange('company_id', val)}
        placeholder="Select Company..."
      />

      {/* 2. Branch Dropdown (Cascaded) */}
      <UniversalSearchableDropdown
        label="Branch"
        options={options.branch_id || []}
        value={appliedFilters.branch_id || ''}
        loading={loading.branch_id}
        disabled={!appliedFilters.company_id}
        onChange={(val) => handleFilterChange('branch_id', val)}
        placeholder="Select Branch..."
      />

      {/* 3. Employee Dropdown (Cascaded) */}
      <UniversalSearchableDropdown
        label="Employee"
        options={options.employee_id || []}
        value={appliedFilters.employee_id || ''}
        loading={loading.employee_id}
        disabled={!appliedFilters.branch_id}
        onChange={(val) => handleFilterChange('employee_id', val)}
        placeholder="Select Employee..."
      />

      <button className="btn btn-outline-secondary btn-sm" onClick={handleClearFilters}>
        Reset
      </button>
    </div>
  );
}
```

---

## ⚠️ Anti-Patterns & Best Practices

| Anti-Pattern (NEVER DO) | Recommended Pattern (DO THIS) |
| :--- | :--- |
| Manually writing 4 `useEffect`s to fetch children when parent changes | Let `useDependencyDropdowns` manage the dependency graph declaratively. |
| Forgetting to clear child values when parent changes (submitting invalid combinations) | The hook automatically calculates `getDependentKeysToClear` and clears children & grandchildren. |
| Hardcoding `map(x => ({ value: x.id, label: x.name }))` in every JSX component | Specify `labelKey` / `valueKey` in field configuration; the hook normalizes all items. |

---

## 🔗 Related Components & Hooks
- [`UniversalSearchableDropdown`](../components/UniversalSearchableDropdown.md)
- [`UniversalMultiSelectDropdown`](../components/UniversalMultiSelectDropdown.md)
- [`RHFDropdown`](../components/RHFDropdown.md)
- [`CrudFilterBar`](../components/CrudFilterBar.md)
