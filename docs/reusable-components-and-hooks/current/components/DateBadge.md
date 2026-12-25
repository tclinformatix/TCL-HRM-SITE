# `DateBadge`

> **File Path:** [`src/components/ui/DateBadge.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/DateBadge.jsx)  
> **Type:** React UI / Specialized Badge Component  
> **Role:** Standardized, Theme-Aware Date Display for Tables, Cards, and Modals

---

## 📌 Overview

`DateBadge` displays calendar dates in a standardized, high-contrast, theme-aware format across tables, details pages, and modal summaries.

### Key Architectural Features:
1. **Built on `AppBadge`:** Inherits automatic contrast compliance for both Light and Dark modes.
2. **Monospace Tabular Numerals:** Ensures fixed-width alignment so dates line up cleanly in table columns without layout jitter.
3. **Optional Calendar Icon:** Pre-wired with `'solar:calendar-date-broken'` icon with proper vertical alignment and subtle spacing.
4. **Integrated Date Formatter:** Pass `format={true}` to automatically run dates through [`formatDateText`](../../../src/utils/formatDateText.js).

---

## 📥 Import

```javascript
import DateBadge from '@/components/ui/DateBadge';
// or named import
import { DateBadge } from '@/components/ui/DateBadge';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `value` / `children` | `string\|Date` | — | **Yes** | Date string or object to display. Returns `—` if empty. |
| `variant` | `string` | `'primary'` | No | Color theme (`'primary'`, `'secondary'`, `'info'`, `'success'`, `'dark'`, `'warning'`). |
| `showIcon` | `boolean` | `true` | No | Whether to show leading calendar icon. |
| `format` | `boolean` | `false` | No | If `true`, runs the date through `formatDateText(...)`. |
| `size` | `'sm'\|'md'\|'lg'` | `'md'` | No | Badge sizing. Defaults to `'md'`. |
| `pill` | `boolean` | `false` | No | Render as pill shape. |
| `className` | `string` | `''` | No | Additional classes. |

---

## 💡 Real-World Usage Examples

### 1. In Table Column Configurations
```jsx
// src/app/(admin)/salary/salary-structures/hooks/useSalaryStructureTableConfig.js
{
  key: 'effective_date',
  label: 'Effective Date',
  render: (val) => <DateBadge value={val} format size="sm" />,
}
```

### 2. In Details Header / Card Summary
```jsx
<DateBadge value={record.created_at} format variant="info" pill />
```

---

## 🔗 Related Components
- [`AppBadge`](AppBadge.md)
- [`StatusBadge`](StatusBadge.md)
- [`CountBadge`](CountBadge.md)
