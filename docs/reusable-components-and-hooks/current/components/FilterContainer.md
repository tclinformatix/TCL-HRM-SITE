# `FilterContainer`

> **File Path:** [`src/components/ui/FilterContainer.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/ui/FilterContainer.jsx)  
> **Type:** UI Layout Component  
> **Role:** Filter Bar Wrapper with Smart Zero-Content Auto-Suppression

---

## 📌 Overview

`FilterContainer` wraps filter bars and toolbars (e.g. `CompanyFilter`, search boxes, date pickers) in a standardized card with padding and subtle borders. 

### Core Architectural Features:
1. **Smart Child Inspection:** Recursively checks if any visible, interactive child exists.
2. **Auto-Suppression:** If all children evaluate to `null`, `false`, `undefined`, or a hidden `<CompanyFilter>` (such as in a single-company environment where the company filter is hidden), `FilterContainer` **automatically suppresses itself** and returns `null`.
3. **No Empty Boxes:** Completely prevents ugly empty white cards or orphan borders from rendering when a tenant has no filter controls to display.

---

## 📥 Import

```javascript
import FilterContainer from '@/components/ui/FilterContainer';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `children` | `ReactNode` | — | **Yes** | Filter controls (e.g. `CompanyFilter`, search inputs). |
| `className` | `string` | — | No | Additional CSS class names. |
| `style` | `object` | `{}` | No | Inline style overrides. |

---

## 💡 Real-World Usage Example

```jsx
<FilterContainer>
  <CompanyFilter
    options={companies}
    value={selectedCompany}
    onChange={handleCompanyChange}
  />
</FilterContainer>
```
*If `companies.length <= 1`, `CompanyFilter` renders a hidden input. `FilterContainer` detects that no visible controls exist and renders nothing, eliminating empty white boxes.*

---

## 🔗 Related Components & Hooks
- [`CompanyFilter`](CompanyFilter.md)
- [`RHFCompanyFilter`](RHFCompanyFilter.md)
- [`CrudFilterBar`](CrudFilterBar.md)
