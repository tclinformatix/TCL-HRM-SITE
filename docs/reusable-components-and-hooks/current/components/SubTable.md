# `SubTable`

> **File Path:** [`src/components/table/SubTable.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/SubTable.jsx)  
> **Type:** React UI / Table Component  
> **Role:** Dual-Engine Nested Sub-Table for Line Items & Child Records

---

## 📌 Overview

`SubTable` is designed for secondary, child, or sub-entity tables inside detail views (such as Loan Installment schedules, Salary breakdown lines, or Requisition line items).

### Dual-Engine Capability:
1. **Client-Side Engine**: Pass `data={inMemoryArray}` and `SubTable` performs client-side search filtering and in-memory pagination automatically.
2. **Server-Side Engine**: Pass `queryKey={['key']}` and `fetchFn={apiFn}` and `SubTable` leverages TanStack Query with cached pagination and debounced server searching.

---

## 📥 Import

```javascript
import SubTable from '@/components/table/SubTable';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `title` | `string` | — | No | Table section header title. |
| `icon` | `string` | — | No | Header icon name. |
| `columns` | `Array<object>` | `[]` | **Yes** | Column definitions. |
| `data` | `Array<object>` | — | No | Array of rows (activates Client-Side Engine). |
| `queryKey` | `Array<any>` | — | No | TanStack Query key (activates Server-Side Engine). |
| `fetchFn` | `Function` | — | No | Server fetch function: `(params) => Promise<object>`. |
| `searchable` | `boolean` | `true` | No | Show search input box. |
| `defaultPageSize`| `number` | `10` | No | Initial rows per page. |
| `actions` | `ReactNode` | `null` | No | Header actions (e.g. `+ Add Line Item`). |
| `onRowClick` | `Function` | — | No | Row click callback: `(record) => void`. |
| `emptyText` | `string` | `'No records found.'` | No | Fallback message when data is empty. |

---

## 💡 Real-World Usage Example (Client-Side In-Memory)

```jsx
'use client';

import React from 'react';
import SubTable from '@/components/table/SubTable';
import { formatCurrency } from '@/utils/numberFormatter';

export default function LoanInstallmentSchedule({ installments }) {
  const columns = [
    { header: 'Installment #', accessor: 'installment_number' },
    { header: 'Due Date', accessor: 'due_date' },
    {
      header: 'Amount',
      accessor: 'amount',
      cell: (row) => formatCurrency(row.amount),
    },
    { header: 'Status', accessor: 'status' },
  ];

  return (
    <SubTable
      title="Installment Schedule"
      icon="solar:calendar-broken"
      columns={columns}
      data={installments}
      defaultPageSize={12}
    />
  );
}
```

---

## 🔗 Related Components & Hooks
- [`SmartTableSection`](SmartTableSection.md)
- [`PaginationBar`](PaginationBar.md)
