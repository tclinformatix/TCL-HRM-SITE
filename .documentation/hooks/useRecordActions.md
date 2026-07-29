# `useRecordActions` & `<ModuleActionModals>` Reference

The `useRecordActions` hook simplifies standard table registry row interactions: viewing detail pages, displaying deletion confirmation modals, viewing row-level audit trails, and showing global module history modals. It handles and coordinates modal visibility and API requests automatically.

---

## 1. `useRecordActions` API Signature

```javascript
import { useRecordActions } from '@/hooks/useRecordActions';

const recordActions = useRecordActions(options);
```

### Options (`options` object)
| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `modelName` | `string` | `'Record'` | Name of the entity displayed in modals (e.g. `'Loan Request'`). |
| `basePath` | `string` | `undefined` | Route prefix for detail view navigation (e.g. `'/loan/loan-management'`). |
| `selectedCompany` | `string` | `undefined` | Active company context ID, appended to detail URL queries. |
| `urlCompanyKey` | `string` | `'company'` | Query parameter key for the company ID when navigating. |
| `deleteApiFn` | `Function` | `null` | API deletion function signature: `(id) => Promise`. If provided, enables deletion confirmation modals. |
| `historyApiFn` | `Function` | `null` | API function to fetch record history: `(id) => Promise`. If provided, enables row-level history. |
| `modelHistoryApiFn`| `Function` | `null` | API function to fetch module-wide history: `() => Promise`. If provided, enables global history. |
| `successMessage` | `string` | `'{modelName} deleted successfully.'` | Toast text on successful deletes. |
| `errorMessage` | `string` | `'Failed to delete {modelName}.'` | Toast text on deletion errors. |
| `onDeleteSuccess` | `Function` | `null` | Callback executed after successful deletion (e.g., to reload lists). |
| `recordLabel` | `Function` | `null` | Selector returning a string label for the row in confirmation modals: `(row) => string`. |

---

## 2. Companion Component: `<ModuleActionModals />`

To avoid rendering redundant modal tags inside the layout markup of every page, mount the companion component `<ModuleActionModals />` at the bottom of your page, passing the `recordActions` instance returned by the hook.

```jsx
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

// Inside Page component:
const recordActions = useRecordActions({
  modelName: 'Loan',
  basePath: '/loan/loan-management',
  selectedCompany: companyId,
  deleteApiFn: loanApi.delete,
  historyApiFn: loanApi.getHistory,
  onDeleteSuccess: () => fetchLoans(),
});

return (
  <>
    {/* Page Layout / Table */}
    <SmartTableSection
      data={loans}
      actions={[
        { key: 'view', onClick: recordActions.handleView },
        { key: 'delete', onClick: recordActions.deleteConfirmModal.show },
        { key: 'history', onClick: recordActions.recordHistoryModal.show }
      ]}
    />

    {/* Orchestrate Modals */}
    <ModuleActionModals recordActions={recordActions} />
  </>
);
```

---

## 3. Configuration & Modal Integration

### Delete Confirmations
When `deleteConfirmModal.show(record)` is called:
1. The hook stores the target record in `selectedRecord` state.
2. It prompts the user with an `<ActionConfirmModal>` using a label retrieved from the `recordLabel` function (falls back to common keys like `name`, `issue_no` or `#id`).
3. If confirmed, it executes `deleteApiFn(id)`, flashes a success/danger toast, closes the modal, and triggers `onDeleteSuccess()`.

### Row Level / Global History
* **Row History**: Passing `historyApiFn` mounts a `<RecordHistoryModal>` displaying modification trails (changes, creators, and timestamps) for that specific record ID.
* **Global History**: Passing `modelHistoryApiFn` mounts a `<HistoryViewModal>` for audit-trail reports covering the entire module (global logs).
