# `RHFSwitch`

> **File Path:** [`src/components/form/rhf/RHFSwitch.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFSwitch.jsx)  
> **Type:** React Hook Form Controlled Switch  
> **Role:** Boolean Toggle Switch for Settings and Flags

---

## 📌 Overview

`RHFSwitch` provides a toggle switch input connected to a boolean form property (e.g., `is_active`, `is_taxable`, `auto_approve`).

---

## 📥 Import

```javascript
import { RHFSwitch } from '@/components/form/rhf';
// or
import RHFSwitch from '@/components/form/rhf/RHFSwitch';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `label` | `string` | — | **Yes** | Toggle label text. |
| `disabled` | `boolean` | `false` | No | Disables switch. |

---

## 💡 Real-World Usage Example

```jsx
<RHFSwitch
  name="is_tax_exempt"
  label="Tax Exempt Investment"
/>
```

---

## 🔗 Related Components & Hooks
- [`CrudModal`](CrudModal.md)
