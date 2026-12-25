# 11. Paginated Tables & Sub-Tables Architecture: Universal, Foolproof & Multi-Engine

## 1. Problem Statement: The Sub-Table Pagination Tax

In enterprise ERPs, paginated tables do not only appear on primary listing pages. They appear frequently inside:
* **Details Pages:** e.g., Salary Structure ➔ *Assigned Employees*, Workshift ➔ *Assigned Staff*, BOQ Header ➔ *BOQ Line Items*, Requisition ➔ *Requested Items*.
* **Details Tabs:** e.g., Loan Details ➔ *Repayment Schedule Tab*, *Loan History Tab*.
* **Modals & Drawers:** e.g., *Record Audit History Modal*, *Item History Modal*, *Bulk Row Errors Table*.

### The Current Problems in the Codebase:
1. **120+ Lines of Copy-Pasted Boilerplate per Sub-Table:**
   Historically in [salary-structures/[id]/page.jsx](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/app/(admin)/salary/salary-structures/[id]/page.jsx), ~120 lines were written **exclusively** for a single sub-table of assigned employees:
   - Managing `urlPage`, `urlPageSize`, `empSearch`, `debouncedEmpSearch`, `empStatus`.
   - URL synchronization with `searchParams` and custom `patchUrl`.
   - Debounce timeouts and resetting page to 1 on search.
   - Pagination state object (`count`, `total_pages`, `current_page`, `page_size`, `next`, `previous`).
   - Manual `fetchAssignedEmployees` callback with try/catch, error toasts, and spinner flags.
   - Manual `<TableSearch>`, `<Table>`, and `<PaginationBar>` wiring.
   *(Note: This has now been extracted into a dedicated `SalaryStructureAssignedEmployeesCard.jsx` component, but illustrates the sub-table orchestration tax).*
2. **URL Parameter Collisions:**
   If a details page has two tables, or if a table lives on a page that already uses `?page=1` for something else, standard pagination hooks overwrite each other unless manually prefixed.
3. **Modal Bugs:**
   When pagination is added inside a modal, updating `searchParams` modifies the browser URL and history stack, which can accidentally close the modal or break browser back-button behavior.
4. **Client vs Server Dichotomy:**
   Sometimes sub-records are fetched from a dedicated paginated endpoint (`/salary-structures/{id}/employees/?page=1`). Other times, the parent record endpoint already returns 200 items in `record.items`, requiring in-memory client pagination. Currently, developers write completely different logic for each.

---

## 2. The Solution: Universal `<CrudSubTable />` & `useSubTableState`

We introduce the universal sub-table engine (`<CrudSubTable />` and `useSubTableState`), imported directly from `@/core`. It handles **Server-Side API pagination**, **Client-Side in-memory pagination**, **URL parameter namespacing**, and **toolbar search controls** with zero boilerplate.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Universal <CrudSubTable />                      │
│             + Dedicated Hook: `use[SubTable]TableConfig.js`            │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
         ┌──────────────────────────┴──────────────────────────┐
         ▼                                                     ▼
┌─────────────────────────────────┐   ┌──────────────────────────────────┐
│ Engine A: Server-Side Mode      │   │ Engine B: Client-Side Mode       │
│ Activated via `useSubTableState`│   │ Activated via in-memory array    │
│ with async API callbacks        │   │ `useSubTableState(key, { data })`│
│ - TanStack Query cached         │   │ - Instant in-memory slice        │
│ - keepPreviousData flicker-free │   │ - Instant client search filter   │
│ - Namespaced URL sync           │   │ - Automatic page count           │
│   (?<key>_page=1&<key>_search=) │   │ - Zero extra API calls           │
│ - Zero collisions with parents  │   │ - Strict type safety             │
└─────────────────────────────────┘   └──────────────────────────────────┘
```

---

## 3. Developer Experience: Clean Separation of Concerns

### Step 1: Create Dedicated Table Config Hook (`hooks/use[SubTable]TableConfig.js`)
Never write 40+ lines of column definitions inside the parent details page or tab view!

```javascript
// src/app/(admin)/salary-appraisal/company-salary-appraisal-settings/hooks/useExemptEmployeesTableConfig.js
import { useMemo } from 'react';
import { StatusBadge, formatDateText } from '@/core';

export function useExemptEmployeesTableConfig({ onRemove } = {}) {
  const columns = useMemo(() => [
    {
      key: 'employee_id',
      label: 'Employee ID',
      render: (val) => <span className="font-monospace fw-semibold">#{val}</span>,
    },
    {
      key: 'employee_name',
      label: 'Employee Name',
    },
    {
      key: 'department_name',
      label: 'Department',
    },
    {
      key: 'designation_name',
      label: 'Designation',
    },
    {
      key: 'exempted_at',
      label: 'Exempted Date',
      render: (val) => formatDateText(val),
    },
  ], []);

  const searchKeys = useMemo(() => ['employee_name', 'employee_id', 'department_name'], []);

  const rowActions = useMemo(() => {
    if (!onRemove) return [];
    return [
      {
        key: 'remove',
        label: 'Remove Exemption',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'danger',
        onClick: onRemove,
      },
    ];
  }, [onRemove]);

  return {
    columns,
    searchKeys,
    searchPlaceholder: 'Search exempt employees...',
    rowActions,
  };
}

export default useExemptEmployeesTableConfig;
```

---

### Step 2: Render with `CrudSubTable` in View

```jsx
// tabs/exempt/ExemptEmployeesView.jsx
import React from 'react';
import { CrudSubTable, useSubTableState } from '@/core';
import { useExemptEmployeesTableConfig } from '../../hooks/useExemptEmployeesTableConfig';

export default function ExemptEmployeesView({ exemptedEmployees = [], onRemove }) {
  // 1. Table configuration
  const tableConfig = useExemptEmployeesTableConfig({ onRemove });

  // 2. Built-in URL namespacing protocol: produces ?exempt_page=1&exempt_search=...
  const subTableState = useSubTableState('exempt', {
    data: exemptedEmployees,
    searchKeys: tableConfig.searchKeys,
    defaultPageSize: 10,
  });

  return (
    <CrudSubTable
      tableKey="exempt"
      title="Exempt Employees"
      data={subTableState.paginatedData}
      tableConfig={tableConfig}
      state={subTableState}
      handlers={subTableState.handlers}
      searchable
      totalCount={subTableState.totalCount}
    />
  );
}
```

**That is literally all.** 
Debouncing, page size selection, loading skeleton, client filtering, URL sync, and pagination bar are **100% handled internally**.

---

### Case 3: Paginated Table Inside a Modal (Zero URL Pollution)

When rendering a table inside a modal (e.g. Audit History Modal):

```jsx
// src/components/modals/RecordHistoryModal.jsx
<CrudSubTable
  tableKey="history"
  title="Audit History"
  data={subTableState.paginatedData}
  tableConfig={historyTableConfig}
  state={subTableState}
  handlers={subTableState.handlers}
  syncUrl={false} // Prevents tampering with browser address bar or router history!
  compact
/>
```

---

## 4. Built-in Column Formatting Utilities

Sub-tables frequently format currencies, dates, codes, and badges. Instead of writing inline render functions for standard data types, `<SubTable />` supports declarative `format`:

| Column Prop | Example Value | Resulting Output |
| :--- | :--- | :--- |
| `format: 'currency'` | `12500` | `$12,500.00` (or company currency) |
| `format: 'date'` | `'2026-10-08'` | `08 Oct 2026` |
| `format: 'datetime'` | `'2026-10-08T12:30:00Z'` | `08 Oct 2026, 12:30 PM` |
| `format: 'percent'` | `15.5` | `15.5%` |
| `format: 'number'` | `1245000` | `1,245,000` |
| `monospace: true` | `'EMP-0091'` | Rendered in high-contrast monospace font |
| `align: 'end'` | — | Right-aligns numbers and financial columns |

---

## 5. Universal `<SubTable />` Architecture Specification

```jsx
// src/components/table/SubTable.jsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, Table, Spinner, Form } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import PaginationBar from '@/components/table/PaginationBar';
import TableSearch from '@/components/table/TableSearch';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatCurrency, formatNumber } from '@/utils/numberFormatter';
import formatDateText from '@/utils/formatDateText';
import useUrlFilter from '@/hooks/useUrlFilter';

export default function SubTable({
  // Engine switch
  data,                        // If passed -> Engine B (Client Mode)
  queryKey,                    // If passed -> Engine A (Server Mode via TanStack Query)
  fetchFn,                     // Server fetch function: (params) => Promise<{ results, count }>
  
  // Identifiers & Layout
  title,
  icon,
  actions,                     // Action button slot in header
  columns = [],
  
  // Pagination & URL Sync
  pageSize: initialPageSize = 10,
  urlPrefix = '',              // e.g. "emp" -> ?emp_page=1&emp_search=...
  syncUrl = true,              // If false, uses pure React useState (ideal for modals)
  
  // Toolbar features
  searchable = false,
  searchPlaceholder = 'Search...',
  extraFilters,                // Extra filter inputs slot
  compact = false,
  emptyMessage = 'No records found.',
}) {
  const isServer = Boolean(fetchFn);
  const patchUrl = useUrlFilter();
  const searchParams = useSearchParams();

  // 1. Parameter key resolvers (with prefix)
  const pageParam = urlPrefix ? `${urlPrefix}_page` : 'page';
  const sizeParam = urlPrefix ? `${urlPrefix}_page_size` : 'page_size';
  const searchParam = urlPrefix ? `${urlPrefix}_search` : 'search';

  // 2. Local State (Used when syncUrl is false or as optimistic state)
  const urlPage = syncUrl ? parseInt(searchParams?.get(pageParam) || '1', 10) : 1;
  const urlPageSize = syncUrl ? parseInt(searchParams?.get(sizeParam) || String(initialPageSize), 10) : initialPageSize;
  const urlSearch = syncUrl ? searchParams?.get(searchParam) || '' : '';

  const [page, setPage] = useState(isNaN(urlPage) || urlPage < 1 ? 1 : urlPage);
  const [pageSize, setPageSize] = useState(urlPageSize);
  const [search, setSearch] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
      if (syncUrl) {
        patchUrl({
          [searchParam]: search.trim() || null,
          [pageParam]: null,
        });
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // 3. Engine A: Server-Side Query Execution
  const { data: serverResponse, isLoading: serverLoading } = useQuery({
    queryKey: [...(queryKey || ['subtable']), page, pageSize, debouncedSearch],
    queryFn: () => fetchFn({
      page,
      page_size: pageSize,
      search: debouncedSearch.trim() || undefined,
    }),
    enabled: isServer,
    placeholderData: (prev) => prev, // Zero-flicker table pagination!
  });

  // Normalize server response (handles DRF results, data.results, or raw array)
  const serverResults = serverResponse?.results || serverResponse?.data?.results || (Array.isArray(serverResponse) ? serverResponse : []);
  const serverTotalCount = serverResponse?.count ?? serverResults.length;
  const serverTotalPages = serverResponse?.total_pages ?? Math.ceil(serverTotalCount / pageSize) || 1;

  // 4. Engine B: Client-Side Data Slicing & Instant Fuzzy Search
  const clientFiltered = useMemo(() => {
    if (isServer) return [];
    const raw = Array.isArray(data) ? data : [];
    if (!debouncedSearch) return raw;

    const term = debouncedSearch.toLowerCase();
    return raw.filter((item) =>
      columns.some((col) => {
        const val = item[col.key];
        return val !== null && val !== undefined && String(val).toLowerCase().includes(term);
      })
    );
  }, [isServer, data, debouncedSearch, columns]);

  const clientResults = useMemo(() => {
    if (isServer) return [];
    const start = (page - 1) * pageSize;
    return clientFiltered.slice(start, start + pageSize);
  }, [isServer, clientFiltered, page, pageSize]);

  const totalRecords = isServer ? serverTotalCount : clientFiltered.length;
  const totalPages = isServer ? serverTotalPages : Math.ceil(totalRecords / pageSize) || 1;
  const activeRows = isServer ? serverResults : clientResults;
  const isLoading = isServer ? serverLoading : false;

  const handlePageChange = (newPage) => {
    setPage(newPage);
    if (syncUrl) {
      patchUrl({ [pageParam]: newPage === 1 ? null : newPage });
    }
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setPage(1);
    if (syncUrl) {
      patchUrl({ [sizeParam]: newSize, [pageParam]: null });
    }
  };

  return (
    <Card className="border shadow-none mb-3" style={{ borderRadius: '8px' }}>
      {/* Header Toolbar */}
      {(title || searchable || actions) && (
        <div className="card-header bg-transparent border-bottom py-2 d-flex align-items-center justify-content-between flex-wrap gap-2">
          {title && (
            <div className="d-flex align-items-center gap-2">
              {icon && <IconifyIcon icon={icon} className="text-primary fs-18" />}
              <h6 className="card-title mb-0 fw-semibold fs-14">{title}</h6>
              <span className="badge bg-light text-muted border fs-11">
                {totalRecords}
              </span>
            </div>
          )}

          <div className="d-flex align-items-center gap-2 ms-auto">
            {searchable && (
              <div style={{ maxWidth: '240px' }}>
                <TableSearch
                  value={search}
                  onChange={setSearch}
                  placeholder={searchPlaceholder}
                  size="sm"
                />
              </div>
            )}
            {extraFilters}
            {actions}
          </div>
        </div>
      )}

      {/* Table Body */}
      <div className="table-responsive">
        <Table hover className={`align-middle mb-0 ${compact ? 'table-sm' : ''}`}>
          <thead className="table-light">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`text-${col.align || 'start'} text-nowrap fs-12 fw-semibold text-muted`}
                  style={{ width: col.width }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && !activeRows.length ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-5">
                  <Spinner animation="border" size="sm" className="me-2 text-primary" />
                  <span className="text-muted fs-13">Loading data...</span>
                </td>
              </tr>
            ) : !activeRows.length ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-4 text-muted fs-13">
                  <IconifyIcon icon="solar:box-minimalistic-broken" className="fs-28 text-muted d-block mx-auto mb-1 opacity-50" />
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              activeRows.map((row, idx) => (
                <tr key={row.id || row.pk || idx}>
                  {columns.map((col) => {
                    const val = row[col.key];
                    let formattedVal = val ?? '—';

                    if (col.format === 'currency') formattedVal = formatCurrency(val);
                    else if (col.format === 'date') formattedVal = formatDateText(val);
                    else if (col.format === 'number') formattedVal = formatNumber(val);

                    return (
                      <td
                        key={col.key}
                        className={`text-${col.align || 'start'} fs-13 ${col.monospace ? 'font-monospace' : ''}`}
                      >
                        {col.render ? col.render(val, row, idx) : formattedVal}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      {/* Pagination Footer */}
      {totalRecords > 0 && (
        <div className="card-footer bg-transparent border-top py-2 px-3">
          <PaginationBar
            info={{
              currentPage: page,
              totalPage: totalPages,
              previousPage: page > 1 ? page - 1 : null,
              nextPage: page < totalPages ? page + 1 : null,
            }}
            pageSize={pageSize}
            onPage={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            compact={compact}
          />
        </div>
      )}
    </Card>
  );
}
```

---

## 6. Summary of Architectural Advantages

| Metric | Legacy Imperative Sub-Table | Universal `<SubTable />` |
| :--- | :--- | :--- |
| **Code per Sub-Table** | ~120–150 lines of states, handlers, effects, and math | **~15 lines** of declarative JSX configuration |
| **Data Engine** | Written separately for each API endpoint | Dual engine: handles server API or client in-memory automatically |
| **Flicker-Free Transitions** | Manual loading flags often blank out the table on page change | Built-in TanStack Query `placeholderData` keeps table visible |
| **URL Namespacing** | Conflicting query parameters (`?page=1`) | Isolated prefixes (`?emp_page=1`, `?items_page=2`) |
| **Modal Safe** | Broken browser back button caused by URL updates | `syncUrl={false}` ensures zero URL pollution inside modals |
| **Formatted Columns** | Writing inline `formatCurrency(...)` 20 times | Built-in declarative `format: 'currency'`, `date`, `number` |
