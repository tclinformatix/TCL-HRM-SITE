# `CountBadge`

> **File Path:** [`src/components/ui/CountBadge.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/CountBadge.jsx)  
> **Type:** React UI / Specialized Badge Component  
> **Role:** Standardized Numeric Count Badge for Tables, Tabs, and Headers

---

## 📌 Overview

`CountBadge` provides a standardized visual representation for numeric counts (e.g., number of employees in a department, total items, associated records) in tables and card headers.

### Key Architectural Features:
1. **Built on `AppBadge`:** Guarantees theme contrast compliance in Light and Dark modes.
2. **Pill Shape & Monospace Font:** Pre-configured with `pill={true}` and `font-monospace` for tabular numeric rendering.
3. **Interactive Navigation:** Supports optional `onClick` handler for triggering filtered navigations or modals.

---

## 📥 Import

```javascript
import CountBadge from '@/components/ui/CountBadge';
// or named import
import { CountBadge } from '@/components/ui/CountBadge';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `count` | `number\|string` | — | **Yes** | Numeric count to display. Returns `—` if null/undefined. |
| `variant` | `string` | `'primary'` | No | Color theme (`'primary'`, `'info'`, `'success'`, `'secondary'`, etc.). |
| `onClick` | `Function` | — | No | Optional click handler for column navigation. |
| `className` | `string` | `''` | No | Additional CSS classes. |

---

## 💡 Real-World Usage Example

```jsx
// In Table column cell:
{
  key: 'assigned_employees_count',
  label: 'Employees',
  render: (val, row) => (
    <CountBadge
      count={val}
      variant="primary"
      onClick={() => router.push(`/salary/salary-structures/${row.id}?tab=employees`)}
    />
  ),
}
```

---

## 🔗 Related Components
- [`AppBadge`](AppBadge.md)
- [`StatusBadge`](StatusBadge.md)
- [`DateBadge`](DateBadge.md)
- [`CardTabs`](CardTabs.md)
