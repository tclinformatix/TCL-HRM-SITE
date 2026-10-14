# 08. Details Page Architecture: Declarative Actions, Placement & Workflow

## 1. Problem Statement: Action Proliferation & Placement Chaos

A typical ERP details page doesn't just have `edit` and `delete`. It handles a complex spectrum of interactions across the record lifecycle:
* **Workflow Transitions:** `submit`, `resubmit`, `approve`, `reject`, `reverse`, `cancel`, `publish`, `finalize`, `reopen`.
* **Record Mutations:** `edit` (modal or inline mode), `delete` (with soft/hard confirmation).
* **Audit & Governance:** `history` (audit trail modal), `signatory` (signatory approval pipeline).
* **Exports & Documents:** `exportPdf`, `exportExcel`, `print`.
* **Domain Custom Actions:** `calculateTaxes`, `sendReminder`, `cloneRecord`, `generateInvoice`.

### The Current Architectural Failures:
1. **Ad-Hoc Placement & JSX Reflection Hacks:**
   - Some buttons need to be prominent outside the dropdown (e.g., **Submit for Approval**, **Approve**, **Edit**).
   - Other buttons must live inside the "Actions ▾" dropdown (e.g., **Delete**, **Cancel**, **Export**, **History**).
   - In the legacy code, `DetailsPageHeader.jsx` attempted to parse arbitrary React JSX children via recursive AST reflection (`extractItemsFromNode` across 130 lines) to guess whether child buttons had `standalone: true` or should be converted into dropdown items!
2. **Entangled Tri-State Visibility Rules:**
   - Some backend endpoints return boolean flags (`record.can_edit`, `record.can_delete`, `record.can_submit`, `record.can_cancel`).
   - Other endpoints return **no flags at all**, relying purely on status strings (`record.status === 'DRAFT'`).
   - An action should only be visible when:
     `User has RBAC permission` **AND** `API/Handler exists` **AND** `(record.can_X if present, else statusFallback)`.
3. **Exploding Modal & Loading State Boilerplate:**
   - Every single details page was re-implementing 8 to 12 separate `useState` flags (`showSubmitModal`, `showReverseModal`, `showCancelModal`, `reversalReason`, `exportingPdf`, `deleting`...) inside the 1,468-line `DetailsActionsRenderer.jsx`.
4. **Hardcoded vs Inflexible Configurations:**
   - If a module wanted `exportPdf` outside as a prominent button instead of inside the dropdown, the developer had to fight the header component with custom props and hacks.

---

## 2. The Generalization Strategy: 4-Pillar Action System

To cleanly generalize any combination of actions, we break the system into 4 distinct, decoupled layers:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. Canonical Action Registry (Preserves standard ERP defaults)          │
│    submit, edit, cancel, reverse, approve, reject, export, delete...  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 2. Tri-State Resolver Engine (`resolveAction`)                         │
│    RBAC Permission ➔ API/Handler Exists ➔ Record Flag / Status Fallback │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 3. Declarative Placement Split (`primary` outside vs `dropdown` inside)│
│    Partitions active actions cleanly into Outside Buttons vs Menu Items│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 4. Unified Modal & Mutation Executor                                   │
│    Built-in confirmation, reason inputs, file downloads & TanStack Q   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Canonical Action Catalog (`src/components/details/canonicalActions.js`)

All standard ERP actions have predefined metadata, default placements, permission keys, and status fallback rules. Modules only specify action keys (e.g. `actions: ['submit', 'edit', 'cancel', 'delete']`) and override only what they need:

| Action Key | Default Placement | Variant | Icon | RBAC Permission | Record Flag | Status Fallback | Requires Confirmation? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `submit` | **`primary`** (Outside) | `success` | `solar:check-circle-broken` | `submit` | `can_submit` | `s === 'DRAFT'` | Yes (Confirm Modal) |
| `approve` | **`primary`** (Outside) | `success` | `solar:shield-check-bold` | `approve` | `can_approve` | `s === 'PENDING'` | Yes (Confirm Modal) |
| `reject` | **`primary`** (Outside) | `outline-danger` | `solar:close-circle-broken`| `reject` | `can_reject` | `s === 'PENDING'` | Yes (Requires Reason) |
| `resubmit` | **`primary`** (Outside) | `info` | `solar:refresh-circle-broken`| `resubmit`| `can_resubmit` | `s === 'REJECTED'` | Yes (Confirm Modal) |
| `edit` | **`primary`** (Outside) | `soft-warning` | `solar:pen-2-broken` | `update` | `can_edit` | `s in ['DRAFT', 'PENDING']`| No (Opens Edit Modal) |
| `signatory`| **`primary`** (Outside) | `soft-primary` | `solar:users-group-two-rounded-broken` | `view` | `has_signatories`| `true` | No (Opens Signatory Card/Modal)|
| `cancel` | **`dropdown`** (Inside) | `danger` | `solar:close-circle-broken`| `cancel` | `can_cancel` | `s in ['SUBMITTED', 'PENDING']` | Yes (Requires Reason) |
| `reverse` | **`dropdown`** (Inside) | `danger` | `solar:restart-broken` | `reverse` | `can_reverse` | `s === 'APPROVED'` | Yes (Requires Reason) |
| `delete` | **`dropdown`** (Inside) | `danger` | `solar:trash-bin-trash-broken` | `delete` | `can_delete` | `s === 'DRAFT'` | Yes (Danger Confirm Modal) |
| `exportPdf`| **`dropdown`** (Inside) | `secondary` | `solar:file-download-broken`| `export` | — | `true` | No (Direct File Download / Tab)|
| `exportExcel`| **`dropdown`** (Inside)| `secondary` | `solar:file-spreadsheet-broken`| `exportExcel` | — | `true` | No (Direct File Download) |
| `history` | **`dropdown`** (Inside) | `secondary` | `solar:history-broken` | `auditView`| — | `true` | No (Opens Audit Modal) |
| `reopen` | **`dropdown`** (Inside) | `warning` | `solar:restart-broken` | `update` | `can_reopen` | Opt-in by backend only | Yes (Confirm Modal) |
| `finalize` | **`dropdown`** (Inside) | `primary` | `solar:shield-check-bold` | `finalize` | `can_finalize` | Opt-in by backend only | Yes (Confirm Modal) |

---

## 4. Canonical Action Registry Implementation

```javascript
// src/components/details/canonicalActions.js

export const CANONICAL_ACTIONS = {
  // ─── 1. PRIMARY WORKFLOW ACTIONS (Rendered Outside by Default) ───────────────
  submit: {
    permission: 'submit',
    apiMethod: 'submit',
    recordKey: 'can_submit',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    label: 'Submit for Approval',
    statusFallback: (s) => !s || s === 'DRAFT',
    confirm: {
      title: 'Submit for Approval',
      message: 'Are you sure you want to submit this record for approval?',
      confirmLabel: 'Submit',
      variant: 'success',
    },
  },
  approve: {
    permission: 'approve',
    apiMethod: 'approve',
    recordKey: 'can_approve',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:shield-check-bold',
    label: 'Approve',
    confirm: {
      title: 'Approve Request',
      message: 'Are you sure you want to approve this request?',
      confirmLabel: 'Approve',
      variant: 'success',
    },
  },
  reject: {
    permission: 'reject',
    apiMethod: 'reject',
    recordKey: 'can_reject',
    placement: 'primary',
    variant: 'outline-danger',
    icon: 'solar:close-circle-broken',
    label: 'Reject',
    confirm: {
      title: 'Reject Request',
      message: 'Please provide a reason for rejecting this request:',
      confirmLabel: 'Reject',
      variant: 'danger',
      requireReason: true,
      reasonField: 'rejection_reason',
    },
  },
  edit: {
    permission: 'update',
    apiMethod: 'update',
    recordKey: 'can_edit',
    placement: 'primary',
    variant: 'soft-warning',
    icon: 'solar:pen-2-broken',
    label: 'Edit Info',
    statusFallback: (s) => !s || s === 'DRAFT' || s === 'PENDING',
  },
  signatory: {
    permission: 'view',
    placement: 'primary',
    variant: 'soft-primary',
    icon: 'solar:users-group-two-rounded-broken',
    label: 'Signatory Approvals',
  },

  // ─── 2. SECONDARY / DROPDOWN ACTIONS (Inside Dropdown by Default) ────────────
  cancel: {
    permission: 'cancel',
    apiMethod: 'cancel',
    recordKey: 'can_cancel',
    placement: 'dropdown',
    category: 'danger',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    label: 'Cancel Request',
    statusFallback: (s) => s === 'SUBMITTED' || s === 'PENDING',
    confirm: {
      title: 'Cancel Request',
      message: 'Are you sure you want to cancel this request? Please provide a reason:',
      confirmLabel: 'Cancel Request',
      variant: 'danger',
      requireReason: true,
      reasonField: 'cancellation_reason',
    },
  },
  reverse: {
    permission: 'reverse',
    apiMethod: 'reverse',
    recordKey: 'can_reverse',
    placement: 'dropdown',
    category: 'danger',
    variant: 'danger',
    icon: 'solar:restart-broken',
    label: 'Reverse Record',
    confirm: {
      title: 'Reverse Record',
      message: 'Please provide a reason for reversing this approved record:',
      confirmLabel: 'Reverse',
      variant: 'danger',
      requireReason: true,
      reasonField: 'reversal_reason',
    },
  },
  delete: {
    permission: 'delete',
    apiMethod: 'delete',
    recordKey: 'can_delete',
    placement: 'dropdown',
    category: 'danger',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    label: 'Delete Record',
    statusFallback: (s) => !s || s === 'DRAFT',
    confirm: {
      title: 'Confirm Deletion',
      message: 'Are you sure you want to permanently delete this record? This action cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
      isDelete: true,
    },
  },
  exportPdf: {
    permission: 'export',
    apiMethod: 'exportPdf',
    placement: 'dropdown',
    category: 'export',
    icon: 'solar:file-download-broken',
    label: 'Export to PDF',
  },
  exportExcel: {
    permission: 'exportExcel',
    apiMethod: 'exportExcel',
    placement: 'dropdown',
    category: 'export',
    icon: 'solar:file-spreadsheet-broken',
    label: 'Export to Excel',
  },
  history: {
    permission: 'auditView',
    apiMethod: 'getHistory',
    placement: 'dropdown',
    category: 'record',
    icon: 'solar:history-broken',
    label: 'Record Audit History',
  },
};
```

---

## 5. The Pure 3-Tier Availability Resolver

Every action (whether declared as a string like `'submit'` or an object `{ key: 'exportPdf', placement: 'primary' }`) is normalized against `CANONICAL_ACTIONS` and passed through the resolver:

```javascript
// src/components/details/resolveAction.js
import { CANONICAL_ACTIONS } from './canonicalActions';

export function resolveAction(actionInput, { can = {}, record = null, api = {} }) {
  // Normalize string key to object merged with canonical definitions
  const key = typeof actionInput === 'string' ? actionInput : actionInput?.key;
  const canonical = CANONICAL_ACTIONS[key] || {};
  const action = typeof actionInput === 'string' 
    ? { ...canonical, key } 
    : { ...canonical, ...actionInput, key };

  // Explicit visibility override
  if (action.visible === false) return null;
  if (typeof action.visible === 'function' && !action.visible(record)) return null;

  // 1. RBAC Authority: Does user have permission?
  if (action.permission && !can[action.permission]) {
    return null;
  }

  // 2. API / Handler Authority: Does API or an explicit handler exist?
  const hasHandler = typeof action.onClick === 'function';
  const hasApiMethod = action.apiMethod && api && typeof api[action.apiMethod] === 'function';
  if (!hasHandler && !hasApiMethod) {
    return null;
  }

  // 3. Record State Authority:
  // Case A: Backend explicitly sent boolean flag (can_edit, can_delete, can_submit...)
  if (record && action.recordKey && action.recordKey in record) {
    if (!Boolean(record[action.recordKey])) {
      return null; // Backend says false -> Hide!
    }
    return action; // Backend says true -> Show!
  }

  // Case B: Backend did NOT send the flag -> Fallback to status logic
  if (action.statusFallback && record) {
    const status = (record?.status || record?.status_display || '').toUpperCase();
    if (!action.statusFallback(status)) {
      return null;
    }
  }

  return action;
}
```

---

## 6. Declarative Placement Engine (Outside vs Dropdown)

Once active actions are resolved, the header cleanly partitions them based on the `placement` property:

```javascript
// Partitioning into Primary (Outside) and Dropdown (Inside) sets:
const activeActions = rawActions
  .map(act => resolveAction(act, { can, record, api }))
  .filter(Boolean);

const primaryActions = activeActions.filter(act => act.placement === 'primary');
const dropdownActions = activeActions.filter(act => act.placement === 'dropdown');
```

### Flexible Custom Placement Overrides:
Want to make `exportPdf` a prominent standalone button outside?
```javascript
actions={[
  'submit',
  { key: 'exportPdf', placement: 'primary', label: 'Download PDF' }, // <-- MOVED OUTSIDE!
  'edit',
  'delete',
]}
```
Want to move `edit` inside the dropdown menu?
```javascript
actions={[
  'submit',
  { key: 'edit', placement: 'dropdown' },                          // <-- MOVED INSIDE!
  'cancel',
  'delete',
]}
```
Want to add a custom module button outside?
```javascript
actions={[
  'submit',
  'edit',
  { 
    key: 'recalculate', 
    label: 'Recalculate Appraisal',
    placement: 'primary',
    variant: 'soft-info',
    icon: 'solar:calculator-broken',
    onClick: handleRecalculate,
  },
  'delete',
]}
```

### Visual Layout Order (Actions Menu Guaranteed Rightmost):

The action cluster in `<DetailsHeader />` renders in a strict, predictable left-to-right hierarchy:

```
[ Primary Buttons (Submit, Approve) ]  [ Signatory Approvals ]  [ Custom Children (Download App) ]  [ ... Actions ▾ ]
  ◄─────────────────────────────────────── Left to Right ────────────────────────────────────────►
```

1. **Primary Outside Actions:** Core prominent workflow buttons (e.g. `Submit`, `Approve`, `Edit`).
2. **Signatory Approvals:** Standalone button shown when record has signatory workflow data.
3. **Custom Children / Extension Buttons:** Custom slots passed as `{children}` (e.g. `<DownloadApplicationButton />`, direct quick actions).
4. **Actions Dropdown (`RichActionDropdown`):** **Always placed rightmost** to anchor the secondary/overflow actions (`Edit`, `Delete`, `Cancel`, `Audit History`) cleanly on the far edge of the header.

---


## 7. Integrated Confirmation & Reason Modal Engine

In the legacy code, every action with a confirmation dialog (Submit, Reversal, Cancellation, Deletion) required manual modal markup and state in the page. 

In the new architecture, `<DetailsHeader />` contains a **single generic workflow modal** driven by the action's `confirm` descriptor:

```jsx
// Built-in to DetailsHeader:
const [confirmAction, setConfirmAction] = useState(null); // active action being confirmed
const [reasonInput, setReasonInput] = useState('');
const [executing, setExecuting] = useState(false);

const handleTriggerAction = (action) => {
  if (action.confirm) {
    setReasonInput('');
    setConfirmAction(action);
  } else if (action.onClick) {
    action.onClick(record);
  } else if (action.apiMethod && api[action.apiMethod]) {
    executeMutation(action);
  }
};

const handleConfirmSubmit = async () => {
  if (!confirmAction) return;
  setExecuting(true);
  try {
    const payload = confirmAction.confirm.requireReason 
      ? { [confirmAction.confirm.reasonField]: reasonInput } 
      : undefined;

    if (confirmAction.onClick) {
      await confirmAction.onClick(record, payload);
    } else {
      await api[confirmAction.apiMethod](record.id, payload);
      showToast(`${confirmAction.label} completed successfully.`, 'success');
      queryClient.invalidateQueries({ queryKey: [moduleKey, record.id] });
    }
    setConfirmAction(null);
  } catch (err) {
    showToast(err.message || 'Action failed.', 'danger');
  } finally {
    setExecuting(false);
  }
};
```

---

## 8. Integrated Export Engine (PDF & Excel)

Export actions no longer need 80 lines of blob parsing, popup blockers, and URL revocations copied between pages. When `exportPdf` or `exportExcel` is triggered:

1. **Automatic Loading Indicator:** The specific button or dropdown item displays a spinner.
2. **Blob Resolution:** Calls `api.exportPdf(id)` or `api.exportExcel(id)`.
3. **Smart Delivery:**
   - If `exportPdfInNewTab: true` is configured, opens the PDF in a new tab synchronously without popup blocker issues.
   - Otherwise, auto-triggers file download with a sanitized filename (`<ModelName>_<RecordCode>.pdf`).
4. **Instant In-Memory Cleanup:** Revokes the blob URL automatically after 60 seconds.

---

## 9. The Declarative Details Page Container (`CrudDetailsPage`)

With `CrudDetailsPage` from `@/core`, details pages are reduced to a concise **~30-line declaration**, driven by `config/detail.config.js` and `config/form.config.js`:

```javascript
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/config/detail.config.js
import { formatDateText, formatCurrency, StatusBadge } from '@/core';

export const salaryIncrementDetailConfig = {
  // Title / Subtitle resolution (Strict Zero Fallbacks: no guessing ladders)
  title: (record) => `${record?.employee_details?.employee_full_name} - Salary Increment`,
  subtitle: (record) => `ID #${record?.id} • Created: ${formatDateText(record?.created_at)}`,
  status: (record) => record?.status_display,

  // Stats row cards
  stats: [
    {
      label: 'Current Base Salary',
      icon: 'solar:wallet-money-broken',
      value: (record) => formatCurrency(record?.current_salary),
      variant: 'info',
    },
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

  // Canonical header actions (auto-split into primary outside vs dropdown inside)
  actions: ['approve', 'reject', 'edit', 'submit', 'cancel', 'exportPdf', 'history', 'delete'],

  // Section fields grid
  sections: [
    {
      title: 'Employee Profile & Placement',
      icon: 'solar:user-id-broken',
      fields: [
        { label: 'Full Name', key: 'employee_details.employee_full_name' },
        { label: 'Department', key: 'employee_details.employee_department_name' },
        { label: 'Designation', key: 'employee_details.employee_designation_name' },
        { label: 'Effective Date', key: 'effective_from', render: (val) => formatDateText(val) },
        { label: 'Remarks', key: 'remarks', colSpan: 2 },
      ],
    },
  ],
};

export default salaryIncrementDetailConfig;
```

### The Container (`[id]/page.jsx`):
```jsx
// src/app/(admin)/salary-appraisal/employee-salary-increment-management/[id]/page.jsx
'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { SALARY_INCREMENT_CONFIG } from '../config/module.config';
import { salaryIncrementDetailConfig } from '../config/detail.config';
import { salaryIncrementFormConfig } from '../config/form.config';
import { salaryIncrementApi } from '../utils/api';

export default function SalaryIncrementDetailsPage() {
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

### Composing Tabs & Sub-Tables:
If the details page requires sub-tabs or child tables, pass a render-prop child:

```jsx
<CrudDetailsPage
  config={SALARY_INCREMENT_CONFIG}
  detailConfig={salaryIncrementDetailConfig}
  formConfig={salaryIncrementFormConfig}
  api={salaryIncrementApi}
>
  {({ record, companyId, refetch }) => (
    <CrudTabs
      tabs={tabs}
      record={record}
      companyId={companyId}
      refetch={refetch}
    />
  )}
</CrudDetailsPage>
```

---

## 10. Summary of Architectural Advantages

| Aspect | Legacy Architecture (`DetailsActionsRenderer`) | Modern Core Architecture (`CrudDetailsPage` + `@/core`) |
| :--- | :--- | :--- |
| **Code Size** | 1,468 lines (`DetailsActionsRenderer`) + 484 lines (`DetailsPageHeader`) + 350-line pages = **~2,300 lines** | **~30 lines** container + declarative `detail.config.js` |
| **Edit Modal** | Separate manual modal JSX with duplicate fields and form state | Built-in `CrudFormModal` driven by `form.config.js` with zero JSX |
| **Custom Actions** | Parsed via recursive AST JSX reflection (`extractItemsFromNode`) | Clean structured objects (`{ key, label, placement, onClick }`) |
| **Action Placement** | Hardcoded logic + hacks (`standalone: true`, `extraActions`, `postActions`) | Explicit `placement: 'primary'` (outside) vs `placement: 'dropdown'` (inside) |
| **Confirmation Modals** | 10 separate `useState` flags and modal blocks in each file | Single integrated modal engine reading `action.confirm` |
| **Tri-State Availability** | Dispersed boolean logic with unpredictable edge cases | Pure 3-tier resolver (`RBAC ➔ API method ➔ Backend record flag / statusFallback`) |
| **Strict Zero Fallbacks** | Defensive guessing ladders (`name || title || label || '—'`) masking bugs | Strict contract enforcement: explicit property access, no silent error masking |
| **Exports & Downloads** | Duplicated popup & blob code across dozens of modules | Fully centralized export runner with automatic spinners and PDF tab handling |
| **TanStack Query Ready** | Prop drilling `onWorkflowSuccess={() => loadDetails()}` | Automatic query invalidation on mutation completion |
