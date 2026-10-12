# `useFetchList` (Legacy Architecture)

> **File Path:** [`src/hooks/useFetchList.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useFetchList.js)  
> **Status:** ⚠️ **LEGACY / DEPRECATED** for top-level CRUD listing pages  
> **Direct Replacement:** [`useCrudList`](../../current/hooks/useCrudList.md)

---

## ⚠️ Architectural Deprecation Notice

In the legacy architecture, every listing page used `useFetchList.js` to manually orchestrate API calls, pagination, and filter changes. While `useFetchList` remains in the codebase for backwards compatibility with non-refactored modules, **you must NOT use it when building or refactoring CRUD modules.**

### Why It Was Deprecated:
1. **White-Screen Table Flicker:** Every time the user changed page or filter, `loading` turned `true`, replacing the entire table with a spinner. In the modern architecture, `useCrudList` leverages TanStack Query's `keepPreviousData` so the previous table stays visible during background refetching.
2. **Prop-Drilling Callbacks (`fetchList`):** Creating, updating, or deleting a record required prop-drilling `fetchList` or `refetch` down through 4 component layers. In the modern architecture, mutations simply call `queryClient.invalidateQueries([CONFIG.queryKey])`.
3. **Manual Race Condition Mitigations:** Handled race conditions imperatively using `requestIdRef` and manual ref mirrors (`pageRef`, `pageSizeRef`, `filtersRef`).
4. **Boilerplate Explosion:** Required 30–50 lines of glue code per page just to wire pagination, search, and company filters.

---

## 🔄 Side-by-Side Migration: From `useFetchList` to `useCrudList`

### ❌ Before (Legacy Architecture with `useFetchList`):
```jsx
'use client';

import React from 'react';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import TableView from '@/components/table/TableView';
import PaginationBar from '@/components/table/PaginationBar';
import CustomFilters from './components/CustomFilters'; // 300 lines of manual filter code!
import CreateModal from './modals/CreateModal';

export default function LegacyListPage() {
  const { companyId, handleCompanyChange } = useCompanyFilter(api.getCompanies);

  // 1. Manual fetchList wiring
  const {
    data,
    loading,
    pagination,
    setPageNo,
    setPageSize,
    filters,
    setFilters,
    refetch,
  } = useFetchList(
    (params) => api.getList({ company_id: companyId, ...params }),
    { dependencies: [companyId] }
  );

  return (
    <div>
      {/* 2. Manual filter props passing */}
      <CustomFilters
        companyId={companyId}
        onCompanyChange={handleCompanyChange}
        filters={filters}
        onFilterChange={(k, v) => setFilters({ ...filters, [k]: v })}
      />

      {/* 3. White screen on loading */}
      {loading ? (
        <Spinner />
      ) : (
        <TableView data={data} columns={columns} />
      )}

      {/* 4. Manual pagination bar */}
      <PaginationBar info={pagination} onPage={setPageNo} onPageSizeChange={setPageSize} />

      {/* 5. Prop-drilling refetch callback */}
      <CreateModal onSuccess={refetch} />
    </div>
  );
}
```

### 🌟 After (Current Modern Architecture with `useCrudList`):
```jsx
'use client';

import React from 'react';
import ModuleGuard from '@/components/guards/ModuleGuard';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useCrudList } from '@/hooks/useCrudList';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { MY_CONFIG } from './config/module.config';
import myApi from './utils/myApi';
import useMyTableConfig from './hooks/useMyTableConfig';
import CreateModal from './modals/CreateModal';

export default function ModernListPage() {
  const { can, loading: permissionsLoading } = useModulePermissions(MY_CONFIG.featureName);

  // 1. Universal hook handles Query caching, Company, URL sync, and Bundled props:
  const { filterProps, tableProps, refetch, apiError } = useCrudList(MY_CONFIG, myApi);
  const { columns, actions } = useMyTableConfig({ can });

  return (
    <ModuleGuard config={MY_CONFIG} can={can} loading={permissionsLoading} apiError={apiError}>
      {/* Zero boilerplate: Pre-bundled props! */}
      <CrudFilterBar {...filterProps} canCreate={can.create} />
      <SmartTableSection {...tableProps} columns={columns} actions={actions} can={can} />
      <CreateModal />
    </ModuleGuard>
  );
}
```

---

## 🔗 Related References
- [`useCrudList` (Current Architecture)](../../current/hooks/useCrudList.md)
- [`CrudFilterBar` (Current Architecture)](../../current/components/CrudFilterBar.md)
- [`SmartTableSection` (Current Architecture)](../../current/components/SmartTableSection.md)
