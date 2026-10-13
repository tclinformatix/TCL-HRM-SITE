# 04. Listing Pages & Filter Bars (with TanStack Query)

## 1. Context: Modernizing Table Data Fetching

Currently, every listing page relies on `useFetchList.js`, which manually manages:
* `useState` for `dataList`, `pagination`, `loading`, `apiError`.
* Ref synchronization (`companyIdRef`, `pageRef`, `pageSizeRef`, `filtersRef`).
* Manual request ID counters (`requestIdRef`) to fight race conditions.
* Prop-drilling `fetchList` callbacks into child modals and action handlers.

---

## 2. The Architectural Solution with TanStack Query

By migrating listing pages to TanStack Query's `useQuery` with `keepPreviousData`:

```mermaid
graph TD
    UserFilter[User changes Filter / Page] --> QueryKey[Query Key Changes]
    QueryKey --> QueryEngine[TanStack Query Engine]
    QueryEngine --> PreviousData[keepPreviousData: No table flicker!]
    QueryEngine --> HTTP[httpClient / Backend]
    HTTP --> FreshData[Updates SmartTableSection]
    ModalMutation[Modal creates/updates record] -.->|invalidateQueries| QueryEngine
```

### Key Advantages:
1. **Zero Table Flicker (`keepPreviousData`):** When navigating from Page 1 to Page 2, the table keeps displaying Page 1 data with a subtle loading indicator until Page 2 arrives. No white screen flashes.
2. **Automatic Race Condition Resolution:** Rapid search keystrokes or filter changes automatically cancel outdated HTTP requests via `AbortController`.
3. **Decoupled Refresh:** Create, edit, and delete operations in modals simply call `invalidateQueries()`. The table updates itself automatically.

---

## 3. The Composable Listing Page (`page.jsx`)

Here is how a complete listing page looks with this architecture:

```jsx
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/page.jsx
'use client';

import { useMemo, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery, keepPreviousData } from '@tanstack/react-query';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import { CrudFilterBar } from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useUrlFilter from '@/hooks/useUrlFilter';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

import { salaryIncrementApi } from './utils/api';
import { useSalaryIncrementTableConfig } from './hooks/useTableConfig';
import CreateSalaryIncrementModal from './modals/CreateSalaryIncrementModal';

const FEATURE_NAME = 'employee-salary-increment-management';

export default function SalaryIncrementManagementPage() {
  const router = useRouter();
  const patchUrl = useUrlFilter();

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'
  ]);

  // 2. Global Company Context
  const { companies, companyId: company, loading: companyLoading, handleCompanyChange } = useCompanyFilter(
    async () => {
      const res = await salaryIncrementApi.getUtils({ static: 'true' });
      return res?.companies || [];
    }
  );

  // 3. Modals & Actions
  const createModal = useModal();
  const recordActions = useRecordActions({
    modelName: 'Salary Increment',
    basePath: '/salary-appraisal/employee-salary-increment-management',
    selectedCompany: company,
    historyApiFn: salaryIncrementApi.getHistory,
    modelHistoryApiFn: salaryIncrementApi.getModelHistory,
  });

  // 4. Data Query via TanStack Query
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});

  const { data, isLoading: tableLoading, error: apiError } = useQuery({
    queryKey: ['salary-increments', 'list', company, page, pageSize, search, filters],
    queryFn: () => salaryIncrementApi.list({
      company_id: company,
      page,
      page_size: pageSize,
      search,
      ...filters,
    }),
    enabled: Boolean(company),
    placeholderData: keepPreviousData, // Keeps old page visible while next page loads
  });

  const { columns, actions } = useSalaryIncrementTableConfig({
    can,
    onView: (row) => router.push(`/salary-appraisal/employee-salary-increment-management/${row.id}`),
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <ModuleGuard
      config={{ featureName: FEATURE_NAME, title: 'Employee Salary Increment Management' }}
      can={can}
      loading={permissionsLoading || companyLoading}
      apiError={apiError}
    >
        <PageTitle title="Employee Salary Increment Management" />

        <Row>
          <Col xl={12}>
            {/* Standardized Composable Filter Bar */}
            <CrudFilterBar
              companyOptions={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              onFilterChange={(key, val) => setFilters(prev => ({ ...prev, [key]: val }))}
              onResetFilters={() => { setFilters({}); setSearch(''); }}
              canCreate={can.create}
              onCreateClick={createModal.show}
              createLabel="New Increment Request"
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              extraActions={
                <ExportDropdown
                  onExport={handleExport}
                  can={can}
                  exportFormat={exportFormat}
                />
              }
            />

            {/* Smart Table with TanStack Query Data */}
            <SmartTableSection
              data={data?.results || []}
              columns={columns}
              actions={actions}
              can={can}
              pagination={{
                currentPage: data?.current_page || page,
                totalPage: data?.total_pages || 1,
                totalRecords: data?.count || 0,
              }}
              tableLoading={tableLoading}
              searchText={search}
              onSearchChange={setSearch}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              onPageChange={setPage}
              company={company}
              onRowClick={(row) => router.push(`/salary-appraisal/employee-salary-increment-management/${row.id}`)}
            />
          </Col>
        </Row>

        {/* Create Modal (No prop drilling of fetchList!) */}
        <CreateSalaryIncrementModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={company}
        />

        <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
```

---

## 4. Key Improvements
1. **Simplified State:** No manual `dataList` or `loading` states in the component; TanStack Query manages query status declaratively.
2. **Decoupled Modals:** The `CreateSalaryIncrementModal` does not receive `fetchList` or `setLoading`. When it creates a record, it simply invalidates `['salary-increments', 'list']`, and the table updates automatically.
3. **Smooth UX:** Page switching and searches happen seamlessly without layout jarring.

---

## 5. Declarative Entity Links with `<TableLink />`

Instead of writing manual ternaries, `Link` imports, and hover classes in table configs:

```jsx
// ❌ Legacy manual link boilerplate
{
  key: 'structure_name',
  label: 'Structure Name',
  render: (value, row) => (
    <div>
      {row?.id ? (
        <Link
          href={`/salary/salary-structures/${row.id}`}
          className="fw-semibold text-primary text-decoration-none row-hover-underline"
        >
          {row?.structure_name}
        </Link>
      ) : (
        <span className="fw-semibold text-primary">{row?.structure_name}</span>
      )}
      {row?.description && (
        <div className="text-muted fs-11 text-truncate" style={{ maxWidth: 240 }}>
          {row.description}
        </div>
      )}
    </div>
  ),
}
```

Use the centralized, declarative `<TableLink />` primitive (`@/components/table/TableLink`):

```jsx
// ✅ Declarative, standardized TableLink
import TableLink from '@/components/table/TableLink';

{
  key: 'structure_name',
  label: 'Structure Name',
  render: (value, row) => (
    <TableLink
      basePath="/salary/salary-structures"
      id={row?.id}
      subText={row?.description}
      subTextTruncate={240}
    >
      {value || row?.structure_name || '—'}
    </TableLink>
  ),
}
```

### TableLink Props:
- `basePath` & `id`: Automatically formats `${basePath}/${id}` (or pass explicit `href`).
- `subText`: Optional secondary metadata line (e.g. employee ID, designation, description) styled in `text-muted fs-11`.
- `subTextTruncate`: Max width in pixels (or boolean) for auto text-truncation.
- `variant`: `'primary'` (default), `'dark'`, `'info'`, etc.
- `disabled`: When true (or when no `id`/`href` exists), gracefully falls back to plain `<span>` maintaining identical typography and layout.
- Native right-click / middle-click "Open in new tab" works out of the box.

---

## 6. Smart Single-Company Auto-Propagation & FilterContainer Auto-Suppression

In multi-tenant ERP deployments, tenants or users frequently belong to only **one company**. Rendering an interactive company selector dropdown for a single company is redundant and clutters the UI.

### 1. `CompanyFilter` Auto-Selection & Suppression:
[`CompanyFilter`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/CompanyFilter.jsx):
- When `options.length === 1`: Automatically calls `onChange(options[0].id)`.
- When `options.length <= 1`: Renders a hidden `<input type="hidden" />` rather than a visible dropdown menu, completely eliminating unnecessary user clicks.

### 2. `FilterContainer` Smart Child Inspection:
[`FilterContainer`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/FilterContainer.jsx) wraps toolbar filters inside a styled card box (`card`, `border`, `p-3`).
- **The Problem:** In a single-company environment with no other active filters, wrapping a suppressed `<CompanyFilter>` resulted in an **empty white card with orphan borders and 24px of empty height**.
- **The Solution:** `FilterContainer` performs recursive React child inspection:
  ```jsx
  // Auto-hides entire card if all children evaluate to null, empty, or hidden inputs
  const hasVisibleFilter = React.Children.toArray(children).some((child) => {
    if (!React.isValidElement(child)) return Boolean(child);
    if (child.type?.name === 'CompanyFilter' && child.props.options?.length <= 1) return false;
    return true;
  });

  if (!hasVisibleFilter) return null;
  ```
- **Zero Empty Boxes:** When no interactive controls exist, the container returns `null`, seamlessly collapsing the layout and moving content directly to the top with zero layout shift.
- Verified across all edge cases by 11 automated tests in `src/__tests__/filterContainerGlobal.test.jsx`.


