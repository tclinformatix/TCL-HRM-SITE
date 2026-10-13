# `RHFMultiSelectDropdown`

> **File Path:** [`src/components/form/rhf/RHFMultiSelectDropdown.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFMultiSelectDropdown.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Multi-Select Dropdown with Badges & In-Menu Search

---

## 📌 Overview

`RHFMultiSelectDropdown` wraps [`UniversalMultiSelectDropdown`](UniversalMultiSelectDropdown.md) for multi-item selection. It stores an array of selected keys/values in the form state and renders interactive badge pills.

### Features:
- Direct binding to `react-hook-form` without manual `<Controller>`.
- Displays selected options as dismissible badge pills.
- Built-in live search within the dropdown menu.
- Standard error feedback and required indicator.

---

## 📥 Import

```javascript
import { RHFMultiSelectDropdown } from '@/components/form/rhf';
// or
import RHFMultiSelectDropdown from '@/components/form/rhf/RHFMultiSelectDropdown';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Input label text. |
| `items` / `options`| `Array<any>` | `[]` | **Yes** | Array of selectable items. |
| `placeholder` | `string` | `'Select...'` | No | Prompt text. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables the dropdown. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
<RHFMultiSelectDropdown
  name="allowed_locations"
  label="Allowed Branch Locations"
  items={locationOptions}
  placeholder="Select locations where punches are valid..."
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`UniversalMultiSelectDropdown`](UniversalMultiSelectDropdown.md)
- [`RHFSearchableDropdown`](RHFSearchableDropdown.md)
- [`RHFCheckboxGroup`](RHFCheckboxGroup.md)
