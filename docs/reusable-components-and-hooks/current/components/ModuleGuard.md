# `ModuleGuard`

> **File Path:** [`src/components/guards/ModuleGuard.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/guards/ModuleGuard.jsx)  
> **Type:** React Layout / Guard Component  
> **Role:** Universal State and Access Gate for ERP Listing Pages

---

## 📌 Overview

`ModuleGuard` replaces both `PageAccessGuard` and `ModuleStateGuard`. It serves as the top-level outer wrapper on every standard listing page.

### Key Responsibilities:
1. **Zero Redundant Network Calls**: Consumes pre-resolved permissions from [`useModulePermissions`](../hooks/useModulePermissions.md) instead of issuing separate redundant `/bulk-check/` API calls.
2. **Access Denied Card**: If `can.view === false`, renders an elegant [`AccessDeniedCard`](DetailsStateGuard.md) with an icon and resource name.
3. **Loading Skeleton**: While permissions or metadata are resolving, renders `<LoadingComponent>` with brand animation.
4. **API Error Handling**: Automatically renders `<NotFound />` on 404 or `<ErrorPage />` on 500.

---

## 📥 Import

```javascript
import ModuleGuard from '@/components/guards/ModuleGuard';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `config` | `object` | `{}` | **Yes** | Module configuration (e.g. `RESIGNATION_CONFIG`). Provides `title`, `subName`, `featureName`. |
| `can` | `object` | `{}` | **Yes** | Pre-resolved permissions map from `useModulePermissions(config.featureName)`. |
| `loading` | `boolean` | `false` | No | Permissions or initial page metadata loading state. |
| `apiError` | `any` | `null` | No | TanStack Query or HTTP API error object. |
| `children`| `ReactNode` | — | **Yes** | The protected listing page JSX (FilterBar, Table, Modals). |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import ModuleGuard from '@/components/guards/ModuleGuard';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useCrudList } from '@/hooks/useCrudList';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { MY_CONFIG } from './config/module.config';
import myApi from './utils/myApi';

export default function MyListPage() {
  const { can, loading: permissionsLoading } = useModulePermissions(MY_CONFIG.featureName);
  const { filterProps, tableProps, apiError } = useCrudList(MY_CONFIG, myApi);

  return (
    <ModuleGuard
      config={MY_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={apiError}
    >
      <CrudFilterBar {...filterProps} />
      <SmartTableSection {...tableProps} />
    </ModuleGuard>
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useModulePermissions`](../hooks/useModulePermissions.md)
- [`DetailsStateGuard`](DetailsStateGuard.md)
- [`CrudFilterBar`](CrudFilterBar.md)
