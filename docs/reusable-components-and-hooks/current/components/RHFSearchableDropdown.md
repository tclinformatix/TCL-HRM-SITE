# `RHFSearchableDropdown`

> **File Path:** [`src/components/form/rhf/RHFSearchableDropdown.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFSearchableDropdown.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Pre-wired Single-Choice Searchable Dropdown

---

## 📌 Overview

`RHFSearchableDropdown` wraps [`UniversalSearchableDropdown`](UniversalSearchableDropdown.md) directly into `react-hook-form`. It eliminates manual `<Controller>` render props for searchable single-select pickers (e.g. week start day, shift selector, payment mode).

### Features:
- Direct form integration via `useFormContext()`.
- Searchable filter bar inside dropdown menu.
- Supports compact styling (`compact={true}`).
- Automatically exposes validation errors with standard red outline and message.

---

## 📥 Import

```javascript
import { RHFSearchableDropdown } from '@/components/form/rhf';
// or
import RHFSearchableDropdown from '@/components/form/rhf/RHFSearchableDropdown';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Input label text. |
| `options` | `Array<any>` | `[]` | **Yes** | Options array. |
| `valueKey` | `string` | `'value'` | No | Key or getter function to extract option value. |
| `labelKey` | `string` | `'label'` | No | Key or getter function to extract option label. |
| `placeholder` | `string` | `'Select option...'` | No | Prompt text when no value selected. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `disabled` | `boolean` | `false` | No | Disables the dropdown. |
| `compact` | `boolean` | `false` | No | Renders in compact form style. |
| `clearable` | `boolean` | `false` | No | Allows clearing the selection to `null`. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
const DAY_OPTIONS = [
  { value: 'monday', label: 'Monday' },
  { value: 'sunday', label: 'Sunday' },
  { value: 'saturday', label: 'Saturday' },
];

<RHFSearchableDropdown
  name="week_start_date"
  label="Week Start Day"
  options={DAY_OPTIONS}
  placeholder="Select week start day..."
  compact
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`UniversalSearchableDropdown`](UniversalSearchableDropdown.md)
- [`RHFMultiSelectDropdown`](RHFMultiSelectDropdown.md)
- [`RHFDropdown`](RHFDropdown.md)
