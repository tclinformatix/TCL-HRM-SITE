# 06. The 3-Config Standard & DRY Descriptors Architecture

## 1. Problem Statement: Static String & Schema Repetition

Historically, for every single module, the same keys, strings, schemas, and configurations were copy-pasted statically across 8 to 12 different files:
* **Feature & Permission Strings:** Hardcoded across `page.jsx`, `[id]/page.jsx`, guards, and menus.
* **Search & Filter Keys:** Filter query params repeated across API, URL sync, and filter bars.
* **Form Schemas & Input Layouts:** Duplicated across `CreateXModal.jsx` and `EditXModal.jsx`.
* **Detail Grid Specs:** Inline JSX layouts repeated inside `[id]/page.jsx`.

---

## 2. The Architectural Solution: The 3-Config Standard

Instead of scattering code across dozens of files, every modernized CRUD module in this ERP is configured through **three declarative descriptors** located in `config/`:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        The 3-Config Standard                           │
├───────────────────────────────────┬────────────────────────────────────┤
│ 1. config/module.config.js        │ 2. config/detail.config.js         │
│    - featureName & registry keys  │    - Header title/subtitle         │
│    - apiBasePath & queryKey       │    - Stat summary cards            │
│    - filterKeys & search config   │    - Canonical header actions      │
│    - Listing table columns        │    - Details grid sections/fields  │
├───────────────────────────────────┴────────────────────────────────────┤
│ 3. config/form.config.js                                               │
│    - Zod validation schema (Create) & editSchema                       │
│    - Form grid sections (columns: 1 | 2 | 3 | 4)                       │
│    - Field descriptors (type, required, colSpan, hideWhen, disableWhen)│
│    - Dynamic options resolvers from backend utils                      │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. The 3 Descriptors in Practice

### 1. `config/module.config.js`
```javascript
import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const SALARY_INCREMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT,
  {
    modelName: 'Salary Increment',
    apiBasePath: '/api/salary/salary-increments',
    filterKeys: ['employee', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default SALARY_INCREMENT_CONFIG;
```

---

### 2. `config/detail.config.js`
```javascript
import { formatDateText, formatCurrency, StatusBadge } from '@/core';

export const salaryIncrementDetailConfig = {
  title: (record) => `${record?.employee_name} - Increment`,
  subtitle: (record) => `ID #${record?.id} • Created: ${formatDateText(record?.created_at)}`,
  status: (record) => record?.status_display,

  stats: [
    {
      label: 'Proposed Increment',
      icon: 'solar:dollar-broken',
      value: (record) => formatCurrency(record?.increment_amount),
      variant: 'primary',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status_display} />,
    },
  ],

  actions: ['approve', 'reject', 'edit', 'submit', 'cancel', 'exportPdf', 'history', 'delete'],

  sections: [
    {
      title: 'Increment Details',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Employee', key: 'employee_name' },
        { label: 'Current Salary', key: 'current_salary', render: (val) => formatCurrency(val) },
        { label: 'Effective Date', key: 'effective_from', render: (val) => formatDateText(val) },
      ],
    },
  ],
};

export default salaryIncrementDetailConfig;
```

---

### 3. `config/form.config.js`
```javascript
import { z } from 'zod';

export const salaryIncrementSchema = z.object({
  employee: z.coerce.string().min(1, 'Employee is required.'),
  final_amount: z.coerce.number().min(1, 'Amount must be greater than zero.'),
  effective_from: z.string().min(1, 'Effective date is required.'),
  remarks: z.string().optional().or(z.literal('')),
});

export const editSalaryIncrementSchema = salaryIncrementSchema.extend({
  employee: z.coerce.string().optional().or(z.literal('')),
});

export const salaryIncrementFormConfig = {
  schema: salaryIncrementSchema,
  editSchema: editSalaryIncrementSchema,
  sections: [
    {
      title: 'Increment Information',
      columns: 2,
      fields: [
        {
          name: 'employee',
          label: 'Employee',
          type: 'select',
          required: true,
          colSpan: 2,
          optionsResolver: (utils) => utils?.employee || [],
          disableWhen: ({ isEdit }) => isEdit,
        },
        {
          name: 'final_amount',
          label: 'Final Amount',
          type: 'currency',
          required: true,
        },
        {
          name: 'effective_from',
          label: 'Effective Date',
          type: 'date',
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

export default salaryIncrementFormConfig;
```

---

## 4. How `@/core` Consumes the 3 Descriptors

Because the entire module is described via these 3 configs, page components require **zero manual JSX glue**:

### Listing Page (`page.jsx` ~25 lines):
```jsx
import { CrudListPage } from '@/core';
import { SALARY_INCREMENT_CONFIG } from './config/module.config';
import { salaryIncrementFormConfig } from './config/form.config';
import { salaryIncrementApi } from './utils/api';
import { useSalaryIncrementTableConfig } from './hooks/useTableConfig';

export default function ListingPage() {
  const tableConfig = useSalaryIncrementTableConfig({ basePath: SALARY_INCREMENT_CONFIG.basePath });
  return (
    <CrudListPage
      config={SALARY_INCREMENT_CONFIG}
      api={salaryIncrementApi}
      tableConfig={tableConfig}
      formConfig={salaryIncrementFormConfig}
    />
  );
}
```

### Details Page (`[id]/page.jsx` ~30 lines):
```jsx
import { CrudDetailsPage } from '@/core';
import { SALARY_INCREMENT_CONFIG } from '../config/module.config';
import { salaryIncrementDetailConfig } from '../config/detail.config';
import { salaryIncrementFormConfig } from '../config/form.config';
import { salaryIncrementApi } from '../utils/api';

export default function DetailsPage() {
  return (
    <CrudDetailsPage
      config={SALARY_INCREMENT_CONFIG}
      detailConfig={salaryIncrementDetailConfig}
      formConfig={salaryIncrementFormConfig}
      api={salaryIncrementApi}
    />
  );
}
```

---

## 5. Summary of DRY Benefits

| Before | After (With The 3-Config Standard) |
|---|---|
| `FEATURE_NAME` string copied in 4 files | Defined **once** in `module.config.js` |
| Filter query param keys (`employee_id`, etc.) in 4 files | Pulled automatically from `DROPDOWN_REGISTRY` |
| Form markup duplicated in Create and Edit modals | Defined **once** in `form.config.js` (zero modal JSX files!) |
| Details page layout written across 200 lines of JSX | Defined **once** in `detail.config.js` |
| Risk of typos causing silent bugs | **Eliminated** (single source of truth with strict Zero Fallbacks) |
