# `useCrudList`

> **File Path:** [`src/hooks/useCrudList.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useCrudList.js)  
> **Type:** React Custom Hook  
> **Role:** Master Orchestrator for all ERP Listing Pages

---

## 📌 Overview

`useCrudList` is the standardized cornerstone hook for every CRUD listing page in the ERP. It eliminates repetitive URL query parsing, manual filter extraction, pagination math, company context fetching, and TanStack Query wiring.

Most importantly, `useCrudList` produces **pre-bundled prop objects (`filterProps` and `tableProps`)** that can be spread directly onto [`CrudFilterBar`](../components/CrudFilterBar.md) and [`SmartTableSection`](../components/SmartTableSection.md) with **zero glue code**.

---

## 📥 Import

```javascript
import { useCrudList } from '@/hooks/useCrudList';
// or
import useCrudList from '@/hooks/useCrudList';
```

---

## ⚙️ Parameters API

```typescript
useCrudList(config: object, api: object, options?: object): UseCrudListReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `config` | `object` | — | **Yes** | Module configuration created via `defineModuleConfig(...)` (e.g., `RESIGNATION_CONFIG`). Must provide `queryKey`, `filterKeys`, and `search`. |
| `api` | `object` | — | **Yes** | Module HTTP client service (e.g., `resignationApi`). Must provide `get(params)` and optionally `getUtils(params)`. |
| `options.defaultPageSize` | `number` | `20` | No | Initial rows-per-page if not specified in URL query params. |
| `options.requireCompany` | `boolean` | `true` | No | If `true`, requires an active company selection before executing the list query. Set `false` for system-wide or non-company modules. |
| `options.extraFilterKeys` | `Array<string>` | `[]` | No | Additional filter keys beyond `config.filterKeys` to parse from the URL. |

---

## 📤 Return Value

The hook returns an object containing states, event handlers, and pre-bundled prop packages:

### 1. Pre-Bundled Props (Recommended for JSX)
- **`filterProps`**: Object ready to spread directly onto [`<CrudFilterBar {...filterProps} />`](../components/CrudFilterBar.md). Contains `config`, `company`, `onCompanyChange`, `companyOptions`, `filterValues`, `onFilterChange`, `onResetFilters`, and `utilsApi`.
- **`tableProps`**: Object ready to spread directly onto [`<SmartTableSection {...tableProps} />`](../components/SmartTableSection.md). Contains `data` (records), `pagination`, `tableLoading`, `searchText`, `onSearchChange`, `pageSize`, `onPageSizeChange`, `onPageChange`, `company`, and `actionHandlers` (`{ view, history, delete }`).

### 2. State & Data
- **`records`** (`Array<object>`): Array of rows returned by the API for the current page.
- **`pagination`** (`object`): Unified pagination metadata matching both camelCase contract (`currentPage`, `totalPage`, `previousPage`, `nextPage`, `totalRecords`) and Django REST Framework snake_case (`count`, `total_pages`, `current_page`, `page_size`).
- **`tableLoading`** (`boolean`): `true` while the query is in flight.
- **`apiError`** (`Error|null`): TanStack Query error object, if any.
- **`refetch`** (`Function`): Triggers a background refresh of the current page data.
- **`company`** (`string`): ID of the currently selected company.
- **`companies`** (`Array<object>`): List of available companies fetched via `api.getUtils()`.
- **`companyLoading`** (`boolean`): `true` while companies list is being fetched.
- **`filterValues`** (`Record<string, string>`): Active filter keys and values parsed from URL search params.
- **`searchText`** (`string`): Current active search keyword from URL.
- **`pageNo`** (`number`): Current 1-based page number.
- **`pageSize`** (`number`): Current page size.
- **`recordActions`**: Built-in record action controller for delete confirmation, row history, model audit, and view navigation.

### 3. Granular Handlers & Helpers
- **`handleCompanyChange(id)`**: Updates active company and resets page to `1`.
- **`handleFilterChange(key, value)`**: Patches a specific filter key into the URL and resets page to `1`.
- **`handleResetFilters()`**: Clears all filter keys and search text from the URL and resets page to `1`.
- **`onPageChange(page)`**: Updates current page in URL.
- **`onPageSizeChange(size)`**: Updates page size in URL and resets page to `1`.
- **`onSearchChange(term)`**: Updates search parameter in URL.
- **`handleView(row)`**: Directly navigates to the details page of the record.
- **`getActions(keys, overrides)`**: Helper that constructs an action array mapped to `recordActions` handlers.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import ModuleGuard from '@/components/guards/ModuleGuard';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import SmartTableSection from '@/components/table/SmartTableSection';
import { ModuleActionModals } from '@/hooks/useRecordActions';
import { useCrudList } from '@/hooks/useCrudList';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { EMPLOYEE_INVESTMENT_CONFIG } from './config/module.config';
import employeeInvestmentApi from './utils/employeeInvestmentApi';
import useEmployeeInvestmentTableConfig from './hooks/useEmployeeInvestmentTableConfig';

export default function EmployeeInvestmentManagementPage() {
  const { can, loading: permissionsLoading } = useModulePermissions(
    EMPLOYEE_INVESTMENT_CONFIG.featureName
  );

  // Hook handles TanStack Query, URL sync, Company context, AND record actions:
  const crud = useCrudList(EMPLOYEE_INVESTMENT_CONFIG, employeeInvestmentApi, {
    recordLabel: (row) => row?.employee_name || 'Investment Request',
  });

  // Zero-boilerplate table configuration: actions can be ['view', 'history', 'delete']
  const { columns, actions } = useEmployeeInvestmentTableConfig();

  return (
    <ModuleGuard
      config={EMPLOYEE_INVESTMENT_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={crud.apiError}
    >
      {/* 1. Spreads filterProps into CrudFilterBar */}
      <CrudFilterBar
        {...crud.filterProps}
        canCreate={can.create}
        onCreateClick={() => {/* open create modal */}}
      />

      {/* 2. Spreads tableProps into SmartTableSection (actionHandlers auto-wires view, history, delete!) */}
      <SmartTableSection
        {...crud.tableProps}
        columns={columns}
        actions={actions}
        can={can}
        onRowClick={crud.handleView}
      />

      {/* 3. Global action modals (Delete confirmation & Record history) */}
      <ModuleActionModals recordActions={crud.recordActions} />
    </ModuleGuard>
  );
}
```

---

## ⚠️ Anti-Patterns & Best Practices

| Anti-Pattern (NEVER DO) | Recommended Pattern (DO THIS) |
| :--- | :--- |
| Reading URL params manually (`const p = searchParams.get('page')`) | Use `useCrudList` which handles parsing and reactive updates automatically. |
| Writing a custom `useState` for search or page size | `useCrudList` keeps state in the URL so that browser refresh and bookmarks work seamlessly. |
| Passing raw handlers individually to FilterBar and SmartTable | Spread `filterProps` and `tableProps` for clean, readable JSX. |
| Setting `staleTime: 0` causing flickering spinners on every tab switch | `useCrudList` defaults to `keepPreviousData` and `staleTime: 30000ms` for zero-flicker cached transitions. |

---

## 🔗 Related Components & Hooks
- [`CrudFilterBar`](../components/CrudFilterBar.md)
- [`SmartTableSection`](../components/SmartTableSection.md)
- [`ModuleGuard`](../components/ModuleGuard.md)
- [`useCompanyFilter`](useCompanyFilter.md)
- [`useRecordActions`](useRecordActions.md)
