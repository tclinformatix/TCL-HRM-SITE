# `UniversalDatePicker`

> **File Path:** [`src/components/form/UniversalDatePicker.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/UniversalDatePicker.jsx)  
> **Type:** React UI / Input Component  
> **Role:** Standalone Single Date and Date Range Picker

---

## 📌 Overview

`UniversalDatePicker` is the standalone, non-RHF date input component used in filter bars, reports, and custom views.

---

## 📥 Import

```javascript
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `value` | `string\|Date`| `''` | **Yes** | Selected date (`YYYY-MM-DD`). |
| `onChange` | `Function` | — | **Yes** | Callback: `(dateString) => void`. |
| `label` | `string` | — | No | Input label. |
| `placeholder` | `string` | `'Select date'` | No | Prompt text. |
| `minDate` | `string\|Date`| — | No | Minimum selectable date constraint. |
| `maxDate` | `string\|Date`| — | No | Maximum selectable date constraint. |
| `isClearable` | `boolean` | `true` | No | Show clear icon. |

---

## 💡 Real-World Usage Example

```jsx
<UniversalDatePicker
  label="Filter by Date"
  value={selectedDate}
  onChange={(dateStr) => setSelectedDate(dateStr)}
  isClearable
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFDatePicker`](RHFDatePicker.md)
- [`CrudFilterBar`](CrudFilterBar.md)
