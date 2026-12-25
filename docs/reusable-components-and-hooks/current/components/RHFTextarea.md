# `RHFTextarea`

> **File Path:** [`src/components/form/rhf/RHFTextarea.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFTextarea.jsx)  
> **Type:** React Hook Form Controlled Multi-Line Textarea  
> **Role:** Multi-Line Input for Justifications, Remarks, and Reasons

---

## 📌 Overview

`RHFTextarea` provides multi-line text input with:
- Configurable row height (`rows`).
- Auto-validation error display.
- Optional character limit counts.

---

## 📥 Import

```javascript
import { RHFTextarea } from '@/components/form/rhf';
// or
import RHFTextarea from '@/components/form/rhf/RHFTextarea';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `label` | `string` | — | No | Input label text. |
| `placeholder` | `string` | — | No | Placeholder prompt text. |
| `rows` | `number` | `3` | No | Initial visible line rows. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables textarea. |

---

## 💡 Real-World Usage Example

```jsx
<RHFTextarea
  name="resignation_reason"
  label="Reason for Resignation"
  placeholder="Provide detailed explanation..."
  rows={4}
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFTextInput`](RHFTextInput.md)
- [`CrudModal`](CrudModal.md)
