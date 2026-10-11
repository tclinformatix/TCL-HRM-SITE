# 06. Module Config & Permissions DRY Architecture

## 1. Problem Statement: Static String Repetition

Currently, for every single module, the same keys, strings, and parameters are copy-pasted statically in 6 to 8 different files:

### 1. Feature & Permission Strings:
* `const FEATURE_NAME = 'employee-salary-increment-management'` is hardcoded in:
  * `page.jsx` (for `useModulePermissions`)
  * `page.jsx` (for `<PageAccessGuard featureName={FEATURE_NAME}>`)
  * Sub-pages (e.g. `[id]/page.jsx`)
  * Menu configuration (`src/helpers/Menu.js`)
* Action strings `['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model']` are manually written in:
  * `useModulePermissions` call
  * `Filters.jsx` (`canCreate={can.create}`, `canAudit={can.auditViewModel}`)
  * `useTableConfig.js` (`visible: can.view !== false`, `visible: can.auditView !== false`)
  * Modals and Action bars

### 2. Search & Filter Keys:
* Search placeholder (`"Search by name or employee id..."`) is repeated in `page.jsx`, `SmartTableSection`, and filter components.
* Query parameter keys (`'employee_id'`, `'status'`, `'company_id'`, `'page'`, `'page_size'`) are hardcoded in:
  * The API fetch function
  * `page.jsx` URL synchronization
  * The Filter component `onFilterChange('employee_id', ...)`
  * `useDependencyDropdowns` configuration
  * Active filter badge calculation

**The Consequence:** A single typo in `'employee_id'` or `'audit-view-model'` causes silent permission failures, broken URL state, or filtering bugs that are difficult to trace.

---

## 2. The Architectural Solution: Unified Module Descriptor (`moduleConfig`)

Instead of scattering static strings across 8 files, every module defines **one single configuration descriptor** (`module.config.js`):

```javascript
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/module.config.js

export const SALARY_INCREMENT_CONFIG = {
  // Identity & Navigation
  featureName: 'employee-salary-increment-management',
  modelName: 'Salary Increment',
  basePath: '/salary-appraisal/employee-salary-increment-management',
  title: 'Employee Salary Increment Management',
  subName: 'Salary Appraisal',

  // TanStack Query Cache Key
  queryKey: 'salary-increments',

  // Standard Actions Required by this Module
  actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],

  // Filters to display on the listing page (references DROPDOWN_REGISTRY)
  filterKeys: ['employee', 'status'],

  // Search Configuration
  search: {
    param: 'search',
    placeholder: 'Search by employee name or ID...',
  },
};
```

---

## 3. How the Lego Bricks Consume `moduleConfig` Automatically

Because all metadata is in `moduleConfig`, **no static strings need to be written anywhere else in the module**:

### 1. Automatic Permissions Hook (`useFeaturePermissions(config)`)
```javascript
export function useFeaturePermissions(config) {
  // Automatically checks the actions declared in config.actions for config.featureName
  return useModulePermissions(config.featureName, config.actions);
}
```
* The developer never types `'view'` or `'audit-view-model'` as strings again.

---

### 2. Guard Component Uses Config Directly
```jsx
// page.jsx
<ModuleGuard config={SALARY_INCREMENT_CONFIG}>
  {/* Page content */}
</ModuleGuard>
```
* `<ModuleGuard>` verifies pre-resolved permissions (zero duplicate network calls), handles loading/error boundaries, and renders AccessDeniedCard or children.

---

### 3. Filter Bar Uses Config Directly
Instead of manually typing filter keys:
```jsx
<CrudFilterBar
  config={SALARY_INCREMENT_CONFIG}
  company={company}
  onCompanyChange={handleCompanyChange}
  filtersState={filtersState}
/>
```
* **What `<CrudFilterBar>` does automatically:**
  * Reads `config.filterKeys` (`['employee', 'status']`).
  * Pulls `employee_id` and `status` query keys from `DROPDOWN_REGISTRY`.
  * Checks `can.create` and `can.auditViewModel` automatically.
  * Sets the search placeholder from `config.search.placeholder`.
  * Wires reset and filter-chip removals without hardcoded keys.

---

### 4. Table Action Permissions Automated
In `TableView` or `useTableConfig`:
Instead of manually checking `visible: can.view !== false` on every button:

```javascript
export const createStandardActions = (can, callbacks = {}) => [
  {
    key: 'view',
    visible: Boolean(can.view),
    onClick: callbacks.onView,
  },
  {
    key: 'edit',
    visible: Boolean(can.update),
    onClick: callbacks.onEdit,
  },
  {
    key: 'delete',
    visible: Boolean(can.delete),
    onClick: callbacks.onDelete,
  },
  {
    key: 'history',
    visible: Boolean(can.auditView || can.auditViewModel),
    onClick: callbacks.onHistory,
  },
];
```
* Standard actions map directly to RBAC permissions automatically.

---

### 5. High-Level Listing Page (`page.jsx`) Becomes 15 Lines:

```jsx
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/page.jsx
'use client';

import { CrudListPage } from '@/components/crud/CrudListPage';
import { SALARY_INCREMENT_CONFIG } from './module.config';
import { salaryIncrementApi } from './utils/api';
import { columns } from './columns';
import CreateSalaryIncrementModal from './modals/CreateSalaryIncrementModal';

export default function SalaryIncrementManagementPage() {
  return (
    <CrudListPage
      config={SALARY_INCREMENT_CONFIG}
      api={salaryIncrementApi}
      columns={columns}
      CreateModal={CreateSalaryIncrementModal}
      onRowClick={(row, router) => router.push(`${SALARY_INCREMENT_CONFIG.basePath}/${row.id}`)}
    />
  );
}
```

---

## 4. Summary of DRY Benefits

| Before | After (With `moduleConfig`) |
|---|---|
| `FEATURE_NAME` string copied in 4 files | Defined **once** in `module.config.js` |
| `['view', 'create', ...]` actions array in 3 files | Defined **once** in `module.config.js` |
| Search placeholder copied in 3 components | Defined **once** in `module.config.js` |
| Filter query param keys (`employee_id`, etc.) in 4 files | Pulled automatically from `DROPDOWN_REGISTRY` |
| Table action permission checks (`can.view`, `can.audit`) | Standardized via `createStandardActions(can)` |
| Risk of typo causing silent bug | **Eliminated** (single source of truth) |
