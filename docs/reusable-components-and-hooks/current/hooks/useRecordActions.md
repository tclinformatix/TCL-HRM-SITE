# `useRecordActions`

> **File Path:** [`src/hooks/useRecordActions.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useRecordActions.js)  
> **Type:** React Custom Hook  
> **Role:** Row-Level Action Orchestrator (Delete, View, History, Model Audit)

---

## 📌 Overview

`useRecordActions` encapsulates the repetitive machinery for table row actions. It provides:
1. **Delete Confirmation Dialog**: Triggers [`DeleteConfirmModal`](../components/DeleteConfirmModal.md), tracks deletion in-flight progress, displays backend response toasts, and calls an `onDeleteSuccess` callback.
2. **Row Audit History**: Opens [`RecordHistoryModal`](../components/RecordHistoryModal.md) for the active record.
3. **Model Audit History**: Opens [`HistoryViewModal`](../components/HistoryViewModal.md) for the overall model.
4. **Detail Page Navigation**: Standardized router push with optional company preservation.

---

## 📌 Integrated with `useCrudList` (Recommended)

> [!TIP]
> In modern refactored listing pages, you do **not** need to instantiate `useRecordActions` manually. `useCrudList` automatically initializes `recordActions`, attaches standard action handlers (`view`, `history`, `delete`) to `crud.tableProps.actionHandlers`, and exposes `<ModuleActionModals recordActions={crud.recordActions} />`.
>
> Manually call `useRecordActions` only when building non-standard pages, sub-tables, or standalone detail tabs.

---

## 📥 Import

```javascript
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';
// or
import useRecordActions from '@/hooks/useRecordActions';
```

---

## ⚙️ Parameters API

```typescript
useRecordActions(options?: object): UseRecordActionsReturn
```

| Option | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `modelName` | `string` | `'Record'` | No | Human-readable name of the entity shown in modal titles and toasts (e.g., `'Loan'`). |
| `deleteApiFn` | `Function` | — | No | Async function to delete record: `(id) => Promise<any>`. |
| `historyApiFn` | `Function` | — | No | Async function to fetch record history: `(id) => Promise<any>`. |
| `modelHistoryApiFn`| `Function` | — | No | Async function to fetch model history: `() => Promise<any>`. |
| `onDeleteSuccess` | `Function` | — | No | Callback invoked after successful deletion (e.g., `refetch`). |
| `basePath` | `string` | — | No | Base path for navigation (e.g., `'/loan/loan-management'`). |
| `selectedCompany` | `string` | — | No | Company ID to append as query param when navigating. |
| `recordLabel` | `Function` | — | No | Selector to format entity label in confirm modal: `(record) => string`. |

---

## 📤 Return Value

- **`handleDeleteClick(record)`**: Trigger handler to open delete confirmation dialog for a specific row.
- **`handleViewClick(record)`**: Trigger handler to navigate to the details page of a record.
- **`handleRecordHistoryClick(record)`**: Trigger handler to open audit trail modal for a specific row.
- **`handleModelHistoryClick()`**: Trigger handler to open model-level audit trail modal.
- **`deleteModalComponent`**: Pre-rendered `<DeleteConfirmModal />` element ready to include in JSX.
- **`recordHistoryModalComponent`**: Pre-rendered `<RecordHistoryModal />` element ready to include in JSX.
- **`modelHistoryModalComponent`**: Pre-rendered `<HistoryViewModal />` element ready to include in JSX.
- **`selectedRecord`** (`object|null`): Currently selected active record.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useCrudList } from '@/hooks/useCrudList';
import { useRecordActions } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import myApi from './utils/myApi';
import { MY_CONFIG } from './config/module.config';

export default function MyListPage() {
  const { tableProps, refetch } = useCrudList(MY_CONFIG, myApi);

  const {
    handleDeleteClick,
    handleViewClick,
    handleRecordHistoryClick,
    deleteModalComponent,
    recordHistoryModalComponent,
  } = useRecordActions({
    modelName: 'Investment Request',
    basePath: '/investment/employee-investment-management',
    deleteApiFn: myApi.delete,
    historyApiFn: myApi.getHistory,
    onDeleteSuccess: refetch,
    recordLabel: (record) => `${record.employee_name} (${record.investment_type})`,
  });

  const columns = [
    { header: 'Employee', accessor: 'employee_name' },
    { header: 'Amount', accessor: 'amount' },
  ];

  const actions = [
    { key: 'view', onClick: handleViewClick },
    { key: 'history', onClick: handleRecordHistoryClick },
    { key: 'delete', onClick: handleDeleteClick },
  ];

  return (
    <>
      <SmartTableSection
        {...tableProps}
        columns={columns}
        actions={actions}
      />

      {/* Render modal components once at the bottom */}
      {deleteModalComponent}
      {recordHistoryModalComponent}
    </>
  );
}
```

---

## ⚠️ Anti-Patterns & Best Practices

| Anti-Pattern (NEVER DO) | Recommended Pattern (DO THIS) |
| :--- | :--- |
| Copy-pasting `const [showDelete, setShowDelete] = useState(false)` across 20 pages | Use `useRecordActions` which handles modal visibility, active item, and in-flight states. |
| Forgetting to pass the `onDeleteSuccess` callback, leaving deleted rows in table | Pass `onDeleteSuccess: refetch` to immediately refresh data after deletion. |
| Writing raw delete handlers without error catching | `useRecordActions` catches errors and triggers warning toasts automatically. |

---

## 🔗 Related Components & Hooks
- [`DeleteConfirmModal`](../components/DeleteConfirmModal.md)
- [`RecordHistoryModal`](../components/RecordHistoryModal.md)
- [`useActionConfirm`](useActionConfirm.md)
- [`SmartTableSection`](../components/SmartTableSection.md)
