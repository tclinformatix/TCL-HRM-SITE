# `PaginationBar`

> **File Path:** [`src/components/table/PaginationBar.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/PaginationBar.jsx)  
> **Type:** React UI / Navigation Component  
> **Role:** Standalone Pagination & Rows-Per-Page Selector

---

## 📌 Overview

`PaginationBar` provides a responsive, accessible pagination footer with:
1. **Adaptive Page Jumpers**: Ellipsis logic showing first, last, and window of adjacent pages.
2. **Rows-Per-Page Selector**: Dropdown options (`[5, 10, 20, 50, 100]`) with instant callback.
3. **Automatic Table Scroll-Up**: Automatically calls `scrollTableToTop` on page change to return the viewport to the top of the table.

---

## 📥 Import

```javascript
import PaginationBar from '@/components/table/PaginationBar';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `info` | `object` | `{}` | **Yes** | Pagination metadata: `{ currentPage, totalPage, totalRecords }`. |
| `onPage` | `Function` | — | **Yes** | Page select handler: `(pageNumber) => void`. |
| `pageSize` | `number` | `20` | No | Current rows per page. |
| `onPageSizeChange`| `Function`| — | No | Page size select handler: `(newSize) => void`. |
| `disabled` | `boolean` | `false` | No | Disable all page clicks during loading. |
| `compact` | `boolean` | `false` | No | Compact height variant. |

---

## 💡 Real-World Usage Example

```jsx
<PaginationBar
  info={pagination}
  onPage={(p) => setPage(p)}
  pageSize={pageSize}
  onPageSizeChange={(size) => setPageSize(size)}
  disabled={isLoading}
/>
```

---

## 🔗 Related Components & Hooks
- [`SmartTableSection`](SmartTableSection.md)
- [`SubTable`](SubTable.md)
- [`useCrudList`](../hooks/useCrudList.md)
