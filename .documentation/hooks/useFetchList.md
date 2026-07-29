# `useFetchList` Hook Reference

The `useFetchList` hook manages the lifecycle of fetching paginated list records from an API endpoint. It encapsulates loading states, pagination updates, API error handling (rendering error pages/toasts), and data caching.

---

## 1. API Signature & Configuration

```javascript
import useFetchList from '@/hooks/useFetchList';

const {
  dataList,
  setDataList,
  pagination,
  setPagination,
  loading,
  setLoading,
  apiError,
  setApiError,
  fetchList
} = useFetchList(fetchApiFn, options);
```

### Parameters
* **`fetchApiFn`** `(Function)`: The API client function. It is invoked with either positional arguments or a consolidated object depending on `options.passAsObject`.
  - Positional Signature: `(companyId, pageSize, pageNo, activeFilters) => Promise`
  - Object Signature: `({ companyId, page, pageSize, ...filters }) => Promise`

### Options (`options` object)
| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `errorMessage` | `string` | `'Failed to fetch records.'` | Toast text displayed upon fetch failures (unless overridden by `onError`). |
| `onError` | `Function` | `null` | Custom error callback: `(err) => void`. Overrides default toast behavior. |
| `mapData` | `Function` | `(data) => Array` | Standardizes API payload extraction. Default maps `data.results` (or `data` if it's already an array). |
| `mapPagination` | `Function` | `(data, pageNum) => Object` | Normalizes pagination keys (`currentPage`, `totalPage`, `previousPage`, `nextPage`, `totalRecords`). |
| `companyId` | `string` | `undefined` | Active company ID filter for auto-fetching. |
| `page` | `number` | `undefined` | Active page index filter for auto-fetching. |
| `pageSize` | `number` | `undefined` | Active page size limit for auto-fetching. |
| `filters` | `Object` | `undefined` | Additional filter fields object for auto-fetching. |
| `passAsObject` | `boolean` | `false` | When true, invokes `fetchApiFn` passing all arguments wrapped inside a single query object. |
| `autoFetch` | `boolean` | `true` | When true, automatically fires `fetchList` on mount or whenever auto-fetch parameters change. |

---

## 2. Variations & Usage Patterns

### Variation A: Declarative Auto-Fetch (Recommended)
This variation is preferred because it automatically monitors page state changes (filters, page size, index) and handles fetching declaratively without manual triggers inside `useEffect`.

```jsx
import useFetchList from '@/hooks/useFetchList';
import { loanApi } from '../utils/loanApi';

const {
  dataList: loans,
  pagination,
  loading: tableLoading,
  apiError,
  setApiError,
  fetchList: fetchLoans,
} = useFetchList(loanApi.get, {
  companyId: company,
  page: pageNo,
  pageSize: pageSize,
  filters: {
    status: activeFilters.status || undefined,
    employeeId: activeFilters.employee_id || undefined,
  },
  passAsObject: true,
  autoFetch: !initLoading, // Gate fetch until initial lookups load
  errorMessage: 'Failed to fetch loan records.',
});
```

### Variation B: Manual Fetch Trigger
Use this variation when you need to trigger data fetching imperatively, such as in response to a user action (e.g., clicking a submit button) or in legacy components.

```jsx
import { useEffect } from 'react';
import useFetchList from '@/hooks/useFetchList';
import batchApi from '../utils/batchApi';

const {
  dataList,
  pagination,
  loading: listLoading,
  apiError,
  fetchList,
} = useFetchList(batchApi.list);

useEffect(() => {
  if (companyId) {
    // Explicit trigger with positional params
    fetchList(companyId, pageSize, pageNo, activeFilters);
  }
}, [companyId, pageNo, pageSize, activeFilters, fetchList]);
```

---

## 3. Best Practices & Gotchas

### ⚠️ Infinite Render Loops with Filters
When using **Auto-Fetch Mode**, the `filters` object is serialized and compared inside a `useEffect` dependency. If you build the filters object inline during render, it creates a new object reference every render, causing an infinite loop.
* **Bad**:
  ```javascript
  // Creates new object reference every render!
  const { dataList } = useFetchList(api.get, {
    filters: { status: activeFilters.status }
  });
  ```
* **Good**:
  - Only include keys that are primitive values or memoized.
  - Keep state values inside `activeFilters` flat.

### ⚠️ Cleaning State when Company Clears
If `companyId` is falsy or becomes `'undefined'`, `useFetchList` automatically clears `dataList` to `[]` and resets pagination. Ensure your API layer functions can gracefully handle missing company parameters if called manually.
