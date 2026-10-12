# `RHFDatePicker`

> **File Path:** [`src/components/form/rhf/RHFDatePicker.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFDatePicker.jsx)  
> **Type:** React Hook Form Controlled Date Picker  
> **Role:** Date Selector with ISO-8601 String Formatting and Calendar Popup

---

## 📌 Overview

`RHFDatePicker` handles single date selection inside React Hook Form. It:
1. Opens an accessible calendar picker popup with month/year navigation.
2. Synchronizes with form state as standard `YYYY-MM-DD` strings.
3. Supports minimum date (`minDate`) and maximum date (`maxDate`) constraints.

---

## 📥 Import

```javascript
import { RHFDatePicker } from '@/components/form/rhf';
// or
import RHFDatePicker from '@/components/form/rhf/RHFDatePicker';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `label` | `string` | — | No | Input label text. |
| `minDate` | `string\|Date`| — | No | Earliest selectable date. |
| `maxDate` | `string\|Date`| — | No | Latest selectable date. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables picker. |

---

## 💡 Real-World Usage Example

```jsx
<RHFDatePicker
  name="effective_date"
  label="Effective Date"
  minDate={new Date()} // cannot pick dates in the past
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`UniversalDatePicker`](UniversalDatePicker.md)
- [`CrudModal`](CrudModal.md)
