# `useRowSelection`

> **File Path:** [`src/hooks/useRowSelection.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useRowSelection.js)  
> **Type:** React Custom Hook  
> **Role:** Safe Current-Page Table Row Selection Manager

---

## 📌 Overview

`useRowSelection` manages row selection strictly on the current visible page of a table.

### Critical Safety Feature: Anti-Stale ID Protection
When a user filters or pages away, or when another user modifies the status of a row in the background, selected IDs can become stale. `useRowSelection` computes `validRows` and `validIds` strictly against what is **currently rendered on screen and still eligible** according to the `isSelectable` predicate.

This prevents the critical failure mode where an action (e.g. paying money or closing a requisition) acts on an old invisible ID.

---

## 📥 Import

```javascript
import useRowSelection from '@/hooks/useRowSelection';
```

---

## ⚙️ Parameters API

```typescript
useRowSelection(rows: Array<object>, isSelectable?: (row: object) => boolean, idKey?: string): UseRowSelectionReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `rows` | `Array<object>` | `[]` | **Yes** | Current page rows. |
| `isSelectable` | `Function` | `() => true` | No | Predicate: returns `false` if row cannot be selected (e.g., already closed). |
| `idKey` | `string` | `'id'` | No | Field key for unique identity. |

---

## 📤 Return Value

- **`validRows`** (`Array<object>`): Rows currently checked that are still valid and eligible. **Always pass this to the bulk modal action!**
- **`validIds`** (`Array<string|number>`): IDs of valid selected rows.
- **`isAllSelected`** (`boolean`): Whether every selectable row on this page is checked.
- **`isIndeterminate`** (`boolean`): Whether some (but not all) selectable rows are checked.
- **`selectRow(id, checked)`**: Toggles individual row.
- **`selectAll(checked)`**: Toggles all eligible rows on current page.
- **`columnProps`**: Props bundle ready to spread into `makeSelectionColumn(selection)` in table config.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useRowSelection from '@/hooks/useRowSelection';
import SmartTableSection from '@/components/table/SmartTableSection';

export default function RequisitionItemsPage({ items }) {
  const selection = useRowSelection(items, (item) => item.status === 'PENDING');

  const handleBulkApprove = () => {
    // Act safely on validRows only:
    console.log('Acting on:', selection.validRows);
  };

  return (
    <div>
      <button
        disabled={selection.validRows.length === 0}
        onClick={handleBulkApprove}
        className="btn btn-primary btn-sm mb-2"
      >
        Approve Selected ({selection.validRows.length})
      </button>

      {/* Table with selection column */}
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useCrossPageSelection`](useCrossPageSelection.md)
- [`SmartTableSection`](../components/SmartTableSection.md)
