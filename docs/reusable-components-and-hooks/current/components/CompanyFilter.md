# `CompanyFilter`

> **File Path:** [`src/components/ui/CompanyFilter.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/CompanyFilter.jsx)  
> **Type:** UI Dropdown Component  
> **Role:** Multi-Tenant Company Selector with Single-Company Auto-Propagation & Auto-Hide

---

## 📌 Overview

`CompanyFilter` is the canonical company selector used in toolbars, filter bars, and modals across the ERP.

### Core Architectural Features:
1. **Single-Company Auto-Propagation:** When `options.length === 1` and no value is selected, it automatically fires `onChange` with the single company's ID.
2. **Layout Auto-Suppression:** When `options.length <= 1`, it renders a hidden input without visual chrome, so single-company tenants do not see a redundant or unchangeable dropdown.
3. **Resilient Value Key Resolution:** Accepts string keys (e.g. `'id'`) or custom extractor functions, handling objects where company name may be `name` or `company_name`.
4. **Flexible Rendering:** Supports standard, compact (`compact={true}`), and disabled states.

---

## 📥 Import

```javascript
import CompanyFilter from '@/components/ui/CompanyFilter';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `options` | `Array<object>` | `[]` | **Yes** | Array of available company objects. |
| `value` | `string \| number` | `''` | No | Selected company ID. |
| `onChange` | `function` | — | **Yes** | Callback receiving selected company ID or synthetic change event. |
| `disabled` | `boolean` | `false` | No | Disables user interaction. |
| `compact` | `boolean` | `false` | No | Renders compact select input. |
| `valueKey` | `string \| function` | `'id'` | No | Key or getter function to extract company ID. |
| `labelKey` | `string \| function` | `c => c.name \|\| c.company_name` | No | Key or getter function to extract company label. |

---

## 💡 Real-World Usage Example

```jsx
<CompanyFilter
  options={companies}
  value={selectedCompany}
  onChange={handleCompanyChange}
  compact
/>
```

---

## 🔗 Related Components & Hooks
- [`RHFCompanyFilter`](RHFCompanyFilter.md)
- [`FilterContainer`](FilterContainer.md)
- [`useCompanyFilter`](../hooks/useCompanyFilter.md)
