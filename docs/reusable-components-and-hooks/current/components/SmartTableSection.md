# `SmartTableSection`

> **File Path:** [`src/components/table/SmartTableSection.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/SmartTableSection.jsx)  
> **Type:** React UI / Table Wrapper Component  
> **Role:** High-Density Table Container with Search, Pagination, and Action Mapping

---

## 📌 Overview

`SmartTableSection` is the unified table container for all list registries in the ERP. It wraps stateless table rendering ([`TableView.jsx`](TableView.md)) and automatically manages:
1. **Debounced Search Bar**: Shows search box only when necessary (or when company is chosen).
2. **Standardized Pagination**: Interlocks with [`PaginationBar`](PaginationBar.md), preserving page sizes and page jumpers.
3. **Row Action Dispatcher**: Automatically transforms declarative action descriptors (`edit`, `delete`, `view`, `history`, `submit`, `resolve`, etc.) into soft-styled buttons or [`RichActionDropdown`](RichActionDropdown.md) menus with built-in permission evaluation.
4. **Zero-Data & Prompt States**: Displays helpful instructions ("Select a company to load records") before company context is chosen, or empty states ("No records found").
5. **Auto Sequence Numbering (`#`)**: Automatically calculates and renders 1-based sequential row numbers matching active page offsets.

---

## 📥 Import

```javascript
import SmartTableSection from '@/components/table/SmartTableSection';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `data` | `Array<object>` | `[]` | **Yes** | Array of record objects to render as rows. |
| `columns` | `Array<object>` | `[]` | **Yes** | Column definitions array (headers, accessors, custom cells). |
| `actions` | `Array<string\|object>` | `[]` | No | Row actions descriptor array. Supports simple strings (e.g. `['view', 'history']`) or custom action objects. |
| `actionHandlers` | `object` | `{}` | No | Map of handlers: `{ view, edit, delete, history, clone }`. Automatically supplied by `crud.tableProps`! |
| `onView` / `onEdit` / `onDelete` / `onHistory` / `onClone` | `Function` | — | No | Direct action callbacks forwarded to `TableView`. |
| `pagination` | `object` | `{ currentPage: 1, totalPage: 1, totalRecords: 0 }` | **Yes** | Pagination status object. |
| `tableLoading` | `boolean` | `false` | No | Loading spinner state. |
| `searchText` | `string` | `''` | No | Current search string. |
| `onSearchChange`| `Function` | — | No | Search input change callback. |
| `pageSize` | `number` | `20` | No | Current page size. |
| `onPageSizeChange`| `Function` | — | No | Page size select callback. |
| `onPageChange` | `Function` | — | No | Page number select callback. |
| `company` | `string` | `''` | No | Active selected company ID. |
| `requireCompany`| `boolean` | `true` | No | Whether to gate table loading on company selection. |
| `can` | `object` | `null` | No | Permissions object from `useModulePermissions` for gating row action buttons. |
| `showSerial` | `boolean` | `true` | No | Prepend `#` row sequence numbering column. |
| `onRowClick` | `Function` | — | No | Row click handler: `(record, event) => void`. |
| `emptyText` | `string` | `'No records found.'` | No | Text when data is empty and company is active. |

---

## ⚙️ Row Actions Configuration Structure

Row actions can now be defined with **zero repetitive boilerplate**:

### 1. Ultra-Concise String Action Array (Recommended)
`TableView` automatically binds action icons, labels, tooltips, and **evaluates RBAC permissions** (`edit` ➔ `can.update`, `delete` ➔ `can.delete`, `history` ➔ `can.auditView`, `view` ➔ `can.view`, `clone` ➔ `can.create`):

```javascript
// In useMyTableConfig.js:
const actions = useMemo(() => ['view', 'history'], []);
// Or with edit and delete:
const actions = useMemo(() => ['view', 'edit', 'history', 'delete'], []);

return { columns, actions };
```

Standard handlers (`view`, `history`, `delete`) are **automatically wired by `crud.tableProps`** through `actionHandlers`.

### 2. Custom Business Logic or Row Conditions
When an action requires custom modal triggers or row-level conditions:

```javascript
const actions = [
  'view',
  {
    key: 'edit',
    // Only use visibleWhen for row-level business conditions (e.g. draft only):
    visibleWhen: (row) => row.status === 'draft',
    onClick: handleOpenEditModal,
  },
  'history',
  'delete',
];
```

> [!WARNING]
> **Never pass redundant RBAC checks like `visibleWhen: () => can?.update` or `row?.can_edit !== false`** (when the backend does not provide row permission flags). `TableView` already gates `can.update`, `can.delete`, and `can.auditView` automatically!

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useCrudList } from '@/hooks/useCrudList';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { MY_CONFIG } from './config/module.config';
import myApi from './utils/myApi';
import useMyTableConfig from './hooks/useMyTableConfig';

export default function MyListPage() {
  const { can } = useModulePermissions(MY_CONFIG.featureName);
  
  // crud.tableProps bundles data, pagination, search, AND actionHandlers:
  const crud = useCrudList(MY_CONFIG, myApi);
  
  // Zero-boilerplate hook: no prop drilling needed!
  const { columns, actions } = useMyTableConfig();

  return (
    <SmartTableSection
      {...crud.tableProps}
      columns={columns}
      actions={actions}
      can={can}
    />
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useCrudList`](../hooks/useCrudList.md)
- [`PaginationBar`](PaginationBar.md)
- [`TableLink`](TableLink.md)
- [`RichActionDropdown`](RichActionDropdown.md)
- [`GroupedSmartTableSection`](GroupedSmartTableSection.md)
