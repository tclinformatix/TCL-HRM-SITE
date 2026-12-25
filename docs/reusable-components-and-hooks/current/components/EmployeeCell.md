# `EmployeeCell`

> **File Path:** [`src/components/table/EmployeeCell.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/table/EmployeeCell.jsx)  
> **Type:** React UI / Table Cell Primitive  
> **Role:** Canonical Employee Identity Cell Across HRM & ERP Tables

---

## 📌 Overview

`EmployeeCell` renders a standardized employee identity block:
- **Line 1:** Full Name (`text-body-emphasis`) + optional `(EMP-ID)` monospace badge + optional inline `StatusBadge`.
- **Line 2:** Truncated `Department • Designation` metadata (or custom `subText`).
- **Optional Link & Avatar:** Wraps the primary title in [`TableLink`](TableLink.md) when `href` or `basePath` + `id` is supplied, and optionally displays a circular avatar (`showAvatar`).

For table configurations, prefer [`makeEmployeeColumn`](TableColumns.md) from `@/core` rather than calling `EmployeeCell` directly.

---

## 📥 Import

```javascript
import { EmployeeCell, makeEmployeeColumn } from '@/core';
```

---

## ⚙️ Props API

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `employee` | `object` | `undefined` | Explicit employee object (`row.employee_details` or normalized object) |
| `row` | `object` | `undefined` | Full table row (auto-extracts `employee_details`, `employee`, `operator_information`, or root) |
| `name` | `string` | `undefined` | Explicit employee name override |
| `employeeId` | `string\|number` | `undefined` | Explicit employee code/ID override |
| `department` | `string` | `undefined` | Explicit department override |
| `designation` | `string` | `undefined` | Explicit designation override |
| `status` | `string` | `undefined` | Explicit employee status override |
| `photo` | `string` | `undefined` | Explicit avatar URL override |
| `subText` | `ReactNode` | `undefined` | Custom subtitle override |
| `maxWidth` | `string\|number` | `'280px'` | Max width for subtitle truncation |
| `showId` | `boolean` | `true` | Show `(EMP-ID)` badge |
| `showMeta` | `boolean` | `true` | Show `Department • Designation` line |
| `showStatus` | `boolean` | `false` | Show inline `StatusBadge` next to name |
| `showAvatar` | `boolean` | `false` | Show circular avatar thumbnail |
| `basePath` | `string` | `undefined` | Base route for `TableLink` navigation |
| `id` | `string\|number` | `row?.id` | Record ID appended to `basePath` |
| `href` | `string` | `undefined` | Explicit destination URL |
| `stopPropagation` | `boolean` | `false` | Stop click propagation on `TableLink` |

---

## 🔗 Related Components
- [`TableColumns`](TableColumns.md)
- [`TableLink`](TableLink.md)
- [`StatusBadge`](StatusBadge.md)
