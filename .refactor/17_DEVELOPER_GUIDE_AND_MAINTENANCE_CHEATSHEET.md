# 17. Developer Migration & Maintenance Guide

> **Audience:** Any frontend engineer building, modifying, or refactoring CRUD modules in this ERP.  
> **Golden Principle:** Standardized Lego bricks. Zero copy-pasting. Zero magic strings. Zero prop drilling.

---

## 1. The Standard 5-File Module Structure

Every CRUD module in `src/app/(admin)/...` follows this exact standard directory layout:

```
src/app/(admin)/[category]/[module-name]/
├── config/
│   └── module.config.js       # 1. Declarative descriptor (inherits from featuresRegistry)
├── utils/
│   └── [module]Api.js         # 2. HTTP API client (uses authenticated httpClient)
├── schemas/
│   └── [module]Schema.js      # 3. Zod validation schema
├── modals/
│   ├── Create[Module]Modal.jsx# 4. Standardized create modal (CrudModal + RHF)
│   └── Edit[Module]Modal.jsx  # 5. Standardized edit modal (CrudModal + RHF)
├── hooks/
│   ├── use[Module]TableConfig.js   # 6. Column definitions & row actions (Listing)
│   └── use[Module]DetailsConfig.js # 7. Section cards & field definitions (Details)
├── page.jsx                   # 8. Listing page (useCrudList + ModuleGuard + CrudFilterBar)
├── [id]/page.jsx              # 9. Details page (DetailsStateGuard + DetailsHeader + DetailsGrid)
└── __tests__/
    └── [module].test.js       # 10. Declarative tests (crudTestKit)
```

---

## 2. Core Architectural Rules (What NEVER To Do)

| Anti-Pattern (NEVER DO THIS) | The Canonical Way (ALWAYS DO THIS) | Why? |
| :--- | :--- | :--- |
| Writing raw string: `'employee-resignation-management'` | `FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT` | Zero typos, 100% IDE autocomplete, rename safety. |
| Hardcoding `queryKey: 'my-custom-key'` | Auto-inherited from `defineModuleConfig` | Enforces unique TanStack Query keys across ERP. |
| Manually writing a `components/*Filters.jsx` file | `filterKeys: ['employee', 'status']` in config | `CrudFilterBar` auto-renders filters, caches, and badges. |
| Reading URL params manually (`searchParams.get(...)`) | Use `useCrudList(config, api)` | Handles parsing, filter mapping, URL sync, and pagination. |
| Wrapping JSX in `<PageAccessGuard>` AND `<ModuleStateGuard>` | Use `<ModuleGuard />` or `<DetailsStateGuard />` | Eliminates redundant duplicate `/bulk-check/` network calls. |
| Copy-pasting 404 "Record Not Found" card markup | Handled automatically by `<DetailsStateGuard />` | Single, styled, standardized error presentation. |
| Writing raw `<Form.Group>` and `isInvalid` markup | `<RHFTextInput>`, `<RHFDropdown>`, `<RHFCurrencyInput>` | Standardized typography, auto-error labels, zero boilerplate. |
| Writing manual `<Controller>` boilerplate in modals | Use declarative `RHF*` primitives (`@/components/form/rhf`) | 100% eliminates Controller boilerplate; auto-resolves via `useFormContext()`. |
| Adding `mt-*` classes to `<Row className="g-3">` in modal tabs | Clean `<Row className="g-3">` + `<Tabs className="mb-2">` + scoped `.tab-content { padding: 0 }` | Preserves Bootstrap gutter cancellation (-16px) and avoids 56px vertical gap bug. |
| Attempting to edit unconfigured company settings / crashing on 404 | Render empty state with Create action on 404 response | Prevents 404 update errors and gives clear, intuitive setup flow. |
| Calling raw `fetch()` or `tokenManager.getToken()` | `http.get`, `http.post`, `http.patch` | Transparent silent token refresh on 401 & multipart auto-detect. |
| Manual download handlers with imperative `fetch`, `saveBlob`, and `<a download>` fallback | `<DocumentDownloadButton fileUrl={...} />` or `downloadFileFromUrl(url)` | Handles blob conversion, Content-Disposition headers, 404 toasts, and loading spinners. |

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
4. **Done!** `useCrudList` will automatically parse `?my_new_type_id=` from the URL, and `CrudFilterBar` will automatically render the dropdown, manage its cache, and create active filter badges.

---

### Cookbook 2: How to Add a New Field to Create / Edit Modal

1. **Step 1: Update Zod Schema (`schemas/[module]Schema.js`)**:
   ```javascript
   export const resignationSchema = z.object({
     ...
     my_new_field: z.string().min(1, 'This field is required.'),
   });
   ```
2. **Step 2: Add RHF Input in Modal (`modals/Create[Module]Modal.jsx`)**:
   ```jsx
   <Col md={6}>
     <RHFTextInput
       name="my_new_field"
       label="My New Field"
       placeholder="Enter value..."
       required
     />
   </Col>
   ```
3. **Step 3: Append to payload in `handleSubmit`**:
   ```javascript
   data.append('my_new_field', values.my_new_field);
   ```
4. **Done!** Real-time client validation, red error borders, required asterisks (`*`), and backend 400 field error mappings (`applyServerErrors`) work out of the box.

---

### Cookbook 3: How to Add or Modify Actions on Details Page

1. Open `[id]/page.jsx`.
2. Add the action name to `actions` in `<DetailsHeader />`:
   ```jsx
   <DetailsHeader
     title={`${fullName} - Record`}
     status={details?.status}
     backUrl={CONFIG.basePath}
     actions={['edit', 'submit', 'cancel', 'approve', 'history']}
     record={details}
     can={can}
     actionLoading={actionLoading}
     handlers={{
       edit: editModal.show,
       submit: () => submitMutation.mutate(),
       cancel: handleCancel,
       approve: () => approveMutation.mutate(),
       history: () => recordActions.recordHistoryModal.show(recordId),
     }}
   />
   ```
3. **Done!** `DetailsHeader` automatically:
   - Checks user RBAC permissions for `'approve'`.
   - Checks backend state flag (`record.can_approve` or status fallback).
   - Places primary actions outside as buttons, and secondary actions inside the "Actions ▾" dropdown menu (or promotes the single secondary action directly as a standalone button if only 1 action is available, eliminating redundant clicks).

---

### Cookbook 4: How to Add a New Table Column

1. Open `hooks/use[Module]TableConfig.js`.
2. Add a column object to `columns`:
   ```javascript
   {
     key: 'department',
     label: 'Department',
     headerClassName: 'text-start',
     className: 'text-start',
     render: (val, row) => (
       <span className="fs-13 text-dark">{row?.department_name || val || '—'}</span>
     ),
   }
   ```
3. **Done!** The table renders the column with automatic column alignment and dark mode compliance.

---

### Cookbook 5: How to Build an Employee Self-Service ("My") Page

On self-service portals (e.g. *My Loans*, *My Advances*, *My Investments*), the authenticated user is the employee, so there is no company selector dropdown:

1. **Resolve Identity via `useCurrentEmployee`**:
   ```javascript
   import useCurrentEmployee from '@/hooks/useCurrentEmployee';

   export default function MyPage() {
     // Canonical company ID and profile cached from /my-profile/
     const { companyId, employeeId, fullName } = useCurrentEmployee();
     ...
   ```
2. **Disable `requireCompany` in `useCrudList`**:
   ```javascript
   const crud = useCrudList(MY_CONFIG, myApi, { requireCompany: false });
   ```
3. **In Create/Edit Modals, use `requiresCompany={false}`**:
   If a dropdown normally requires company in admin mode (e.g. `loan_type`), override it in the self-service modal so it loads immediately:
   ```jsx
   <GlobalDropdown
     type="loan_type"
     utilsApi={myLoanApi.getUtils}
     companyId={companyId}
     requiresCompany={false}
     ...
   />
   ```

---


## 4. The Canonical Listing Page Template (`page.jsx`)

Keep `page.jsx` strictly under 90 lines:

```jsx
'use client';

import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { MODULE_CONFIG } from './config/module.config';
import { moduleApi } from './utils/moduleApi';
import { useModuleTableConfig } from './hooks/useModuleTableConfig';
import CreateModal from './modals/CreateModal';

export default function ModuleListingPage() {
  const router = useRouter();

  // 1. Single source of truth for permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(MODULE_CONFIG);

  // 2. Universal CRUD list engine (URL sync, filter mapping, pagination, TanStack Query, record actions)
  const crud = useCrudList(MODULE_CONFIG, moduleApi, {
    recordLabel: (row) => row?.name || 'Record',
  });

  // 3. Modals & Table Configuration (supports zero-boilerplate action keys array!)
  const createModal = useModal();

  const { columns, actions } = useModuleTableConfig();
  // Note: actions can be a concise string array: ['view', 'history'] or ['view', 'edit', 'history', 'delete']
  // Standard handlers (view, history, delete) are automatically wired via crud.tableProps!

  return (
    <ModuleGuard
      config={MODULE_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={MODULE_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar (onOpenHistory is automatically wired in crud.filterProps) */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
          />

          {/* Table with flicker-free TanStack Query cache */}
          <SmartTableSection
            title={MODULE_CONFIG.title}
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={crud.handleView}
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Modal */}
      <CreateModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={(res) => {
          if (res?.id) router.push(`${MODULE_CONFIG.basePath}/${res.id}`);
        }}
      />

      {/* Audit History & Delete Modals managed by crud.recordActions */}
      <ModuleActionModals recordActions={crud.recordActions} />
    </ModuleGuard>
  );
}
```

---

## 5. The Canonical Details Page Template (`[id]/page.jsx`)

Keep `[id]/page.jsx` strictly declarative by offloading section and field specifications to **`hooks/use[Module]DetailsConfig.js`** and rendering them via **`<DetailsGrid sections={sections} />`**:

```jsx
'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';

import { MODULE_CONFIG } from '../config/module.config';
import { moduleApi } from '../utils/moduleApi';
import { useModuleDetailsConfig } from '../hooks/useModuleDetailsConfig';
import EditModal from '../modals/EditModal';

export default function ModuleDetailsPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const companyQuery = searchParams.get('company') || searchParams.get('company_id') || '';

  // 1. Single source of truth for permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(MODULE_CONFIG);

  // 2. TanStack Query for record details (only fires if user has view permission)
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [MODULE_CONFIG.queryKey, 'details', id, companyQuery],
    queryFn: () => moduleApi.getById(id, companyQuery ? { company_id: companyQuery } : {}),
    enabled: Boolean(id && can?.view !== false),
  });

  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: MODULE_CONFIG.modelName,
    basePath: MODULE_CONFIG.basePath,
    historyApiFn: moduleApi.getHistory,
    record: details,
  });

  // 3. Declarative Details Sections Configuration Hook
  const { sections } = useModuleDetailsConfig({ details });

  return (
    <DetailsStateGuard
      config={MODULE_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      <DetailsHeader
        title={`${details?.employee_details?.name || 'Record'} - Details`}
        subtitle={`${MODULE_CONFIG.title} • ID: ${id || '—'}`}
        status={details?.status_display || details?.status}
        backUrl={MODULE_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        handlers={{
          edit: editModal.show,
          history: () => recordActions.recordHistoryModal.show(details || id),
        }}
      />

      {/* Declarative Section Rows (Standard Full-Width Grid) */}
      <DetailsGrid sections={sections} />

      <EditModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        onSuccess={loadDetails}
      />

      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
```

      <EditModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        onSuccess={loadDetails}
      />

      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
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
import { moduleSchema } from '../schemas/moduleSchema';

describe('My Module Test Suite', () => {
  // 1. Config Test: Verifies registry registration, base path, actions
  testModuleConfig(MODULE_CONFIG);

  // 2. API Contract Test: Verifies HTTP verbs, URL paths, parameter serialization
  testCrudApi(moduleApi, {
    basePath: MODULE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Schema Test: Verifies valid cases and error messages for invalid inputs
  testZodSchema(moduleSchema, {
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
- [ ] 3. Refactor API service with `http` from `@/utils/httpClient`.
- [ ] 4. Create Zod schema in `schemas/[module]Schema.js`.
- [ ] 5. Refactor Create & Edit modals using `<CrudModal />` and RHF input primitives.
- [ ] 6. Refactor `page.jsx` using `useCrudList`, `ModuleGuard`, and `<CrudFilterBar />`. Delete legacy `*Filters.jsx` file.
- [ ] 7. Refactor `[id]/page.jsx` using `<DetailsStateGuard />` and `<DetailsHeader />`.
- [ ] 8. Add `__tests__/[module].test.js` using `crudTestKit` and run `npx vitest run`.
- [ ] 9. Verify page and modals in browser on localhost:3000.
