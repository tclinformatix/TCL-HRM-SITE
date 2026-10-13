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

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { SALARY_INCREMENT_CONFIG } from './config/module.config';
import { salaryIncrementApi } from './utils/api';
import { useSalaryIncrementTableConfig } from './hooks/useTableConfig';
import CreateSalaryIncrementModal from './modals/CreateSalaryIncrementModal';

export default function SalaryIncrementManagementPage() {
  const router = useRouter();

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(SALARY_INCREMENT_CONFIG);

  // 2. Universal CRUD list engine (URL sync, filter mapping, pagination, TanStack Query, recordActions)
  const crud = useCrudList(SALARY_INCREMENT_CONFIG, salaryIncrementApi, {
    recordLabel: (row) => row?.employee_name || 'Salary Increment',
  });

  // 3. Modals & Actions (actions can be concise string array: ['view', 'history', 'delete'])
  const createModal = useModal();

  const { columns, actions } = useSalaryIncrementTableConfig();

  return (
    <ModuleGuard
      config={SALARY_INCREMENT_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_INCREMENT_CONFIG.title} />

      <Row>
        <Col xl={12}>
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
          />

          <SmartTableSection
            title="Salary Increment Requests"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={crud.handleView}
            {...crud.tableProps}
          />
        </Col>
      </Row>

      <CreateSalaryIncrementModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      <ModuleActionModals recordActions={crud.recordActions} />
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

---

## 7. Zero-Boilerplate Table Actions & Auto-Resolved Permissions

Historically, listing pages and table configs required extensive boilerplate to declare row actions, prop-drill handlers, and gate permissions:

```javascript
// ❌ Legacy repetitive boilerplate
const { columns, actions } = useTableConfig({
  onView: crud.handleView,
  onHistory: crud.onRowHistory,
  onDelete: crud.onDelete,
});

// Inside useTableConfig.js:
const actions = useMemo(() => [
  { key: 'view', onClick: (row) => onView?.(row) },
  { key: 'edit', visibleWhen: () => can?.update, onClick: (row) => onEdit?.(row) },
  { key: 'history', onClick: (row) => onHistory?.(row) },
  { key: 'delete', visibleWhen: () => can?.delete, onClick: (row) => onDelete?.(row) },
], [onView, onEdit, onHistory, onDelete, can]);
```

### The Streamlined Architecture:

1. **Automatic RBAC Resolution:**
   `TableView.jsx` automatically enforces standard RBAC permissions based on `action.key`:
   - `'view'` ➔ checks `can.view`
   - `'edit'` ➔ checks `can.update`
   - `'delete'` ➔ checks `can.delete`
   - `'history'` ➔ checks `can.auditView`
   - `'clone'` ➔ checks `can.create`
   
   **Never pass redundant `visibleWhen: () => can?.update`**. `visibleWhen` is reserved exclusively for row-specific business logic (e.g. `(row) => row.status === 'draft'`).

2. **Concise String Action Arrays:**
   `TableView` and `SmartTableSection` accept simple string arrays:
   ```javascript
   // In useTableConfig.js:
   const actions = useMemo(() => ['view', 'history'], []);
   return { columns, actions };
   ```

3. **Auto-Wired Handlers via `crud.tableProps`:**
   `useCrudList` automatically bundles standard handlers in `crud.tableProps`:
   ```javascript
   actionHandlers: {
     view: recordActions?.handleView,
     history: recordActions?.recordHistoryModal?.show,
     delete: recordActions?.deleteConfirmModal?.show,
   }
   ```
   So `<SmartTableSection columns={columns} actions={actions} {...crud.tableProps} />` executes `handleView`, `recordHistoryModal`, and `deleteConfirmModal` automatically with zero page-level wiring.

4. **Handling Custom Modals (e.g. Edit Modal):**
   When an edit modal is present, pass `onEdit` directly:
   ```jsx
   <SmartTableSection
     columns={columns}
     actions={['view', 'edit', 'history', 'delete']}
     onEdit={handleOpenEdit}
     {...crud.tableProps}
   />
   ```
   Or mix strings with custom action objects:
   ```javascript
   const actions = ['view', { key: 'edit', onClick: handleOpenEdit }, 'history', 'delete'];
   ```
