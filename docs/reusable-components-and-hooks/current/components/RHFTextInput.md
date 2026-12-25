# `RHFTextInput`

> **File Path:** [`src/components/form/rhf/RHFTextInput.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFTextInput.jsx)  
> **Type:** React Hook Form Controlled Input  
> **Role:** Standardized Text Input with Validation and Icons

---

## 📌 Overview

`RHFTextInput` connects a text input to `react-hook-form` via `<Controller>`.

### Features:
- Automatically extracts `error` from form state and shows red outline and validation text.
- Supports leading prefix icons and prefix/suffix text add-ons.
- Automatically handles `null` values gracefully by defaulting to `''`.

---

## 📥 Import

```javascript
import { RHFTextInput } from '@/components/form/rhf';
// or
import RHFTextInput from '@/components/form/rhf/RHFTextInput';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Input label text. |
| `placeholder` | `string` | — | No | Placeholder prompt text. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables input. |
| `prefixIcon` | `string` | — | No | Iconify icon name for leading adornment. |
| `prefixText` | `string` | — | No | Text add-on prepended before input. |
| `suffixText` | `string` | — | No | Text add-on appended after input. |
| `helperText` | `string` | — | No | Descriptive hint displayed below input. |
| `type` | `string` | `'text'` | No | HTML input type (`'text'`, `'email'`, `'password'`). |

---

## 💡 Real-World Usage Example

```jsx
<RHFTextInput
  name="remarks"
  label="Remarks / Justification"
  placeholder="Enter detailed reason..."
  prefixIcon="solar:pen-broken"
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`CrudModal`](CrudModal.md)
- [`RHFTextarea`](RHFTextarea.md)
- [`RHFDropdown`](RHFDropdown.md)
