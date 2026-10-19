# Core Architecture Blueprint

This document details the architectural design, core abstractions, and structural patterns governing the frontend of the ERP / HRM portal.

---

## 1. Architectural Philosophy & Golden Rules

The core architecture is built upon four foundational principles:

### 1.1. Declarative "Lego-Brick" Composition
Rather than duplicating 1,500 lines of UI layout, network hooks, pagination, sorting, and modal plumbing for every ERP module, screens are assembled declaratively from standard engines:
* **Listing Screens:** `<CrudListPage />` configured via `module.config.js` and `useTableConfig.js`.
* **Details Screens:** `<CrudDetailsPage />` configured via `detail.config.js` and child tabs.
* **Forms & Modals:** `<CrudFormModal />` or `<CrudModal />` with the 16-component RHF suite.
* **Sub-Tables:** `<CrudSubTable />` and `useSubTableState`.
* **Tabbed Views:** `<CrudTabs />` and `useTabNavigation`.

### 1.2. Master Single Source of Truth (`@/core`)
All reusable primitives, hooks, formatters, and universal engines are re-exported through the unified master barrel at `src/core/index.js`:
```javascript
// ✅ THE CANONICAL IMPORT PATTERN
import {
  useCrudList,
  CrudListPage,
  CrudDetailsPage,
  CrudModal,
  CrudSubTable,
  CrudTabs,
  StatusBadge,
  TableLink,
  formatDateText,
  formatCurrency,
  applyServerErrors,
  showToast,
} from '@/core';
```
* **Why?** It completely eliminates fragmented imports (e.g. `@/components/crud/*`, `@/components/ui/*`, `@/utils/formatDateText`), prevents divergent mock implementations in unit tests, and gives developers full IDE autocomplete from a single entry point.

### 1.3. Strict Zero Arbitrary Fallbacks
Enterprise ERP systems must never hide or disguise data corruption, missing API properties, or contract violations:
* **Anti-Pattern (Forbidden):**
  ```javascript
  // ❌ SILENTLY MASKS MISSING DATA AND WRONG SCHEMA KEYS
  const title = record?.notice_period_name || record?.name || record?.title || record?.label || '—';
  const companyId = Number(company) || 1;
  const amount = parseFloat(record?.amount) || 0;
  ```
* **Canonical Way:**
  ```javascript
  // ✅ STRICT CONTRACT ACCESS: BUGS ARE EXPOSED IMMEDIATELY
  const title = record?.notice_period_name;
  ```
* **Rules:**
  1. Never write guessing ladders (`|| '—'`, `|| record.altField`).
  2. Never write coercion ladders (`|| 0`, `|| 1`).
  3. Let undefined values naturally alert developers or display through intentional placeholder helpers.
  4. Rely on explicit backend permissions (`row.can_edit`, `row.can_submit`, `row.can_cancel`) rather than guessing permissions from status strings.

### 1.4. Domain Separation (HRM vs ERP) via Feature Registry
Modules never hardcode domain flags like `isHrm: true` in page or API files. Feature domains are declared centrally in `src/config/featuresRegistry.js`:
* `HRM_FEATURES`: All modules registered under `defineFeatureGroup(true, { ... })` automatically inherit `isHrm: true`, routing approvals to `/api/signatory/`.
* `ERP_FEATURES`: All modules registered under `defineFeatureGroup(false, { ... })` automatically inherit `isHrm: false`, routing approvals to `/api/system-manager/`.

---

## 2. Module Archetypes

Modules are strictly classified into two archetypes based on their data density and business workflow:

```
┌───────────────────────────────────────────────┐   ┌───────────────────────────────────────────────┐
│     Archetype A: Full Workflow / Lifecycle    │   │ Archetype B: Master Config / Quick View Lookup │
│                                               │   │                                               │
│ • Approval workflows, signatories, sub-tables │   │ • Compact master records, lookups, settings   │
│ • Dedicated URL: /category/module-name/[id]   │   │ • No separate URL: lives entirely on list     │
│ • isNavigation={true} (Row click navigates)   │   │ • isNavigation={false} (Row click opens modal)│
│ • Has [id]/page.jsx container                 │   │ • Zero [id] folder; 50% fewer files           │
│                                               │   │                                               │
│ Examples: Resignation, Termination, Appraisal │   │ Examples: Salary Grades, Bonus Types, Policies│
└───────────────────────────────────────────────┘   └───────────────────────────────────────────────┘
```

### Standard Folder Structure Comparison:

```text
Archetype A (Full Details Page)            Archetype B (Modal-Based Master Data)
src/app/(admin)/<category>/<module-name>/  src/app/(admin)/<category>/<module-name>/
├── config/                                ├── config/
│   ├── module.config.js                   │   ├── module.config.js
│   ├── detail.config.js                   │   ├── detail.config.js
│   └── form.config.js                     │   └── form.config.js
├── schemas/ (Optional / Alternative)      ├── schemas/ (Optional / Alternative)
│   └── <name>Schema.js                    │   └── <name>Schema.js
├── modals/ (Optional Dedicated Modals)    ├── modals/ (Optional Dedicated Modals)
│   ├── Create<Name>Modal.jsx              │   ├── Create<Name>Modal.jsx
│   └── Edit<Name>Modal.jsx                │   └── Edit<Name>Modal.jsx
├── utils/                                 ├── utils/
│   └── <name>Api.js                       │   └── <name>Api.js
├── hooks/                                 ├── hooks/
│   ├── use<Name>TableConfig.js            │   └── use<Name>TableConfig.js
│   └── use<SubTable>TableConfig.js        ├── page.jsx (isNavigation={false})
├── tabs/ (Optional Multi-Tab Layout)      └── __tests__/
│   └── [tabKey]/                              └── <name>.test.js
├── page.jsx (isNavigation={true})
├── [id]/page.jsx (Dedicated Details View)
└── __tests__/
    └── <name>.test.js
```

---

## 3. The 3-Config Standard

Every refactored module is defined by three standardized configuration descriptors:

### 3.1. `module.config.js`
Defines central feature identities, API routes, URL query filters, and table search specifications:
```javascript
import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const RESIGNATION_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RESIGNATION_POLICY,
  {
    modelName: 'Resignation Policy',
    apiBasePath: '/api/v1/hrm/resignation-policies/',
    filterKeys: ['company'], // Auto-rendered in collapsible filter bar
    search: {
      param: 'search',
      placeholder: 'Search policies by title or notice days...',
    },
    listActions: ['create', 'export'],
  }
);
```

### 3.2. `detail.config.js`
Defines header metadata, summary statistics badges, grid sections, and workflow actions for details views:
```javascript
import { formatDateText, StatusBadge } from '@/core';

export const resignationPolicyDetailConfig = {
  title: (record) => record?.notice_period_name,
  subtitle: (record) => `Policy ID #${record?.id}`,
  status: (record) => record?.status_display,

  stats: [
    {
      label: 'Notice Period',
      icon: 'solar:calendar-date-broken',
      value: (record) => `${record?.notice_period_days} Days`,
      variant: 'primary',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status_display} />,
    },
  ],

  actions: ['edit', 'delete', 'history'],

  sections: [
    {
      title: 'Policy Details',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Policy Name', key: 'notice_period_name' },
        { label: 'Notice Days', key: 'notice_period_days' },
        { label: 'Description', key: 'description' },
        { label: 'Created At', key: 'created_at', render: (val) => formatDateText(val) },
      ],
    },
  ],
};
```

### 3.3. `form.config.js` (or `schemas/<name>Schema.js`)
Defines the Zod validation schema, grid layout, field inputs, and dynamic option resolvers:
```javascript
import { z } from 'zod';

export const resignationPolicySchema = z.object({
  company: z.coerce.number().min(1, 'Company selection is required.'),
  notice_period_name: z.string().min(1, 'Policy name is required.'),
  notice_period_days: z.coerce.number().min(1, 'Must be at least 1 day.'),
  description: z.string().optional().or(z.literal('')),
});

export const editResignationPolicySchema = resignationPolicySchema.partial();
```

---

## 4. Universal Form Engine & RHF Suite

Form handling in the modern architecture is 100% controlled by **React Hook Form (RHF)** and **Zod validation**, completely eliminating manual `<Controller>` boilerplate.

### Two Supported Modal Patterns:
1. **Option A: Universal Config-Driven (`CrudFormModal` via `formConfig`):**
   - Driven entirely by `form.config.js`.
   - Requires zero modal JSX files.
   - Automatically renders responsive multi-column grids, binds fields, connects TanStack Query mutations, and invalidates list caches upon success.

2. **Option B: Standardized Dedicated Modals (`modals/Create[X]Modal.jsx`):**
   - Built on top of `<CrudModal />` and `@/core` RHF inputs.
   - Used when modules require custom cross-field math, dynamic tables inside modals, multi-step wizards, or specialized UX.
   - Must strictly consume RHF components, `applyServerErrors(err, setError)`, and `useMutation`.

### The 16-Component Controlled RHF Suite:
All inputs consume `useFormContext()` internally:
1. `<RHFTextInput />`: Single-line text, email, codes, passwords with prefix/suffix adornments.
2. `<RHFNumberInput />`: Numbers with mouse-wheel scroll guard and numeric casting.
3. `<RHFCurrencyInput />`: Money values with currency symbol (`৳` / `$`) prefix.
4. `<RHFPercentInput />`: Increments and rates with `%` suffix.
5. `<RHFTextarea />`: Multi-line text with optional character counter.
6. `<RHFSwitch />`: Clean toggle switch for boolean options.
7. `<RHFCheckbox />`: Single square boolean checkbox.
8. `<RHFCheckboxGroup />`: Scrollable checkbox group for array fields.
9. `<RHFRadioGroup />`: Single-choice radio options (stacked or inline).
10. `<RHFSearchableDropdown />`: Searchable single select dropdown.
11. `<RHFMultiSelectDropdown />`: Multi-select dropdown with dismissible badge pills.
12. `<RHFDropdown />`: Integrated with Global Dropdown Registry.
13. `<RHFDatePicker />`: Single date and date range picker (ISO-8601).
14. `<RHFTimePicker />`: 24h / 12h time input (`HH:MM`).
15. `<RHFFileInput />`: Single or multi-file upload with preview badge and clear button.
16. `<RHFCompanyFilter />`: Auto-populates active company, auto-hides if single company.

---

## 5. Universal Sub-Table & Tab Engines

### 5.1. Universal Sub-Table Engine (`CrudSubTable` & `useSubTableState`)
Child tables embedded inside details pages or tab panels adhere to the **Namespaced URL Protocol**:
* **URL Parameter Isolation:** Each sub-table namespaces its pagination and search query parameters (`${tableKey}_page`, `${tableKey}_page_size`, `${tableKey}_search`).
* **Zero Collision:** Multiple sub-tables on the same page (or sub-tables alongside parent tables) never clobber each other's page state.
* **Dual Engine:** Seamlessly switches between in-memory client slicing (for embedded child arrays) or server API pagination.
* **Dedicated Hook Convention:** Columns and actions belong in `hooks/use[SubTable]TableConfig.js`, never inline in JSX.

### 5.2. Universal Tab Engine (`CrudTabs` & `useTabNavigation`)
Tabbed interfaces adhere to the **Non-Destructive Navigation Protocol**:
* **URL Query Preservation (`preserveQuery: true`):** Switching tabs retains all active filters, parent search terms, and sub-table parameters.
* **Autonomous RBAC Validation:** If a tab requires a permission (e.g. `permission: 'audit-view'`), `useTabNavigation` checks user rights. If an unauthorized or invalid tab key is requested via deep link, it automatically redirects to the first authorized tab.
* **Dynamic Badges:** Evaluates dynamic counts: `badge: (record) => record?.items?.length`.
* **Per-Tab Header Actions:** Provides a dedicated slot for tab-specific CTA buttons.

---

## 6. Generalized Testing Architecture (`crudTestKit`)

To eliminate the "test writing tax" where engineers write 200+ lines of mock plumbing per module, tests are powered by the **Generalized CRUD TestKit** in `src/__tests__/testKit/`:

```javascript
import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MODULE_CONFIG } from '../config/module.config';
import { moduleApi } from '../utils/moduleApi';
import { moduleSchema } from '../schemas/moduleSchema';

describe('Module Contract & Unit Test Suite', () => {
  // 1. Config Contract: Validates base path, actions, registry registration
  testModuleConfig(MODULE_CONFIG);

  // 2. API Contract: Validates verbs, endpoint formatting, auth, params serialization
  testCrudApi(moduleApi, { basePath: MODULE_CONFIG.apiBasePath });

  // 3. Schema Contract: Validates valid payload and edge-case boundary errors
  testZodSchema(moduleSchema, {
    validPayload: { ... },
    invalidCases: [ ... ],
  });

  // 4. Dedicated Modals Contract: Validates React export integrity
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components', async () => {
      const { default: CreateModal } = await import('../modals/CreateModal');
      expect(typeof CreateModal).toBe('function');
    });
  });
});
```

* **Outcome:** Every module gets complete contract and boundary test coverage in **~30 lines of declarative test code**.
* **Performance:** Over 1,150 tests across 26 modules execute in under 8 seconds.
