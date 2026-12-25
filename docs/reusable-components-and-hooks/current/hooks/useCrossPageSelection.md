# `useCrossPageSelection`

> **File Path:** [`src/hooks/useCrossPageSelection.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useCrossPageSelection.js)  
> **Type:** React Custom Hook  
> **Role:** Persistent Multi-Page Batch Selection with "Select All Matching"

---

## 📌 Overview

When implementing bulk operations (e.g. bulk salary disbursement, bulk approval, bulk export), standard single-page selections discard ticked items as soon as a user clicks "Next Page".

`useCrossPageSelection` solves this problem by:
1. **Preserving Selections Across Pages**: Ticking 5 items on Page 1 and 10 items on Page 2 retains all 15 items in a persistent `Map`.
2. **Whole Row Retention**: Stores the entire record object, meaning amounts, names, and codes are immediately available for bulk actions without refetching.
3. **Select All Matching (Unpaged)**: Supports a `fetchAllMatching()` callback so users can select hundreds or thousands of matching records in one click.

---

## 📥 Import

```javascript
import useCrossPageSelection from '@/hooks/useCrossPageSelection';
```

---

## ⚙️ Parameters API

```typescript
useCrossPageSelection(pageRows: Array<object>, options?: object): UseCrossPageSelectionReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `pageRows` | `Array<object>` | `[]` | **Yes** | Array of record objects rendered on the current page. |
| `options.idKey` | `string` | `'id'` | No | Field name acting as the unique identifier. |
| `options.isSelectable`| `Function` | `() => true` | No | Predicate function: `(row) => boolean`. Rows returning `false` cannot be checked. |
| `options.fetchAllMatching`| `Function` | — | No | Async function to fetch all matching unpaged records for "Select All N" action. |

---

## 📤 Return Value

- **`selected`** (`Map<string|number, object>`): Key-value map of all selected rows across all pages.
- **`selectedIds`** (`Array<string|number>`): Array of selected IDs.
- **`selectedCount`** (`number`): Total count of currently selected items across pages.
- **`onSelectRow(id, checked)`**: Handler to toggle a single row.
- **`onSelectAll(checked)`**: Handler to toggle all selectable rows on the current visible page.
- **`selectAllMatching()`**: Async handler to fetch and select every row matching the active query filters.
- **`clearSelection()`**: Empties the selection map.
- **`columnProps`**: Object ready to spread into `makeSelectionColumn(selection)` for the table configuration.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useCrossPageSelection from '@/hooks/useCrossPageSelection';
import SmartTableSection from '@/components/table/SmartTableSection';

export default function BulkDisbursementPage({ records, fetchAllUnpaged }) {
  const selection = useCrossPageSelection(records, {
    isSelectable: (row) => row.status === 'APPROVED',
    fetchAllMatching: fetchAllUnpaged,
  });

  return (
    <div>
      {selection.selectedCount > 0 && (
        <div className="alert alert-info d-flex justify-content-between align-items-center">
          <span>{selection.selectedCount} records selected across pages.</span>
          <div className="d-flex gap-2">
            <button className="btn btn-sm btn-link" onClick={selection.selectAllMatching}>
              Select all matching records
            </button>
            <button className="btn btn-sm btn-primary" onClick={() => {/* trigger bulk action */}}>
              Bulk Disburse
            </button>
          </div>
        </div>
      )}

      {/* Table renders checkboxes using selection.columnProps */}
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useRowSelection`](useRowSelection.md)
- [`SmartTableSection`](../components/SmartTableSection.md)
