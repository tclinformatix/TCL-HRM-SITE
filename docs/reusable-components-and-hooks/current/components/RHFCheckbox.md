# `RHFCheckbox`

> **File Path:** [`src/components/form/rhf/RHFCheckbox.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFCheckbox.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Single Square Boolean Checkbox

---

## 📌 Overview

`RHFCheckbox` binds a single square boolean checkbox directly to `react-hook-form`. It accesses form context automatically via `useFormContext()`, completely eliminating manual `<Controller>` render props.

### Features:
- Automatically casts values to boolean (`Boolean(field.value)`).
- Supports optional descriptive subtitle below the checkbox label.
- Renders red outline and inline validation feedback if required or invalid.
- Replaces legacy manual `<Form.Check>` ceremony.

---

## 📥 Import

```javascript
import { RHFCheckbox } from '@/components/form/rhf';
// or
import RHFCheckbox from '@/components/form/rhf/RHFCheckbox';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | **Yes** | Checkbox label text. |
| `description` | `string` | — | No | Optional subtitle or explanation text. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` and marks field required. |
| `disabled` | `boolean` | `false` | No | Disables input interaction. |
| `className` | `string` | — | No | Additional CSS class names. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
<RHFCheckbox
  name="is_flexible_time"
  label="Enable Flexible Work Timing"
  description="Allow employees to adjust daily entry and exit times within core window"
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFCheckboxGroup`](RHFCheckboxGroup.md)
- [`RHFSwitch`](RHFSwitch.md)
- [`CrudModal`](CrudModal.md)
