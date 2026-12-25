# `TableLink`

> **File Path:** [`src/components/table/TableLink.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/TableLink.jsx)  
> **Type:** React UI / Navigation Component  
> **Role:** Standardized Clickable Link inside Table Rows and Grids

---

## 📌 Overview

`TableLink` standardizes navigational links inside table columns. It ensures:
- Proper styling with subtle hover-underline micro-animation.
- Support for secondary subtitles/codes (`subText`) beneath the main link text.
- Event propagation stopping (`stopPropagation`) so clicking the link doesn't trigger parent row selection.
- Graceful fallback: renders `'—'` when the text is missing, or plain text when `disabled={true}`.

---

## 📥 Import

```javascript
import TableLink from '@/components/table/TableLink';
// or
import TableLink from '@/components/ui/TableLink';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `href` | `string` | — | No | Target destination URL. |
| `basePath` | `string` | — | No | Base path prefix (e.g. `'/loan/loan-management'`). Combined with `id`. |
| `id` | `string\|number`| — | No | Entity ID appended to `basePath`. |
| `children` | `ReactNode` | — | No | Link content or label. |
| `label` | `string` | — | No | Fallback label if `children` omitted. |
| `subText` | `ReactNode` | — | No | Small secondary text displayed beneath the link (e.g., employee code or designation). |
| `variant` | `'primary'\|'dark'\|'info'\|'secondary'` | `'primary'` | No | Color theme. |
| `disabled` | `boolean` | `false` | No | Renders as non-clickable plain text if true. |
| `stopPropagation`| `boolean`| `false` | No | Prevents row click events when link is clicked. |

---

## 💡 Real-World Usage Example

```jsx
// In Table column definition:
{
  header: 'Employee',
  accessor: 'employee_name',
  cell: (row) => (
    <TableLink
      basePath="/employee-management/employees"
      id={row.employee_id}
      subText={row.designation_name}
    >
      {row.employee_name}
    </TableLink>
  ),
}
```

---

## 🔗 Related Components & Hooks
- [`SmartTableSection`](SmartTableSection.md)
- [`SubTable`](SubTable.md)
