# `useModuleUtils`

> **File Path:** [`src/hooks/useModuleUtils.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useModuleUtils.js)  
> **Type:** React Custom Hook  
> **Role:** Static and Dependent Option Lookups Data Fetcher

---

## 📌 Overview

`useModuleUtils` fetches and caches static metadata dictionaries (e.g. status lists, leave types, categories) and conditionally loads dependent dropdown lists based on active filters (such as `companyId`).

It prevents duplicate API calls by segregating static lookups from dynamic company-dependent lookups.

---

## 📥 Import

```javascript
import useModuleUtils from '@/hooks/useModuleUtils';
```

---

## ⚙️ Parameters API

```typescript
useModuleUtils(utilsApiFn: Function, options?: object): UseModuleUtilsReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `utilsApiFn` | `Function` | — | **Yes** | API endpoint client: `(params) => Promise<object>`. |
| `options.companyId` | `string` | `''` | No | Active company ID to fetch company-scoped dependencies. |
| `options.dependencies`| `Array<any>` | `[]` | No | Additional dependencies that trigger dynamic refetch. |

---

## 📤 Return Value

- **`utils`** (`object`): Combined dictionary of static and dynamic lookup options.
- **`loading`** (`boolean`): Fetch in-flight status.
- **`refetchUtils()`**: Manually triggers a reload of dynamic utils.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useModuleUtils from '@/hooks/useModuleUtils';
import myApi from './utils/myApi';

export default function MyForm({ companyId }) {
  const { utils, loading } = useModuleUtils(myApi.getUtils, { companyId });

  return (
    <div>
      {/* utils contains .departments, .designations, .status_choices */}
    </div>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useDependencyDropdowns`](useDependencyDropdowns.md)
- [`useCrudList`](useCrudList.md)
