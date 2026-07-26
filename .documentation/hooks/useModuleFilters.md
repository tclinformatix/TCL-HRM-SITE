# `useModuleFilters` Hook Reference

The `useModuleFilters` hook encapsulates URL state-synchronization for listing pages. It synchronizes text searches, pagination indexes, page sizes, and custom lookup filters bidirectionally with the URL search parameters, ensuring pages remain bookmarkable and shareable.

---

## 1. API Signature

```javascript
import useModuleFilters from '@/hooks/useModuleFilters';

const {
  pageNo,              // Current active page index (parsed from 'page' URL param)
  pageSize,            // Current page records limit (parsed from 'page_size' URL param)
  searchText,          // Real-time search query input state
  setSearchText,       // Real-time search state setter
  patchUrl,            // Raw URL query string patcher function
  activeFilters,       // Extracted active filters object (e.g. { item_id: '5' })
  activeFilterCount,   // Number of active filters (excluding company)
  handleFilterChange,  // Set individual filter key + reset page index to 1
  handleClearFilters,  // Clears all custom filters & search query (retains company)
  handleCompanyChange,  // Set company, clear other filters, reset page index to 1
  handlePageChange,    // Pagination navigator
  handlePageSizeChange,// Pagination page-limit updater
} = useModuleFilters(options);
```

### Options (`options` object)
| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `selectedCompany` | `string` | `required` | The active selected company context state. |
| `setSelectedCompany`| `Function` | `() => {}` | State setter handler updates the company context. |
| `filterKeys` | `Array<string>`| `[]` | List of custom query parameter keys monitored (e.g. `['item_id', 'status']`). |
| `urlCompanyKey` | `string` | `'company'` | Query parameter key representing the company ID in the URL. |
| `defaultPageSize` | `number` | `10` | Default page size limit. |

---

## 2. Standard Usage Example

```jsx
import React, { useState } from 'react';
import useModuleFilters from '@/hooks/useModuleFilters';
import useCompanyFilter from '@/hooks/useCompanyFilter';

const BatchRegistryPage = () => {
  // 1. Manage Company context
  const {
    companies,
    companyId: companyId,
    handleCompanyChange: onCompanySelect
  } = useCompanyFilter(fetchCompanies);

  // 2. Sync filter inputs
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
    setSelectedCompany: onCompanySelect,
    filterKeys: ['item_id', 'status'],
    urlCompanyKey: 'company_id',
  });

  return (
    <BatchFilters
      companyId={companyId}
      companies={companies}
      activeFilterCount={activeFilterCount}
      onCompanyChange={handleCompanyChange} // Handles clearing children on switch
      onFilterChange={handleFilterChange}
      onClearFilters={handleClearFilters}
    />
  );
};
```

---

## 3. Key Behaviors

1. **Automatic Debounced Searches**: The hook internally uses `useDebounceSearchSync`. Whenever `searchText` is updated, the hook waits 500ms before patching the browser address bar with `?search=value&page=1`, preventing lag.
2. **Page Resetting on Filter Changes**: Updating individual filters via `handleFilterChange(key, value)` or changing the active page size automatically resets the query parameter `page` back to `'1'`.
3. **Reset Arrays**: When clearing filters or switching companies, the hook removes the specified `filterKeys` and `search` query keys from the browser address bar while preserving the `company_id`.
