# `DetailsStateGuard`

> **File Path:** [`src/components/guards/DetailsStateGuard.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/guards/DetailsStateGuard.jsx)  
> **Type:** React Layout / Guard Component  
> **Role:** Universal State and Access Gate for Details Pages

---

## 📌 Overview

`DetailsStateGuard` manages all lifecycle states for record details pages (`/[category]/[module]/[id]/page.jsx`).

### Key States Handled:
1. **RBAC Gating**: If user does not have permission (`can.view === false`), renders [`AccessDeniedCard`](AccessDeniedCard.md).
2. **Skeleton / Spinner Loading**: While record or permissions are fetching, renders [`<LoadingComponent />`](LoadingComponent.md).
3. **Record Not Found (404)**: If the requested record is `null` or the query returns a 404, renders a standardized [`<RecordNotFoundCard />`](RecordNotFoundCard.md) with a back navigation button.
4. **Content Resolution**: Once the record is verified, renders children without flickering.

---

## 📥 Import

```javascript
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `config` | `object` | `{}` | **Yes** | Module configuration (contains `title`, `subName`). |
| `can` | `object` | `{}` | **Yes** | Permissions object from `useModulePermissions`. |
| `permissionsLoading`| `boolean`| `false` | No | Permissions loading state. |
| `dataLoading` | `boolean` | `false` | No | Record query loading state. |
| `record` | `object|null`| `null` | **Yes** | Active fetched record. |
| `error` | `any` | `null` | No | API query error if any. |
| `children` | `ReactNode` | — | **Yes** | Details layout (DetailsHeader, DetailsCard, etc.). |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { LOAN_CONFIG } from '../config/module.config';
import loanApi from '../utils/loanApi';

export default function LoanDetailsPage({ params }) {
  const { id } = params;
  const { can, loading: permissionsLoading } = useModulePermissions(LOAN_CONFIG.featureName);

  const { data: record, isLoading, error } = useQuery({
    queryKey: [LOAN_CONFIG.queryKey, 'details', id],
    queryFn: () => loanApi.getById(id),
  });

  return (
    <DetailsStateGuard
      config={LOAN_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={isLoading}
      record={record}
      error={error}
    >
      <DetailsHeader
        title={`Loan Application #${record?.id}`}
        status={record?.status}
        record={record}
      />
      {/* Detail Cards */}
    </DetailsStateGuard>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`ModuleGuard`](ModuleGuard.md)
- [`DetailsHeader`](DetailsHeader.md)
- [`useModulePermissions`](../hooks/useModulePermissions.md)
