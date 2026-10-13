# `RHFCheckboxGroup`

> **File Path:** [`src/components/form/rhf/RHFCheckboxGroup.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFCheckboxGroup.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Scrollable Multi-Select Checkbox Group for Array Values

---

## 📌 Overview

`RHFCheckboxGroup` manages array-based selections (e.g., `working_days: ['monday', 'tuesday']`, `tracking_methods: ['biometric', 'web']`) without any manual array filtering, pushing, or state tracking.

### Features:
- Automatically handles array addition and removal seamlessly.
- Enclosed in an auto-scrollable, bordered container card with customizable `maxHeight`.
- Shows red error outline and inline validation message if array validation fails (e.g. `z.array().min(1)`).
- Replaces legacy multi-line checkbox rendering loops.

---

## 📥 Import

```javascript
import { RHFCheckboxGroup } from '@/components/form/rhf';
// or
import RHFCheckboxGroup from '@/components/form/rhf/RHFCheckboxGroup';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Field name in form schema. |
| `label` | `string` | — | No | Group header label. |
| `options` | `Array<{ value, label, description }>` | `[]` | **Yes** | List of checkbox options. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to header. |
| `disabled` | `boolean` | `false` | No | Disables all checkboxes in the group. |
| `maxHeight` | `string` | `'240px'` | No | Maximum height for the scrollable container. |
| `columns` | `number` | `1` | No | Number of grid columns for options layout. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

```jsx
const WORKING_DAY_OPTIONS = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
];

<RHFCheckboxGroup
  name="working_days"
  label="Applicable Working Days"
  options={WORKING_DAY_OPTIONS}
  required
  maxHeight="220px"
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFCheckbox`](RHFCheckbox.md)
- [`RHFRadioGroup`](RHFRadioGroup.md)
- [`RHFMultiSelectDropdown`](RHFMultiSelectDropdown.md)
