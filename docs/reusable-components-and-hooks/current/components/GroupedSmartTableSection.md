# `GroupedSmartTableSection`

> **File Path:** [`src/components/table/GroupedSmartTableSection.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/GroupedSmartTableSection.jsx)  
> **Type:** React UI / Table Component  
> **Role:** Grouped Accordion-Style Table Section

---

## 📌 Overview

`GroupedSmartTableSection` renders records grouped by categories (e.g. Budget Heads, Departments, Job Grades), allowing users to expand or collapse individual group tables.

---

## 📥 Import

```javascript
import GroupedSmartTableSection from '@/components/table/GroupedSmartTableSection';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `sections` | `Record<string, Array<object>>` | `{}` | **Yes** | Records keyed by group name. |
| `renderSectionTable`| `Function` | — | **Yes** | Render prop: `(sectionKey, items) => ReactNode`. |
| `labelMap` | `Record<string, string>` | `{}` | No | Prettified title lookup for group keys. |
| `pagination` | `object` | — | No | Pagination metadata object. |
| `searchText` | `string` | `''` | No | Search text string. |
| `onSearchChange`| `Function` | — | No | Search input change callback. |

---

## 🔗 Related Components & Hooks
- [`SmartTableSection`](SmartTableSection.md)
- [`SubTable`](SubTable.md)
