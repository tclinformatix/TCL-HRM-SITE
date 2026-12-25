# `RHFDropdown`

> **File Path:** [`src/components/form/rhf/RHFDropdown.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFDropdown.jsx)  
> **Type:** React Hook Form Controlled Dropdown  
> **Role:** Universal Form Dropdown Connected to `dropdownRegistry` with Cascading Reset

---

## 📌 Overview

`RHFDropdown` connects any dropdown to `react-hook-form` and delegates options lookups to `dropdownRegistry`.

### Key Features:
1. **Registry Lookup**: Passing `type="employee"` or `type="department"` automatically sources options, search endpoints, and label formatting without manual option passing.
2. **Cascading Child Reset (`resetFieldsOnChange`)**: Declaring `resetFieldsOnChange={['department', 'employee']}` automatically resets those dependent fields to empty values whenever this dropdown changes!
3. **Multi-Select & Clearable**: Supports `isMulti` and `isClearable`.

---

## 📥 Import

```javascript
import { RHFDropdown } from '@/components/form/rhf';
// or
import RHFDropdown from '@/components/form/rhf/RHFDropdown';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `string` | — | **Yes** | Form field name. |
| `type` | `string` | — | **Yes** | Lookup key in `DROPDOWN_REGISTRY` (e.g. `'employee'`, `'status'`, `'company'`). |
| `label` | `string` | — | No | Label text. |
| `companyId` | `string\|number`| — | No | Active company ID for company-scoped lookups. |
| `dependencies` | `object` | — | No | Values of parent dropdowns this selector depends on. |
| `options` | `Array` | — | No | Pre-supplied custom options array (overrides registry). |
| `resetFieldsOnChange`| `Array<string>`| `[]` | No | Form field names to reset to `''` when this value changes. |
| `required` | `boolean` | `false` | No | Appends red asterisk `*` to label. |
| `isClearable` | `boolean` | `true` | No | Allow clearing selection with `x`. |
| `isMulti` | `boolean` | `false` | No | Multi-select mode. |

---

## 💡 Real-World Usage Example

```jsx
<RHFDropdown
  name="company_id"
  type="company"
  label="Company"
  resetFieldsOnChange={['department_id', 'employee_id']}
  required
/>

<RHFDropdown
  name="department_id"
  type="department"
  label="Department"
  companyId={watch('company_id')}
  dependencies={{ company_id: watch('company_id') }}
  resetFieldsOnChange={['employee_id']}
  disabled={!watch('company_id')}
  required
/>

<RHFDropdown
  name="employee_id"
  type="employee"
  label="Employee"
  companyId={watch('company_id')}
  dependencies={{ department_id: watch('department_id') }}
  disabled={!watch('department_id')}
  required
/>
```

---

## 🔗 Related Components & Hooks
- [`CrudModal`](CrudModal.md)
- [`UniversalSearchableDropdown`](UniversalSearchableDropdown.md)
- [`useDependencyDropdowns`](../hooks/useDependencyDropdowns.md)
