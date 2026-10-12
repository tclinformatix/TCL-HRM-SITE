# `useDetailsWorkflow`

> **File Path:** [`src/hooks/useDetailsWorkflow.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useDetailsWorkflow.js)  
> **Type:** React Custom Hook  
> **Role:** Universal Workflow Mutation & Cache Manager for Details Pages

---

## 📌 Overview

`useDetailsWorkflow` standardizes the execution of workflow action mutations (`submit`, `approve`, `reject`, `cancel`, `reverse`, `delete`) on entity details pages.

### Key Capabilities:
1. **Unified Mutation**: Wraps TanStack Query `useMutation` to handle in-flight spinners cleanly.
2. **Dynamic Backend Messages**: Reads the exact message returned by the backend (`res.detail`, `res.message`, `res.msg`) and presents it in a toast alert—avoiding fragile, hardcoded static client strings.
3. **Automatic Cache Invalidation**: Automatically invalidates the module query key so that listings and summaries immediately reflect new workflow statuses.
4. **Pre-wired Action Handlers**: Auto-generates ready-to-use action handlers for [`DetailsHeader`](../components/DetailsHeader.md).

---

## 📥 Import

```javascript
import { useDetailsWorkflow } from '@/hooks/useDetailsWorkflow';
// or
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
```

---

## ⚙️ Parameters API

```typescript
useDetailsWorkflow(options: object): UseDetailsWorkflowReturn
```

| Option | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `config` | `object` | — | **Yes** | Module configuration (e.g. `RESIGNATION_CONFIG`). |
| `api` | `object` | — | **Yes** | Module API service containing action methods (`api.submit`, `api.approve`, `api.reject`, etc.). |
| `recordId` | `string|number` | — | **Yes** | Active entity record identifier. |
| `onSuccess` | `Function` | — | No | Callback invoked on successful mutation (e.g., `refetch` or `loadDetails`). |
| `customHandlers` | `Record<string, Function>` | `{}` | No | Non-workflow extra handlers (e.g., `edit`, `history`) to merge into the returned handlers dictionary. |

---

## 📤 Return Value

- **`handlers`** (`Record<string, (payload?: any) => Promise<any>>`): Map of action execution functions (`handlers.submit`, `handlers.approve`, `handlers.reject`, `handlers.delete`, etc.) ready to pass directly to [`DetailsHeader`](../components/DetailsHeader.md).
- **`actionLoading`** (`boolean`): `true` while any workflow mutation is running.
- **`executeAction(action, payload)`**: Imperative function to trigger an action manually.
- **`workflowMutation`**: The underlying TanStack Query mutation object.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { useDetailsWorkflow } from '@/hooks/useDetailsWorkflow';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { RESIGNATION_CONFIG } from '../config/module.config';
import resignationApi from '../utils/resignationApi';

export default function ResignationDetailsPage({ params }) {
  const { id } = params;
  const { can, loading: permissionsLoading } = useModulePermissions(RESIGNATION_CONFIG.featureName);

  // 1. Fetch Record
  const { data: record, isLoading, refetch } = useQuery({
    queryKey: [RESIGNATION_CONFIG.queryKey, 'details', id],
    queryFn: () => resignationApi.getById(id),
  });

  // 2. Setup Workflow Mutations
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: RESIGNATION_CONFIG,
    api: resignationApi,
    recordId: id,
    onSuccess: refetch, // reload details automatically upon action success
  });

  return (
    <DetailsStateGuard
      config={RESIGNATION_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={isLoading}
      record={record}
    >
      <DetailsHeader
        title={`Resignation - ${record?.employee_name}`}
        status={record?.status}
        record={record}
        can={can}
        handlers={handlers}
        actionLoading={actionLoading}
        actions={['submit', 'approve', 'reject', 'cancel']}
      />

      {/* Details Cards Grid */}
    </DetailsStateGuard>
  );
}
```

---

## ⚠️ Anti-Patterns & Best Practices

| Anti-Pattern (NEVER DO) | Recommended Pattern (DO THIS) |
| :--- | :--- |
| Writing hardcoded client toasts: `showToast('Item approved successfully!')` | Let `useDetailsWorkflow` display the backend API's exact validation message. |
| Forgetting to invalidate queries, leaving outdated status on listing page | `useDetailsWorkflow` invalidates `config.queryKey` automatically. |
| Writing 5 separate `mutateAsync` functions for each workflow verb | Use `useDetailsWorkflow` to generate all action handlers in one line. |

---

## 🔗 Related Components & Hooks
- [`DetailsHeader`](../components/DetailsHeader.md)
- [`DetailsStateGuard`](../components/DetailsStateGuard.md)
- [`DecisionModal`](../components/DecisionModal.md)
