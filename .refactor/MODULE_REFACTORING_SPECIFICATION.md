# ERP Module Refactoring Specification & Blueprint
> **Purpose:** Hand this specification to any developer or AI coding agent to refactor any existing ERP module into the modernized, standardized, declarative architecture established in this codebase.

---

## 1. Executive Summary & Architectural Goals

The legacy architecture in this codebase resulted in modules with **1,500 to 2,500 lines of boilerplate** spread across disconnected API files, giant modals with hundreds of lines of `useState`, manual validation, and repetitive page glue.

### Target State:
1. **Under 250 lines total** per module across all files.
2. **Single Source of Truth:** Centralized feature registry and module configuration.
3. **Composable Lego Primitives:** Prefabricated form fields (`RHF*`), declarative modals (`CrudModal`), and unified header/workflow orchestration (`DetailsHeader`, `useDetailsWorkflow`).
4. **Strict Safety & Contract Integrity:** Zero arbitrary fallbacks, strict respect for backend permission flags (`can_edit`, `can_submit`, `can_cancel`), dynamic toast messages from backend responses, and automated contract tests.

---

## 2. Standard Directory & Module Archetypes

Modules in this ERP fall into one of two standardized architectural archetypes depending on data density:

### Archetype A: Full Workflow / Lifecycle Module (with Dedicated Details Page)
Used for entities with approval workflows, state machines, audit trails, signatories, sub-tables, and multi-tab layouts (e.g. Resignations, Terminations, Salary Increment Management).
* **Row Click Behavior:** Navigates to `/category/module-name/[id]`
* **Folder Structure:**
```text
src/app/(admin)/<category>/<module-name>/
├── config/
│   └── module.config.js                 # Central module metadata, API paths, filter keys
├── utils/
│   └── <name>Api.js                     # REST API client via httpClient
├── schemas/
│   └── <name>Schema.js                  # Zod validation schemas (create + edit)
├── hooks/
│   ├── use<Name>TableConfig.js          # Table columns, badges, row action dropdown
│   └── use<Name>DetailsConfig.js        # Details sections & field mappings
├── modals/
│   ├── Create<Name>Modal.jsx            # Creation modal using CrudModal + RHF inputs
│   └── Edit<Name>Modal.jsx              # Edit modal using CrudModal + editSchema
├── page.jsx                             # Listing page container
├── [id]/page.jsx                        # Dedicated details page container
└── __tests__/
    └── <name>.test.js                   # Unit & contract test suite (via testKit)
```

### Archetype B: Configuration / Master Data Module (Modal-Based Quick View)
Used for compact master records, configuration tiers, settings, and lookup types with simple attribute sets that do not warrant a separate URL route (e.g. Salary Grades, Bonus Types, Allowance Types, Deduction Types).
* **Row Click Behavior:** Opens `<NameDetailsModal />` in place (`isNavigation={false}`)
* **Folder Structure (No `[id]` folder):**
```text
src/app/(admin)/<category>/<module-name>/
├── config/
│   └── module.config.js                 # Central module metadata, API paths, filter keys
├── utils/
│   └── <name>Api.js                     # REST API client via httpClient
├── schemas/
│   └── <name>Schema.js                  # Zod validation schemas (create + edit)
├── hooks/
│   ├── use<Name>TableConfig.js          # Table columns, badges, row action dropdown
│   └── use<Name>DetailsConfig.js        # Shared details sections (consumed by DetailsModal)
├── modals/
│   ├── Create<Name>Modal.jsx            # Creation modal using CrudModal + RHF inputs
│   ├── Edit<Name>Modal.jsx              # Edit modal using CrudModal + editSchema
│   ├── Clone<Name>Modal.jsx             # (Optional) Clone modal for templated records
│   └── <Name>DetailsModal.jsx           # Quick-view modal using DetailsGrid + sections
├── page.jsx                             # Listing page container (isNavigation={false})
└── __tests__/
    └── <name>.test.js                   # Unit & contract test suite (via testKit)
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

### Step 3: Define Zod Validation Schemas

Create `schemas/<name>Schema.js`:
* Separate **creation schema** (`myModuleSchema`) from **edit schema** (`editMyModuleSchema`).
* In edit mode, record ownership/employee is read-only and immutable.
* Use conditional `.superRefine(...)` for contextual rules.

```javascript
import { z } from 'zod';

export const myModuleSchema = z
  .object({
    employee: z.coerce.string().min(1, 'Employee selection is required.'),
    title: z.string().min(1, 'Title is required.'),
    remarks: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    // Conditional requirements:
    if (data.title === 'Other' && !data.remarks?.trim()) {
      ctx.addIssue({
        path: ['remarks'],
        message: 'Remarks are required when title is Other.',
      });
    }
  });

// Edit schema: employee is fixed / optional on existing records
export const editMyModuleSchema = myModuleSchema.extend({
  employee: z.coerce.string().optional().or(z.literal('')),
});

export default myModuleSchema;
```

> [!IMPORTANT]
> **Zod v4 Compatibility Rule:** Always import `zodResolver` from `@/utils/zodResolver` (NOT directly from `@hookform/resolvers/zod`). The custom resolver safely handles both Zod v3 (`error.errors`) and Zod v4 (`error.issues`) without throwing unhandled runtime exceptions.

---

### Step 4: Configure Table Columns & Listing Actions

Create `hooks/use<Name>TableConfig.js`:
* Define columns with semantic renderers (`StatusBadge`, `formatCurrency`, `formatDateText`).
* Row actions must strictly check backend permission flags (`row.can_edit`, `row.can_submit`, `row.can_cancel`) and RBAC permissions (`can.update`, `can.submit`).

```javascript
import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';

export function useMyModuleTableConfig({ onEdit, onSubmit, onCancel, onViewHistory, can = {} } = {}) {
  const columns = useMemo(() => [
    {
      header: 'ID',
      accessorKey: 'id',
      cell: ({ row }) => <span className="font-monospace fw-semibold">#{row.original.id}</span>,
    },
    {
      header: 'Title',
      accessorKey: 'title',
      // For Archetype A modules with details pages, render using <TableLink> so left/middle/right-click navigation and styling work declaratively:
      // cell: ({ row }) => (
      //   <TableLink basePath="/category/module" id={row.original.id} subText={row.original.description}>
      //     {row.original.title}
      //   </TableLink>
      // ),
    },
    {
      header: 'Status',
      accessorKey: 'status_display',
      cell: ({ row }) => <StatusBadge value={row.original.status_display} />,
    },
    {
      header: 'Created At',
      accessorKey: 'created_at',
      cell: ({ row }) => formatDateText(row.original.created_at),
    },
  ], []);

  const actionItems = (row) => [
    {
      label: 'Edit',
      icon: 'solar:pen-2-broken',
      onClick: () => onEdit(row),
      hidden: !row?.can_edit || !can?.update,
    },
    {
      label: 'Submit',
      icon: 'solar:check-circle-broken',
      onClick: () => onSubmit(row),
      hidden: !row?.can_submit || !can?.submit,
    },
    {
      label: 'Cancel',
      icon: 'solar:close-circle-broken',
      onClick: () => onCancel(row),
      hidden: !row?.can_cancel || !can?.cancel,
    },
    {
      label: 'History',
      icon: 'solar:history-broken',
      onClick: () => onViewHistory(row.id),
      hidden: !can?.auditView,
    },
  ];

  return { columns, actionItems };
}

export default useMyModuleTableConfig;
```

---

### Step 5: Build Create & Edit Modals with `<CrudModal />`

Use `<CrudModal />` and `@/components/form/rhf`:
* `<CrudModal />` automatically intercepts validation errors and displays the error message via toast (`showToast(msg, 'danger')`).
* Dropdowns connect effortlessly to server-side metadata via `type="..."` and `utilsApi={api.getUtils}`.

```jsx
// modals/CreateMyModuleModal.jsx
import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import CrudModal from '@/components/crud/CrudModal';
import { RHFDropdown, RHFTextInput, RHFTextarea } from '@/components/form/rhf';
import { myModuleSchema } from '../schemas/myModuleSchema';

export default function CreateMyModuleModal({ show, onHide, companyId, onSuccess, api }) {
  const form = useForm({
    resolver: zodResolver(myModuleSchema),
    defaultValues: { employee: '', title: '', remarks: '' },
  });

  const onSubmit = async (values) => {
    await api.create(values);
    onSuccess();
    onHide();
  };

  return (
    <CrudModal show={show} onHide={onHide} title="Create Record" form={form} onSubmit={onSubmit}>
      <Row className="g-3">
        <Col md={12}>
          <RHFDropdown name="employee" type="employee" utilsApi={api.getUtils} companyId={companyId} required />
        </Col>
        <Col md={12}>
          <RHFTextInput name="title" label="Title" required />
        </Col>
        <Col md={12}>
          <RHFTextarea name="remarks" label="Remarks" />
        </Col>
      </Row>
    </CrudModal>
  );
}
```

```jsx
// modals/EditMyModuleModal.jsx
// Same pattern, but using:
// 1. resolver: zodResolver(editMyModuleSchema)
// 2. Populate form with reset() in useEffect when show and record change.
// 3. Omits employee dropdown if employee is immutable.
```

---

### Step 6: Assemble Listing Page (`page.jsx`)

```jsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import AppButton from '@/components/ui/AppButton';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';

import { MY_MODULE_CONFIG } from './config/module.config';
import { myModuleApi } from './utils/myModuleApi';
import { useMyModuleTableConfig } from './hooks/useMyModuleTableConfig';
import CreateMyModuleModal from './modals/CreateMyModuleModal';
import EditMyModuleModal from './modals/EditMyModuleModal';

export default function MyModuleListPage() {
  const router = useRouter();
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_MODULE_CONFIG);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const createModal = useModal();
  const editModal = useModal();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [MY_MODULE_CONFIG.queryKey, page, pageSize],
    queryFn: () => myModuleApi.get({ page, page_size: pageSize }),
    enabled: can?.view !== false,
  });

  const recordActions = useRecordActions({
    modelName: MY_MODULE_CONFIG.modelName,
    basePath: MY_MODULE_CONFIG.basePath,
    historyApiFn: myModuleApi.getHistory,
  });

  const { columns, actionItems } = useMyModuleTableConfig({
    can,
    onEdit: (row) => { setSelectedRecord(row); editModal.show(); },
    onSubmit: async (row) => { await myModuleApi.submit(row.id); refetch(); },
    onCancel: async (row) => { await myModuleApi.cancel(row.id); refetch(); },
    onViewHistory: (id) => recordActions.recordHistoryModal.show(id),
  });

  return (
    <ModuleGuard
      config={MY_MODULE_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={error}
    >
      <div className="d-flex align-items-center justify-content-between mb-3">
        <PageTitle title={MY_MODULE_CONFIG.title} />
        {can?.create && (
          <AppButton variant="primary" icon="solar:add-circle-broken" onClick={createModal.show}>
            Create New
          </AppButton>
        )}
      </div>

      <SmartTableSection
        columns={columns}
        data={data?.results || []}
        loading={isLoading}
        actionItems={actionItems}
        totalRecords={data?.count || 0}
        currentPage={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onRowClick={(row) => router.push(`${MY_MODULE_CONFIG.basePath}/${row.id}`)}
      />

      <CreateMyModuleModal show={createModal.open} onHide={createModal.hide} api={myModuleApi} onSuccess={refetch} />
      <EditMyModuleModal show={editModal.open} onHide={editModal.hide} record={selectedRecord} api={myModuleApi} onSuccess={refetch} />
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
```

---

### Step 7: Assemble Details Page (`[id]/page.jsx`)

1. **Details Sections Config (`hooks/use<Name>DetailsConfig.js`):**
   ```javascript
   export function useMyModuleDetailsConfig({ details }) {
     const sections = useMemo(() => [
       {
         title: 'Entity Details',
         titleIcon: 'solar:document-text-broken',
         fields: [
           { label: 'Title', value: details?.title || '—' },
           { label: 'Status', value: details?.status_display || details?.status || '—' },
         ],
       },
     ], [details]);

     return { sections };
   }
   ```

2. **Details Page Container (`[id]/page.jsx`):**
   * Uses `DetailsStateGuard` for loading and error boundaries.
   * Extracts `company_id` strictly from `details?.company_id` (zero arbitrary fallbacks).
   * Uses `useDetailsWorkflow` for TanStack mutations + dynamic backend toasts.
   * Uses `DetailsHeader`:
     * Automatically splits outside buttons vs dropdown menu.
     * Enforces confirmation modals on mutating actions (`submit`, `cancel`, `reverse`, `delete`).
     * Renders standalone **Signatory Approvals** button + modal when `details?.signatory_details` is present.

```jsx
'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { ApproveModal, RejectModal } from '@/components/modals';
import { showToast } from '@/utils/toast';

import { MY_MODULE_CONFIG } from '../config/module.config';
import { myModuleApi } from '../utils/myModuleApi';
import { useMyModuleDetailsConfig } from '../hooks/useMyModuleDetailsConfig';
import EditMyModuleModal from '../modals/EditMyModuleModal';

export default function MyModuleDetailsPage() {
  const params = useParams();
  const recordId = params?.id;
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_MODULE_CONFIG);

  const { data: details, isLoading, error, refetch } = useQuery({
    queryKey: [MY_MODULE_CONFIG.queryKey, 'details', recordId],
    queryFn: () => myModuleApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  const companyId = details?.company_id; // Strict extraction, no fallback
  const editModal = useModal();
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  const recordActions = useRecordActions({
    modelName: MY_MODULE_CONFIG.modelName,
    basePath: MY_MODULE_CONFIG.basePath,
    historyApiFn: myModuleApi.getHistory,
    record: details,
  });

  const { handlers, actionLoading } = useDetailsWorkflow({
    config: MY_MODULE_CONFIG,
    api: myModuleApi,
    recordId,
    onSuccess: refetch,
    customHandlers: {
      approve: () => setShowApproveModal(true),
      reject: () => setShowRejectModal(true),
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  const handleConfirmApprove = async (remarks = '') => {
    await myModuleApi.approve(recordId, remarks);
    showToast('Record approved successfully.', 'success');
    setShowApproveModal(false);
    refetch();
  };

  const handleConfirmReject = async (remarks = '') => {
    await myModuleApi.reject(recordId, remarks);
    showToast('Record rejected successfully.', 'success');
    setShowRejectModal(false);
    refetch();
  };

  const { sections } = useMyModuleDetailsConfig({ details });

  return (
    <DetailsStateGuard config={MY_MODULE_CONFIG} can={can} permissionsLoading={permissionsLoading} dataLoading={isLoading} record={details} error={error}>
      <DetailsHeader
        title={details?.title || 'Record Details'}
        subtitle={`${MY_MODULE_CONFIG.title} • #${recordId}`}
        status={details?.status_display}
        backUrl={MY_MODULE_CONFIG.basePath}
        actions={['approve', 'reject', 'edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={MY_MODULE_CONFIG}
        api={myModuleApi}
        isHrm={MY_MODULE_CONFIG.isHrm}
        onSignatorySuccess={refetch}
      />

      <DetailsGrid sections={sections} />

      <EditMyModuleModal show={editModal.open} onHide={editModal.hide} record={details} companyId={companyId} api={myModuleApi} onSuccess={refetch} />

      {/* Standard Reusable Decision Modals */}
      <ApproveModal
        show={showApproveModal}
        onHide={() => setShowApproveModal(false)}
        onConfirm={handleConfirmApprove}
        title="Approve Record"
        submitting={actionLoading}
        message={<>Are you sure you want to approve this record for <strong>{details?.employee_name}</strong>?</>}
      />

      <RejectModal
        show={showRejectModal}
        onHide={() => setShowRejectModal(false)}
        onConfirm={handleConfirmReject}
        title="Reject Record"
        submitting={actionLoading}
        message={<>You are about to reject this record for <strong>{details?.employee_name}</strong>.</>}
      />

      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
```

---

### Step 8: Automated Contract Testing (`__tests__/`)

Create `__tests__/<name>.test.js` using the standardized test kit:

```javascript
import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MY_MODULE_CONFIG } from '../config/module.config';
import { myModuleApi } from '../utils/myModuleApi';
import { myModuleSchema, editMyModuleSchema } from '../schemas/myModuleSchema';

describe('My Module Contract Test Suite', () => {
  // 1. Config Contract
  testModuleConfig(MY_MODULE_CONFIG);

  // 2. API Contract
  testCrudApi(myModuleApi, { basePath: MY_MODULE_CONFIG.apiBasePath });

  // 3. Schema Contract
  testZodSchema(myModuleSchema, {
    validPayload: { employee: '101', title: 'Example' },
    invalidCases: [
      { description: 'missing title', payload: { employee: '101', title: '' }, expectedPath: 'title' },
    ],
  });

  // 4. Edit Schema Isolation
  it('allows edit schema without employee selection', () => {
    const res = editMyModuleSchema.safeParse({ title: 'Updated Title' });
    expect(res.success).toBe(true);
  });
});
```

---

## 4. Mandatory Architectural Rules & Checklist

Before considering any module refactoring complete, verify every item:

| Rule | Requirement | Validation Method |
|---|---|---|
| **1. Zero Fallbacks** | Never fallback `company_id` to `1` or `company`. Always read `details?.company_id`. | Grep for `|| 1` or `|| ''` on IDs. |
| **2. Strict Backend Flags** | Use `row.can_edit`, `row.can_submit`, `row.can_cancel`. Never overwrite with client-side status strings. | Check `actionItems` in table and `resolveAction`. |
| **3. Confirmation on Mutations** | Mutating actions (`submit`, `cancel`, `reverse`, `delete`) must open `<ActionConfirmModal />`. | Verified by canonical action catalog. |
| **4. Dynamic Backend Toasts** | Do not hardcode static toast strings. Use `data?.detail || data?.message || data?.msg` via `useDetailsWorkflow`. | Inspect toast triggers in mutations. |
| **5. Zod v4 Safe Resolver** | Always import `zodResolver` from `@/utils/zodResolver`. | Check modal imports. |
| **6. HRM Signatory Support** | Set `isHrm: true` in config. `DetailsHeader` displays the modal button when `signatory_details` is present. | Check `module.config.js` and `isHrm` prop. |
| **7. No Inline Signatory Duplication** | Signatory approvals belong in the header modal, not duplicated in an inline bottom card. | Ensure no redundant bottom cards. |
| **8. Reusable Decision Modals** | Positive/negative decision prompts (`approve`, `reject`, `mark_as_paid`) must strictly use `<ApproveModal />` and `<RejectModal />` from `@/components/modals`. Never write raw Bootstrap `<Modal>` blocks. | Check details page modals. |
| **9. Green Test Suite** | All `__tests__` must pass with `npx vitest run <path>`. | Run vitest. |

