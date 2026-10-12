# `useCompanyFilter`

> **File Path:** [`src/hooks/useCompanyFilter.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useCompanyFilter.js)  
> **Type:** React Custom Hook  
> **Role:** Multi-Tenant Company Scope & URL Synchronizer

---

## 📌 Overview

Nexora ERP is a multi-tenant enterprise system where most records belong to an active Company. `useCompanyFilter` encapsulates the standard lifecycle:
1. Calls an async fetch function once on mount to get the user's accessible companies.
2. Reads the selected company ID from the URL (`?company=...`).
3. If no company is in the URL, automatically selects the first available company and writes it to the URL.
4. Provides a change handler (`handleCompanyChange`) that updates the URL, keeping browser history and links sharable.

---

## 📥 Import

```javascript
import useCompanyFilter from '@/hooks/useCompanyFilter';
```

---

## ⚙️ Parameters API

```typescript
useCompanyFilter(fetchFn: () => Promise<Array<object>>, options?: object): UseCompanyFilterReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `fetchFn` | `Function` | — | **Yes** | Async function that resolves to an array of company objects `[{ id, company_name }, ...]`. |
| `options.urlKey` | `string` | `'company'` | No | The URL search param key used to read/write the selected company. |
| `options.onCompanySelected` | `Function` | — | No | Callback fired whenever an active company is established: `(companyId) => void`. |
| `options.onError` | `Function` | `console.error` | No | Callback fired if `fetchFn` throws an error. |

---

## 📤 Return Value

- **`companies`** (`Array<object>`): Full list of company objects returned by `fetchFn`.
- **`companyId`** (`string`): ID of the currently selected company (empty string if none).
- **`selectedCompany`** (`object|null`): Full company object matching `companyId`.
- **`loading`** (`boolean`): `true` while companies are being fetched.
- **`handleCompanyChange(id)`**: Callback to change active company and update the URL.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import CompanyFilter from '@/components/ui/CompanyFilter';
import myApi from './utils/myApi';

export default function MyScopedPage() {
  const {
    companies,
    companyId,
    loading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await myApi.getUtils({ static: 'true' });
    return res?.companies || [];
  });

  return (
    <div>
      <CompanyFilter
        value={companyId}
        options={companies}
        loading={loading}
        onChange={handleCompanyChange}
      />
      {/* ... Content filtered by companyId */}
    </div>
  );
}
```

> **Note:** In modern listing pages using [`useCrudList`](useCrudList.md), `useCompanyFilter` is integrated automatically! You do not need to call it directly unless building a non-standard page.

---

## 🔗 Related Components & Hooks
- [`useCrudList`](useCrudList.md)
- [`CrudFilterBar`](../components/CrudFilterBar.md)
- [`CompanyFilter`](../components/CompanyFilter.md)
