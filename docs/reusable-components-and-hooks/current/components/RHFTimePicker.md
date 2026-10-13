# `RHFTimePicker`

> **File Path:** [`src/components/form/rhf/RHFTimePicker.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFTimePicker.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Form Time Picker (HH:MM) with Clock Icon

---

## 📌 Overview

`RHFTimePicker` provides a standardized time input styled with Bootstrap form controls, a clock icon adornment, and standard validation error feedback.

### Features:
- Direct binding to `react-hook-form` via `useFormContext()`.
- Clock icon leading prefix.
- Standard ISO `HH:MM` format.
- Validation message rendering and required asterisks (`*`).

---

## 📥 Import

```javascript
import { RHFTimePicker } from '@/components/form/rhf';
// or
import RHFTimePicker from '@/components/form/rhf/RHFTimePicker';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Input label text. |
| `placeholder` | `string` | `'--:--'` | No | Placeholder prompt text. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables input interaction. |
| `helperText` | `string` | — | No | Descriptive subtitle below input. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
<RHFTimePicker
  name="grace_time"
  label="Grace Period"
  placeholder="00:15"
  helperText="Buffer time permitted past shift start before late penalty"
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFDatePicker`](RHFDatePicker.md)
- [`RHFTextInput`](RHFTextInput.md)
- [`CrudModal`](CrudModal.md)
