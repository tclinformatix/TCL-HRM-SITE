# ERP Module Refactoring Specification & Blueprint
> **Purpose:** Hand this specification to any developer or AI coding agent to refactor any existing ERP module into the modernized, standardized, declarative architecture established in this codebase.

---

## 1. Executive Summary & Architectural Goals

The legacy architecture in this codebase resulted in modules with **1,500 to 2,500 lines of boilerplate** spread across disconnected API files, giant modals with hundreds of lines of `useState`, manual validation, and repetitive page glue.

### Target State:
1. **Under 60–120 lines total** per module across all files.
2. **Single Master Source of Truth (`@/core`):** Import all core components, hooks, UI primitives, and formatters directly from `@/core`.
3. **The 3-Config Standard:** Every module is defined by 3 declarative descriptors:
   - `config/module.config.js`: Feature keys, API endpoints, filter keys, list search/columns.
   - `config/detail.config.js`: Header metadata, summary stats badges, detail grid sections & fields, header actions.
   - `config/form.config.js`: Zod schema, grid layout, field definitions, dynamic options resolvers.
4. **Universal Form Engine (`CrudFormModal`, `CrudFormCard`):** 100% eliminates custom modal JSX files. Forms are driven by `form.config.js`.
5. **Universal Sub-Table Engine (`CrudSubTable` & `useSubTableState`):** Namespaced URL protocol (`${tableKey}_page`), dedicated hook convention (`use[SubTable]TableConfig.js`), zero inline column boilerplate.
6. **Universal Tab Engine (`CrudTabs` & `useTabNavigation`):** Non-destructive URL sync, autonomous RBAC validation, auto-fallback redirect on unauthorized tabs, dynamic badge evaluators, per-tab `headerActions`, and `tabs/[tabKey]/` directory convention.
7. **Ultra-Clean Page Containers (`CrudListPage` & `CrudDetailsPage`):** Standard listing and details pages become concise 20–40 line declarations.
8. **Strict Safety & Contract Integrity (Strict Zero Fallbacks):**
   - Zero guessing ladders (`record?.name || record?.title || record?.label || '—'`).
   - Zero defensive coercion fallbacks (`parseFloat(x) || 0`, `|| 1` on IDs).
   - Strict respect for backend permission flags (`can_edit`, `can_submit`, `can_cancel`).
   - Dynamic toast messages from backend responses (`data?.detail || data?.message || data?.msg`).

---

## 2. Standard Directory & Module Archetypes

Modules in this ERP fall into one of two standardized architectural archetypes depending on data density:

### Archetype A: Full Workflow / Lifecycle Module (with Dedicated Details Page)
Used for entities with approval workflows, state machines, audit trails, signatories, sub-tables, and multi-tab layouts (e.g. Resignations, Terminations, Salary Increment Management, Company Salary Appraisal Settings).
* **Row Click Behavior:** Navigates to `/category/module-name/[id]`
* **Folder Structure:**
```text
src/app/(admin)/<category>/<module-name>/
├── config/
│   ├── module.config.js                 # Central module metadata, API paths, filter keys, table columns
│   ├── detail.config.js                 # Header actions, stats cards, detail grid sections & fields
│   └── form.config.js                   # Zod schema, form sections, grid layouts, options resolvers
├── schemas/                             # (Dedicated Schema Option) Central Zod validation schemas
│   └── <name>Schema.js
├── modals/                              # (Dedicated Modals Option) When custom layout or live calculation is needed
│   ├── Create<Name>Modal.jsx            # Built strictly with CrudModal + @/core RHF suite + useMutation
│   └── Edit<Name>Modal.jsx
├── utils/
│   └── <name>Api.js                     # REST API client via httpClient & createModuleApi
├── hooks/
│   ├── use<Name>TableConfig.js          # Listing table columns, badges, row action dropdown
│   └── use<SubTable>TableConfig.js      # (Optional) Sub-table columns & actions for child grids
├── tabs/                                # (Optional) Multi-tab folder convention for tabbed screens
│   ├── [tabKey1]/
│   │   ├── use[TabKey1]Data.js          # Tab-specific queries/mutations
│   │   └── [TabKey1]View.jsx            # Tab view component
│   └── [tabKey2]/
│       └── [TabKey2]View.jsx
├── page.jsx                             # Listing page container (~25 lines via CrudListPage)
├── [id]/page.jsx                        # Dedicated details page container (~30 lines via CrudDetailsPage)
└── __tests__/
    └── <name>.test.js                   # Contract and unit test suite (via testKit)
```
*(Notice: Forms can be 100% config-driven via `form.config.js` with zero modal files, OR powered by dedicated `modals/` built strictly upon `<CrudModal />` and `@/core` RHF inputs!)*

### Archetype B: Configuration / Master Data Module (Modal-Based Quick View)
Used for compact master records, configuration tiers, settings, and lookup types with simple attribute sets that do not warrant a separate URL route (e.g. Salary Grades, Bonus Types, Allowance Types, Deduction Types).
* **Row Click Behavior:** Opens detail modal or quick view in place (`isNavigation={false}`)
* **Folder Structure (No `[id]` folder):**
```text
src/app/(admin)/<category>/<module-name>/
├── config/
│   ├── module.config.js                 # Central module metadata, API paths, filter keys
│   ├── detail.config.js                 # Sections for detail modal
│   └── form.config.js                   # Zod schema, sections, options resolvers
├── utils/
│   └── <name>Api.js                     # REST API client via httpClient & createModuleApi
├── hooks/
│   └── use<Name>TableConfig.js          # Table columns, badges, row action dropdown
├── page.jsx                             # Listing page container (isNavigation={false})
└── __tests__/
    └── <name>.test.js                   # Contract and unit test suite (via testKit)
```

---

## 3. Step-by-Step Implementation Guide

---

### Step 1: Register in Features Registry & Module Config

1. Open `src/config/featuresRegistry.js` and ensure the module is registered in `FEATURE_KEYS` and `FEATURES_REGISTRY`:
   ```javascript
   export const FEATURE_KEYS = {
     // ...
     MY_MODULE: 'my-module-name',
   };

   // Register in HRM_FEATURES (automatically gets isHrm: true) or ERP_FEATURES (isHrm: false)
   export const HRM_FEATURES = defineFeatureGroup(true, {
     [FEATURE_KEYS.MY_MODULE]: {
       key: FEATURE_KEYS.MY_MODULE,
       label: 'My Module Title',
       url: '/my-category/my-module-name',
       category: 'My Category',
       parentKey: 'my-category',
       icon: 'solar:document-text-broken',
       keywords: ['search', 'keywords'],
       actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view'],
     },
   });
   ```

2. Create `config/module.config.js` (`isHrm` is automatically inherited from the registry — never pass it manually!):
   ```javascript
   import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

   export const MY_MODULE_CONFIG = defineModuleConfig(
     FEATURE_KEYS.MY_MODULE,
     {
       modelName: 'My Entity Name',
       apiBasePath: '/api/my-category/my-module-endpoint',
       filterKeys: ['employee', 'status'], // Automatically generates cascading filter bar
       search: {
         param: 'search',
         placeholder: 'Search by title or ID...',
       },
     }
   );

   export default MY_MODULE_CONFIG;
   ```

---

### Step 2: Create the API Client via Factory

Create `utils/<name>Api.js` using `createModuleApi`. Standard CRUD endpoints (`get`, `getById`, `create`, `update`, `delete`, `submit`, `cancel`, `reverse`, `approve`, `reject`, `getHistory`, `getUtils`) are automatically generated:

```javascript
import { createModuleApi } from '@/utils/apiFactory';
import { MY_MODULE_CONFIG } from '../config/module.config';

export const myModuleApi = createModuleApi(
  MY_MODULE_CONFIG.apiBasePath,
  (client, base) => ({
    // Optional custom endpoints:
    // getCustomData: (params) => client.get(`${base}/custom/`, { params }),
  })
);

export default myModuleApi;
```

---

### Step 3: Define Detail Configuration (`config/detail.config.js`)

Create `config/detail.config.js` for the detail view header, stats, and sections:

```javascript
import { formatDateText, StatusBadge } from '@/core';

export const myModuleDetailConfig = {
  // Title / Subtitle resolution
  title: (record) => record?.title,
  subtitle: (record) => `ID #${record?.id}`,
  status: (record) => record?.status_display,

  // Stat summary cards rendered at the top of the detail page
  stats: [
    {
      label: 'Total Amount',
      icon: 'solar:dollar-broken',
      value: (record) => record?.total_amount,
      variant: 'primary',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status_display} />,
    },
  ],

  // Header action buttons
  actions: ['approve', 'reject', 'edit', 'submit', 'cancel', 'history', 'delete'],

  // Detail sections grid
  sections: [
    {
      title: 'General Information',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Title', key: 'title' },
        { label: 'Description', key: 'description' },
        { label: 'Created At', key: 'created_at', render: (val) => formatDateText(val) },
      ],
    },
  ],
};

export default myModuleDetailConfig;
```

---

### Step 4: Define Form Configuration & Zod Schema (`config/form.config.js`)

Create `config/form.config.js` to power the Universal Form Engine (`CrudFormModal`, `CrudFormCard`). **No custom modal JSX files are required!**

```javascript
import { z } from 'zod';

export const myModuleSchema = z.object({
  employee: z.coerce.string().min(1, 'Employee selection is required.'),
  title: z.string().min(1, 'Title is required.'),
  amount: z.coerce.number().min(1, 'Amount must be greater than zero.'),
  remarks: z.string().optional().or(z.literal('')),
});

export const editMyModuleSchema = myModuleSchema.extend({
  employee: z.coerce.string().optional().or(z.literal('')),
});

export const myModuleFormConfig = {
  schema: myModuleSchema,
  editSchema: editMyModuleSchema,
  sections: [
    {
      title: 'Basic Information',
      columns: 2, // 2-column responsive grid
      fields: [
        {
          name: 'employee',
          label: 'Employee',
          type: 'select',
          required: true,
          colSpan: 2,
          optionsResolver: (utils) => utils?.employee || [],
          disableWhen: ({ isEdit }) => isEdit, // Immutable in edit mode
        },
        {
          name: 'title',
          label: 'Title',
          type: 'text',
          required: true,
        },
        {
          name: 'amount',
          label: 'Amount',
          type: 'currency',
          required: true,
        },
        {
          name: 'remarks',
          label: 'Remarks',
          type: 'textarea',
          colSpan: 2,
        },
      ],
    },
  ],
};

export default myModuleFormConfig;
```

---

### Step 5: Configure Listing Table Columns & Actions

Create `hooks/use<Name>TableConfig.js`:
* Import all formatters and UI components directly from `@/core`.
* Standard RBAC permissions (`can.update`, `can.delete`, `can.auditView`, `can.view`) are automatically evaluated.
* Standard handlers (`view`, `history`, `delete`) are automatically wired.

```javascript
import { useMemo } from 'react';
import { StatusBadge, TableLink, formatDateText, formatCurrency } from '@/core';

export function useMyModuleTableConfig({ basePath }) {
  const columns = useMemo(() => [
    {
      key: 'id',
      label: 'ID',
      render: (val) => <span className="font-monospace fw-semibold">#{val}</span>,
    },
    {
      key: 'title',
      label: 'Title',
      render: (val, row) => (
        <TableLink basePath={basePath} id={row?.id} subText={row?.description}>
          {val}
        </TableLink>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (val) => formatCurrency(val),
    },
    {
      key: 'status_display',
      label: 'Status',
      render: (val) => <StatusBadge value={val} />,
    },
    {
      key: 'created_at',
      label: 'Created At',
      render: (val) => formatDateText(val),
    },
  ], [basePath]);

  const actions = useMemo(() => ['view', 'edit', 'history', 'delete'], []);

  return { columns, actions };
}

export default useMyModuleTableConfig;
```

---

### Step 6: Assemble Listing Page (`page.jsx`)

With `CrudListPage` from `@/core`, the listing page is concise, fully featured, and requires zero manual modal files:

```jsx
'use client';

import React from 'react';
import { CrudListPage } from '@/core';
import { MY_MODULE_CONFIG } from './config/module.config';
import { myModuleApi } from './utils/myModuleApi';
import { myModuleFormConfig } from './config/form.config';
import { useMyModuleTableConfig } from './hooks/useMyModuleTableConfig';

export default function MyModuleListPage() {
  const tableConfig = useMyModuleTableConfig({ basePath: MY_MODULE_CONFIG.basePath });

  return (
    <CrudListPage
      config={MY_MODULE_CONFIG}
      api={myModuleApi}
      tableConfig={tableConfig}
      formConfig={myModuleFormConfig}
    />
  );
}
```

---

### Step 7: Assemble Details Page (`[id]/page.jsx`)

With `CrudDetailsPage` from `@/core`, details pages are robust and declarative. Sub-tables and tabs can be seamlessly added via children render-prop:

```jsx
'use client';

import React from 'react';
import { CrudDetailsPage, CrudTabs } from '@/core';
import { MY_MODULE_CONFIG } from '../config/module.config';
import { myModuleDetailConfig } from '../config/detail.config';
import { myModuleFormConfig } from '../config/form.config';
import { myModuleApi } from '../utils/myModuleApi';

export default function MyModuleDetailsPage() {
  return (
    <CrudDetailsPage
      config={MY_MODULE_CONFIG}
      detailConfig={myModuleDetailConfig}
      formConfig={myModuleFormConfig}
      api={myModuleApi}
    />
  );
}
```

If the details page contains sub-tabs or child tables, render them via children:

```jsx
<CrudDetailsPage
  config={MY_MODULE_CONFIG}
  detailConfig={myModuleDetailConfig}
  formConfig={myModuleFormConfig}
  api={myModuleApi}
>
  {({ record, companyId, refetch }) => (
    <CrudTabs tabs={tabs} record={record} companyId={companyId} refetch={refetch} />
  )}
</CrudDetailsPage>
```

---

### Step 8: Tabbed Layouts & Sub-Tables Convention

#### 1. Universal Tab Engine (`CrudTabs` & `useTabNavigation`)
- **Non-Destructive URL Sync:** Preserves active filters, search queries, and sub-table params when switching tabs.
- **Autonomous RBAC Validation:** If a tab has `permission: 'some_action'`, it validates against user permissions. If an unauthorized or invalid tab is requested in the URL, `useTabNavigation` automatically redirects to the first authorized tab.
- **Badge Evaluator:** Supports static count or dynamic function `badge: (record) => record?.items?.length`.
- **Per-Tab Header Actions:** Provide a `headerActions` slot to render tab-specific CTA buttons directly in the tab header.
- **Folder Convention:** Put complex tab contents in `tabs/[tabKey]/` with dedicated hooks (`use[TabKey]Data.js`) and views (`[TabKey]View.jsx`).

#### 2. Universal Sub-Table Engine (`CrudSubTable` & `useSubTableState`)
- **URL Namespacing Protocol:** All query params are automatically namespaced with `${tableKey}_page`, `${tableKey}_page_size`, and `${tableKey}_search` to prevent collisions.
- **Dedicated Hook Convention:** Store sub-table column and action definitions in `hooks/use[SubTable]TableConfig.js`:
  ```javascript
  // hooks/useAssignedItemsTableConfig.js
  export function useAssignedItemsTableConfig() {
    const columns = useMemo(() => [ ... ], []);
    const searchKeys = useMemo(() => ['name', 'code'], []);
    return { columns, searchKeys, searchPlaceholder: 'Search items...' };
  }
  ```
- **Usage in View:**
  ```jsx
  const tableConfig = useAssignedItemsTableConfig();
  const subTableState = useSubTableState('items', { data: record?.items });

  <CrudSubTable
    tableKey="items"
    data={subTableState.paginatedData}
    tableConfig={tableConfig}
    state={subTableState}
    handlers={subTableState.handlers}
  />
  ```

---

### Step 9: Automated Contract Testing (`__tests__/`)

Create `__tests__/<name>.test.js` using the standardized test kit:

```javascript
import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MY_MODULE_CONFIG } from '../config/module.config';
import { myModuleApi } from '../utils/myModuleApi';
import { myModuleSchema, editMyModuleSchema } from '../config/form.config';

describe('My Module Contract Test Suite', () => {
  // 1. Config Contract
  testModuleConfig(MY_MODULE_CONFIG);

  // 2. API Contract
  testCrudApi(myModuleApi, { basePath: MY_MODULE_CONFIG.apiBasePath });

  // 3. Schema Contract
  testZodSchema(myModuleSchema, {
    validPayload: { employee: '101', title: 'Example', amount: 1500 },
    invalidCases: [
      { description: 'missing title', payload: { employee: '101', title: '', amount: 1500 }, expectedPath: 'title' },
    ],
  });

  // 4. Edit Schema Isolation
  it('allows edit schema without employee selection', () => {
    const res = editMyModuleSchema.safeParse({ title: 'Updated Title', amount: 1500 });
    expect(res.success).toBe(true);
  });
});
```

---

## 4. Mandatory Architectural Rules & Checklist

Before considering any module refactoring complete, verify every item:

| Rule | Requirement | Validation Method |
|---|---|---|
| **1. Zero Arbitrary Fallbacks** | Never fallback values using defensive guessing ladders (`record?.name || record?.title || record?.label || '—'`) or coercion ladders (`parseFloat(x) || 0`, `|| 1` on IDs). Use explicit contract fields. | Grep for `|| '—'`, `|| 1`, `|| 0` across configs. |
| **2. Single Master Source (`@/core`)** | Always import core components (`CrudListPage`, `CrudDetailsPage`, `CrudFormModal`, `CrudTabs`, `CrudSubTable`), hooks, formatters, and primitives directly from `@/core`. | Grep imports across the module. |
| **3. Standardized Modal Engine** | Modals must be driven by `form.config.js` via `CrudFormModal`, or built strictly upon `<CrudModal />`, `@/core` RHF components, and Zod schemas (`modals/Create[X]Modal.jsx` / `Edit[X]Modal.jsx`). Zero manual `<Controller>` or raw fetch boilerplate. | Verify absence of manual Controller/fetch boilerplate. |
| **4. Sub-Table Namespacing Protocol** | Sub-tables must use `useSubTableState(tableKey)` and pass `tableKey` to `CrudSubTable` to generate `${tableKey}_page` and `${tableKey}_search`. | Check URL params when searching/paginating sub-table. |
| **5. Dedicated Sub-Table Hook Convention** | Sub-table column definitions belong in `hooks/use[SubTable]TableConfig.js`. Never write 40+ lines of inline column definitions in page or tab components. | Verify `hooks/` directory. |
| **6. Non-Destructive Tab Navigation** | Tab switches must preserve existing search, filter, and pagination parameters. Deep-linking to invalid tabs must gracefully auto-redirect to first authorized tab. | Test switching tabs with search query present in URL. |
| **7. Strict Backend Flags** | Use `row.can_edit`, `row.can_submit`, `row.can_cancel`. Never overwrite with client-side status strings. | Check `actionItems` in table and `resolveAction`. |
| **8. Confirmation on Mutations** | Mutating actions (`submit`, `cancel`, `reverse`, `delete`) must open `<ActionConfirmModal />`. | Verified by canonical action catalog. |
| **9. Dynamic Backend Toasts** | Do not hardcode static toast strings. Use `data?.detail || data?.message || data?.msg` via `useDetailsWorkflow`. | Inspect toast triggers in mutations. |
| **10. Green Test Suite** | All `__tests__` must pass with `npx vitest run <path>`. | Run vitest. |


