# `RHFCompanyFilter`

> **File Path:** [`src/components/form/rhf/RHFCompanyFilter.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/form/rhf/RHFCompanyFilter.jsx)  
> **Type:** React Hook Form Controlled Component  
> **Role:** Pre-wired Company Selector with Smart Single-Company Auto-Hide

---

## 📌 Overview

`RHFCompanyFilter` binds multi-tenant company selection into `react-hook-form` and eliminates repetitive `<Controller>` and `<div className="mb-3">` wrapper boilerplate across CRUD modals.

### Core Architectural Features:
1. **Zero Boilerplate:** Automatically binds to the form state field (`name="company"` by default) via `useFormContext()`.
2. **Single-Company Auto-Propagation:** When `options` contains only 1 company, it automatically populates the form state with that company's ID.
3. **Zero Layout Footprint:** When `options.length <= 1`, it renders a hidden `<input type="hidden" />` and suppresses the outer `margin-bottom` wrapper, preventing blank gaps or awkward vertical spacing in modals.
4. **Resilient Value Resolution:** Safely handles event objects (`e?.target?.value`) and raw scalar values (`e`), as well as diverse company objects (`c.id`, `c.name`, `c.company_name`).

---

## 📥 Import

```javascript
import { RHFCompanyFilter } from '@/components/form/rhf';
// or
import RHFCompanyFilter from '@/components/form/rhf/RHFCompanyFilter';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `options` | `Array<object>` | `[]` | **Yes** | Company records array (from `useCompanyFilter` or utils). |
| `name` | `string` | `'company'` | No | Field name in form schema. |
| `disabled` | `boolean` | `false` | No | Disables company dropdown (e.g. during edit mode). |
| `required` | `boolean` | `true` | No | Marks field required in UI. |
| `valueKey` | `string` | `'id'` | No | Key or getter function to extract company ID. |
| `labelKey` | `string \| function` | `c => c.name \|\| c.company_name` | No | Formatter for company display title. |
| `control` | `object` | `undefined` | No | Optional explicit RHF control object. Defaults to `useFormContext()`. |

---

## 💡 Real-World Usage Example

### In Create Modal:
```jsx
// Single-line integration replacing 25 lines of Controller boilerplate
<RHFCompanyFilter options={companies} />
```

### In Edit Modal:
```jsx
<RHFCompanyFilter
  options={companies}
  disabled={true}
  valueKey="id"
/>
```

---

## 🔗 Related Components & Hooks
- [`CompanyFilter`](CompanyFilter.md)
- [`FilterContainer`](FilterContainer.md)
- [`CrudModal`](CrudModal.md)
- [`useCompanyFilter`](../hooks/useCompanyFilter.md)
