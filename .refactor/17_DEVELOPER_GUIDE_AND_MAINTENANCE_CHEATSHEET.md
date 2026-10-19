# 17. Developer Migration & Maintenance Guide

> **Audience:** Any frontend engineer building, modifying, or refactoring CRUD modules in this ERP.  
> **Golden Principle:** Standardized Lego bricks. Zero copy-pasting. Zero magic strings. Zero prop drilling. Strict Zero Fallbacks.

---

## 1. The Standard 3-Config Architecture

Every CRUD module in `src/app/(admin)/...` follows this clean, declarative directory layout:

```
src/app/(admin)/[category]/[module-name]/
├── config/
│   ├── module.config.js          # 1. Module descriptor (feature keys, API paths, filter keys)
│   ├── detail.config.js          # 2. Detail descriptor (header metadata, stats, grid sections, actions)
│   └── form.config.js            # 3. Form descriptor (Zod schema, grid layout, options resolvers)
├── schemas/                      # 3b. (Alternative/Companion) Dedicated Zod schema definitions
│   └── [module]Schema.js
├── modals/                       # (Optional) Dedicated modals if specialized custom layouts are needed
│   ├── Create[Module]Modal.jsx   # Built strictly with CrudModal + RHF components + useMutation
│   └── Edit[Module]Modal.jsx
├── utils/
│   └── [module]Api.js            # 4. HTTP API client (via createModuleApi)
├── hooks/
│   ├── use[Module]TableConfig.js # 5. Listing table columns & row actions
│   └── use[SubTable]TableConfig.js # 6. (Optional) Dedicated sub-table columns & actions
├── tabs/                         # 7. (Optional) Dedicated folder per tab for tabbed screens
│   ├── [tabKey1]/
│   │   ├── use[TabKey1]Data.js   # Tab-specific query/mutation hooks
│   │   └── [TabKey1]View.jsx     # Tab view component
│   └── [tabKey2]/
│       └── [TabKey2]View.jsx
├── page.jsx                      # 8. Listing page container (~25 lines via CrudListPage)
├── [id]/page.jsx                 # 9. Details page container (~30 lines via CrudDetailsPage)
└── __tests__/
    └── [module].test.js          # 10. Declarative tests (crudTestKit)
```
*(Notice: Modals can be rendered 100% config-driven via `form.config.js` with zero modal JSX files, OR via dedicated `modals/` built strictly upon `<CrudModal />` and `@/core` RHF components!)*

---

## 2. Core Architectural Rules (What NEVER To Do)

| Anti-Pattern (NEVER DO THIS) | The Canonical Way (ALWAYS DO THIS) | Why? |
| :--- | :--- | :--- |
| Writing raw string: `'employee-resignation-management'` | `FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT` | Zero typos, 100% IDE autocomplete, rename safety. |
| Fragmented imports (`@/components/crud/*`, `@/components/ui/*`, `@/utils/formatDateText`) | Import everything from `@/core` | Master Single Source of Truth; prevents test mock drift and path divergence. |
| Writing defensive guessing ladders (`record?.name || record?.title || record?.label || '—'`) | Strict explicit property access (`record?.title`) | **Strict Zero Fallbacks:** Prevents silent masking of missing data, schema drift, and API contract bugs. |
| Writing coercion fallbacks (`parseFloat(val) || 0`, `id || 1`) | Explicit validation and schema definitions | Enforces data integrity and strict types. |
| Writing raw boilerplate modals with manual `useState` & `<Controller>` | Use `CrudFormModal` (via `form.config.js`) OR `<CrudModal />` with `@/core` RHF inputs | 100% eliminates repetitive modal state synchronization, raw fetch, and Controller boilerplate. |
| Hardcoding `queryKey: 'my-custom-key'` | Auto-inherited from `defineModuleConfig` | Enforces unique TanStack Query keys across ERP. |
| Manually writing a `components/*Filters.jsx` file | `filterKeys: ['employee', 'status']` in config | `CrudFilterBar` auto-renders filters, caches, and badges. |
| Writing inline column definitions inside Details/Tab JSX | Dedicated `hooks/use[SubTable]TableConfig.js` | Keeps view components under 50 lines; separates view layout from column specs. |
| Un-namespaced sub-table query params (`?page=1&search=...`) | `${tableKey}_page`, `${tableKey}_search` via `useSubTableState` | Prevents sub-tables from clobbering parent table pagination and state. |
| Destructive tab switching (wiping other URL parameters) | `useTabNavigation` / `CrudTabs` with `preserveQuery: true` | Retains user search, filter, and sub-table states across tab transitions. |
| Hardcoded tab access without RBAC fallback | `checkTabPermission` with auto-redirect in `useTabNavigation` | Deep links to unauthorized or nonexistent tabs gracefully redirect to first valid tab. |
| Writing raw `<Form.Group>` and `isInvalid` markup | Config-driven fields in `form.config.js` | Standardized typography, auto-error labels, zero boilerplate. |
| Calling raw `fetch()` or `tokenManager.getToken()` | `http.get`, `http.post`, `http.patch` | Transparent silent token refresh on 401 & multipart auto-detect. |
| Manual download handlers with imperative `fetch` / `<a download>` | `downloadBlob(url, filename)` from `@/core` | Handles blob conversion, Content-Disposition headers, and toasts. |

---

## 3. Developer How-To Cookbooks

### Cookbook 1: How to Add or Change a Filter on a Listing Page

1. Open `config/module.config.js`.
2. Add the dropdown key to `filterKeys`:
   ```javascript
   export const RESIGNATION_CONFIG = defineModuleConfig(
     FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT,
     {
       // Simply list the filters needed:
       filterKeys: ['employee', 'notice_period_type', 'status'],
       ...
     }
   );
   ```
3. If the dropdown key is not yet in `src/config/dropdownRegistry.js`, add its mapping there once:
   ```javascript
   // src/config/dropdownRegistry.js
   my_new_type: {
     apiKey: 'my_new_type',
     responseKey: 'my_new_type',
     queryParamKey: 'my_new_type_id',
     label: 'My New Filter',
     placeholder: 'Select...',
   }
   ```
4. **Done!** `CrudListPage` automatically parses `?my_new_type_id=` from the URL, renders the dropdown, caches data, and manages active filter badges.

---

### Cookbook 2: How to Add a New Field to Create / Edit Form

No modal JSX files to touch! Everything is declarative in `config/form.config.js`:

1. **Step 1: Update Zod Schema (`config/form.config.js`)**:
   ```javascript
   export const resignationSchema = z.object({
     ...
     notice_date: z.string().min(1, 'Notice date is required.'),
   });
   ```
2. **Step 2: Add Field Descriptor in `sections[].fields`**:
   ```javascript
   {
     name: 'notice_date',
     label: 'Notice Date',
     type: 'date',
     required: true,
     colSpan: 1, // 1 column out of 2 in a 2-column grid
   }
   ```
3. **Done!** Real-time client validation, red error borders, required asterisks (`*`), server-side error mapping, and form population in edit mode work automatically.

---

### Cookbook 3: How to Add or Modify Actions on Details Page

1. Open `config/detail.config.js`.
2. Add the action key to `actions`:
   ```javascript
   export const myModuleDetailConfig = {
     ...
     actions: ['edit', 'submit', 'cancel', 'approve', 'reject', 'history', 'delete'],
   };
   ```
3. **Done!** `CrudDetailsPage` and `DetailsHeader` automatically:
   - Checks user RBAC permissions for `'approve'`.
   - Evaluates backend state flags (`record.can_approve`).
   - Places primary workflow actions outside as prominent buttons and secondary actions inside the "Actions ▾" dropdown menu.
   - Enforces confirmation modals on destructive/state-changing mutations.

---

### Cookbook 4: How to Add a New Table Column

1. Open `hooks/use[Module]TableConfig.js`.
2. Import formatters directly from `@/core` and add a column object:
   ```javascript
   import { StatusBadge, formatCurrency, formatDateText } from '@/core';

   {
     key: 'base_amount',
     label: 'Base Amount',
     render: (val) => formatCurrency(val),
   }
   ```
3. **Done!** The table renders the column with automatic typography, alignment, and dark mode compliance.

---

### Cookbook 5: How to Add a Sub-Table to a Details Page or Tab

1. **Create Table Config Hook (`hooks/use[SubTable]TableConfig.js`)**:
   ```javascript
   import { useMemo } from 'react';
   import { StatusBadge } from '@/core';

   export function useAssignedEmployeesTableConfig() {
     const columns = useMemo(() => [
       { key: 'employee_id', label: 'Employee ID' },
       { key: 'employee_name', label: 'Name' },
       { key: 'status', label: 'Status', render: (val) => <StatusBadge value={val} /> },
     ], []);

     const searchKeys = useMemo(() => ['employee_name', 'employee_id'], []);

     return { columns, searchKeys, searchPlaceholder: 'Search employees...' };
   }
   ```
2. **Render in View with `useSubTableState` and `CrudSubTable`**:
   ```jsx
   import { CrudSubTable, useSubTableState } from '@/core';
   import { useAssignedEmployeesTableConfig } from '../hooks/useAssignedEmployeesTableConfig';

   export default function AssignedEmployeesTab({ employees = [] }) {
     const tableConfig = useAssignedEmployeesTableConfig();
     const subTableState = useSubTableState('emp', { data: employees });

     return (
       <CrudSubTable
         tableKey="emp"
         data={subTableState.paginatedData}
         tableConfig={tableConfig}
         state={subTableState}
         handlers={subTableState.handlers}
       />
     );
   }
   ```
3. **Done!** URL synchronization (`?emp_page=1&emp_search=...`), client-side in-memory search/pagination, and responsive table styling are fully automated.

---

### Cookbook 6: How to Add a Tabbed Layout

1. **Define Tabs in `config/tabs.config.js` or in Details Page**:
   ```javascript
   import OverviewTab from '../tabs/overview/OverviewView';
   import EmployeesTab from '../tabs/employees/EmployeesView';

   export const myTabs = [
     {
       key: 'overview',
       label: 'Overview',
       icon: 'solar:document-text-broken',
       component: OverviewTab,
     },
     {
       key: 'employees',
       label: 'Assigned Employees',
       icon: 'solar:users-group-two-rounded-broken',
       badge: (record) => record?.assigned_employees?.length,
       permission: 'view',
       component: EmployeesTab,
     },
   ];
   ```
2. **Render in Details Page via Children**:
   ```jsx
   <CrudDetailsPage
     config={MY_CONFIG}
     detailConfig={MY_DETAIL_CONFIG}
     api={myApi}
   >
     {({ record, companyId, refetch }) => (
       <CrudTabs
         tabs={myTabs}
         record={record}
         companyId={companyId}
         refetch={refetch}
       />
     )}
   </CrudDetailsPage>
   ```
3. **Done!** Non-destructive URL query preservation, RBAC auto-redirect, dynamic badge evaluation, and lazy mounting work out of the box.

---

## 4. The Canonical Listing Page Template (`page.jsx`)

Keep `page.jsx` strictly under 30–45 lines. `CrudListPage` supports two canonical modal patterns:

### Option A: 100% Config-Driven Form (`formConfig`)
Ideal when standard responsive form grids declared in `config/form.config.js` fulfill the module's requirements (zero modal files):

```jsx
'use client';

import React from 'react';
import { CrudListPage } from '@/core';
import { MODULE_CONFIG } from './config/module.config';
import { moduleApi } from './utils/moduleApi';
import { moduleFormConfig } from './config/form.config';
import { useModuleTableConfig } from './hooks/useModuleTableConfig';

export default function ModuleListingPage() {
  const tableConfig = useModuleTableConfig({ basePath: MODULE_CONFIG.basePath });

  return (
    <CrudListPage
      config={MODULE_CONFIG}
      api={moduleApi}
      tableConfig={tableConfig}
      formConfig={moduleFormConfig}
    />
  );
}
```

### Option B: Dedicated Modals (`CreateModal` & `EditModal`)
Ideal when the module features custom multi-column calculations, live tables, or specialized UI requirements (modals powered by `<CrudModal />` and `@/core` inputs):

```jsx
'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { MODULE_CONFIG } from './config/module.config';
import { moduleApi } from './utils/moduleApi';
import { useModuleTableConfig } from './hooks/useModuleTableConfig';
import CreateModuleModal from './modals/CreateModuleModal';
import EditModuleModal from './modals/EditModuleModal';

export default function ModuleListingPage() {
  const crud = useCrudList(MODULE_CONFIG, moduleApi, {
    recordLabel: (row) => row?.title || 'Record',
  });
  const { columns } = useModuleTableConfig();

  return (
    <CrudListPage
      config={MODULE_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateModuleModal {...modalProps} companyId={crud.company} onSuccess={crud.refetch} />
      )}
      EditModal={(modalProps) => (
        <EditModuleModal {...modalProps} onSuccess={crud.refetch} />
      )}
    />
  );
}
```

---

## 5. The Canonical Details Page Template (`[id]/page.jsx`)

Keep `[id]/page.jsx` strictly under 35 lines:

```jsx
'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { MODULE_CONFIG } from '../config/module.config';
import { moduleDetailConfig } from '../config/detail.config';
import { moduleFormConfig } from '../config/form.config';
import { moduleApi } from '../utils/moduleApi';

export default function ModuleDetailsPage() {
  return (
    <CrudDetailsPage
      config={MODULE_CONFIG}
      detailConfig={moduleDetailConfig}
      formConfig={moduleFormConfig}
      api={moduleApi}
    />
  );
}
```

---

## 6. How to Write Automated Tests for Any Module (`crudTestKit`)

In `__tests__/[module].test.js`, write ~30 lines:

```javascript
import { describe } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MODULE_CONFIG } from '../config/module.config';
import { moduleApi } from '../utils/moduleApi';
import { moduleFormConfig } from '../config/form.config';

describe('My Module Test Suite', () => {
  // 1. Config Test: Verifies registry registration, base path, actions
  testModuleConfig(MODULE_CONFIG);

  // 2. API Contract Test: Verifies HTTP verbs, URL paths, parameter serialization
  testCrudApi(moduleApi, {
    basePath: MODULE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Schema Test: Verifies valid cases and error messages for invalid inputs
  testZodSchema(moduleFormConfig.schema, {
    validPayload: { name: 'Valid Item', code: 'ITM-01' },
    invalidCases: [
      {
        description: 'missing name',
        payload: { code: 'ITM-01' },
        expectedPath: 'name',
        expectedError: 'required',
      },
    ],
  });
});
```

Run test via terminal:
```powershell
npx vitest run "src/app/(admin)/path/to/module/__tests__/module.test.js"
```

---

## 7. Migration Checklist for Future Modules

When migrating any legacy module:
- [ ] 1. Register in `src/config/featuresRegistry.js` under `FEATURE_KEYS`.
- [ ] 2. Create `config/module.config.js` with `defineModuleConfig`.
- [ ] 3. Create `config/detail.config.js` (header actions, stats, grid sections).
- [ ] 4. Create `config/form.config.js` (Zod schemas, grid layout, options resolvers).
- [ ] 5. Create API service in `utils/[module]Api.js` with `createModuleApi`.
- [ ] 6. Create listing table config in `hooks/use[Module]TableConfig.js` with formatters from `@/core`.
- [ ] 7. (If sub-tables exist): Create `hooks/use[SubTable]TableConfig.js` with namespaced URL protocol.
- [ ] 8. (If tabs exist): Create `tabs/[tabKey]/` subfolders with archetype hooks and views.
- [ ] 9. Refactor `page.jsx` using `<CrudListPage />` (~25–35 lines). Delete legacy ad-hoc filters, and wire forms either via declarative `formConfig` or standardized modals in `modals/` built with `<CrudModal />` and `@/core` RHF components.
- [ ] 10. Refactor `[id]/page.jsx` using `<CrudDetailsPage />` (~30 lines).
- [ ] 11. Add `__tests__/[module].test.js` using `crudTestKit` and run `npx vitest run`.
- [ ] 12. Verify page, forms, and actions in browser on localhost:3000.

