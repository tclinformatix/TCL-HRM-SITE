# `UniversalMultiSelectDropdown`

> **File Path:** [`src/components/form/UniversalMultiSelectDropdown.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/UniversalMultiSelectDropdown.jsx)  
> **Type:** React UI / Input Component  
> **Role:** Tagged Multi-Select Dropdown with Checkboxes and Search

---

## 📌 Overview

`UniversalMultiSelectDropdown` allows selecting multiple options from a list, displaying selected choices as removable tag pills inside the input field.

---

## 📥 Import

```javascript
import UniversalMultiSelectDropdown from '@/components/form/UniversalMultiSelectDropdown';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `options` | `Array<object>` | `[]` | **Yes** | Options list `[{ value, label }, ...]`. |
| `selectedValues`| `Array<string\|number>`| `[]` | **Yes** | Array of currently selected values. |
| `onChange` | `Function` | — | **Yes** | Callback receiving array of values: `(newValues) => void`. |
| `placeholder` | `string` | `'Select...'` | No | Prompt text. |
| `label` | `string` | `null` | No | Label text. |
| `disabled` | `boolean` | `false` | No | Disables dropdown. |

---

## 💡 Real-World Usage Example

```jsx
<UniversalMultiSelectDropdown
  label="Assigned Roles"
  options={[
    { value: '1', label: 'HR Executive' },
    { value: '2', label: 'Payroll Manager' },
    { value: '3', label: 'Approver' },
  ]}
  selectedValues={selectedRoleIds}
  onChange={(newIds) => setSelectedRoleIds(newIds)}
  placeholder="Select roles..."
/>
```

---

## 🔗 Related Components & Hooks
- [`UniversalSearchableDropdown`](UniversalSearchableDropdown.md)
- [`RHFDropdown`](RHFDropdown.md)
