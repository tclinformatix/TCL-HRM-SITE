# `CrudFilterBar`

> **File Path:** [`src/components/crud/CrudFilterBar.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/crud/CrudFilterBar.jsx)  
> **Type:** React Layout / Filter Component  
> **Role:** Declarative Filter Bar & Action Header for Listing Pages

---

## 📌 Overview

`CrudFilterBar` auto-generates filtering dropdowns from `config.filterKeys` and the global `DROPDOWN_REGISTRY`. 

### Key Features:
1. **Zero Manual Filter Dropdown Writing**: Declaring `filterKeys: ['employee', 'status', 'department']` in `module.config.js` causes `CrudFilterBar` to auto-fetch, render, and wire all 3 dropdowns with debounce and caching.
2. **Auto-Calculated Badges & Reset**: Computes `activeFilterCount` and displays filter badge pills in [`FilterContainer`](FilterContainer.md). Disables the reset button automatically when no filters are active.
3. **Integrated Action Buttons**: Renders the `+ Create` button (gated by `canCreate`) and Audit History button (`canAuditViewModel`).
4. **Seamless Props Consumption**: Consumes `filterProps` straight from [`useCrudList`](../hooks/useCrudList.md).

---

## 📥 Import

```javascript
import CrudFilterBar from '@/components/crud/CrudFilterBar';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `config` | `object` | `{}` | **Yes** | Module configuration (contains `filterKeys`). |
| `company` | `string` | `''` | No | Active selected company ID. |
| `onCompanyChange`| `Function` | — | No | Callback fired when company changes. |
| `companyOptions`| `Array<object>`| `[]` | No | Options for Company selector dropdown. |
| `filterValues` | `object` | `{}` | No | Active filter values dictionary `{ [key]: value }`. |
| `onFilterChange`| `Function` | — | No | Callback: `(key, value) => void`. |
| `onResetFilters`| `Function` | — | No | Callback when Reset Filters is clicked. |
| `utilsApi` | `Function` | — | No | Service method to fetch dynamic dropdown options. |
| `canCreate` | `boolean` | `false` | No | Permission boolean to render `+ Create` button. |
| `onCreateClick` | `Function` | — | No | Callback when `+ Create` button is clicked. |
| `canAuditViewModel`| `boolean` | `false` | No | Permission boolean to render Model Audit button. |
| `onOpenHistory` | `Function` | — | No | Callback when Model Audit button is clicked. |
| `extraFilters` | `ReactNode` | `null` | No | Custom JSX filters to inject alongside auto-generated dropdowns. |
| `extraActions` | `ReactNode` | `null` | No | Custom buttons (e.g., Export, Bulk Import) to render next to Create. |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useCrudList } from '@/hooks/useCrudList';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { LOAN_CONFIG } from './config/module.config';
import loanApi from './utils/loanApi';

export default function LoanListPage() {
  const { can } = useModulePermissions(LOAN_CONFIG.featureName);
  const { filterProps } = useCrudList(LOAN_CONFIG, loanApi);

  return (
    <CrudFilterBar
      {...filterProps}
      canCreate={can.create}
      onCreateClick={() => console.log('Open Create Modal')}
      canAuditViewModel={can.auditViewModel}
      onOpenHistory={() => console.log('Open Model Audit')}
    />
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useCrudList`](../hooks/useCrudList.md)
- [`SmartTableSection`](SmartTableSection.md)
- [`RHFDropdown`](RHFDropdown.md)
