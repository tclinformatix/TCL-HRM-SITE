# `DetailsHeader`

> **File Path:** [`src/components/details/DetailsHeader.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/details/DetailsHeader.jsx)  
> **Type:** React UI / Header Component  
> **Role:** Sticky Top Hero Header for Entity Details Pages

---

## 📌 Overview

`DetailsHeader` standardizes the presentation of top actions, back navigation, breadcrumbs, status badges, and signatory workflows across all entity details views.

### Key Features:
1. **Back Navigation**: Includes standard [`BackButton`](BackButton.md) with browser fallback.
2. **Title & Status Badge**: Displays large title text and unified status badge ([`StatusBadge`](StatusBadge.md)).
3. **Partitioned Actions**: Actions can be rendered as top-level buttons or grouped into a [`RichActionDropdown`](RichActionDropdown.md) menu.
4. **Signatory Card Integration**: Natively renders approval workflow triggers ([`SignatoryCard`](SignatoryCard.md)) when signatory metadata is present.
5. **Confirmation Dialogs**: Built-in integration with [`ActionConfirmModal`](ActionConfirmModal.md) for destructive or submit operations.

---

## 📥 Import

```javascript
import DetailsHeader from '@/components/details/DetailsHeader';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `title` | `string` | — | **Yes** | Primary entity title or record identifier. |
| `subtitle` | `string` | — | No | Secondary subtitle or category label. |
| `status` | `string` | — | No | Status string passed to `StatusBadge`. |
| `backUrl` | `string\|Function`| — | No | Target URL or handler for back navigation. |
| `actions` | `Array<string\|object>`| `[]` | No | List of declarative action names (`['edit', 'submit', 'approve', 'reject', 'delete']`). |
| `record` | `object` | `{}` | No | Active record data. |
| `can` | `object` | `{}` | No | RBAC permissions map from `useModulePermissions`. |
| `handlers` | `object` | `{}` | No | Action execution callbacks from `useDetailsWorkflow`. |
| `actionLoading`| `boolean`| `false` | No | Loading state during mutation dispatch. |
| `showSignatory`| `boolean`| `true` | No | Toggle signatory workflow button if available. |

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import DetailsHeader from '@/components/details/DetailsHeader';
import { useDetailsWorkflow } from '@/hooks/useDetailsWorkflow';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { RESIGNATION_CONFIG } from '../config/module.config';
import resignationApi from '../utils/resignationApi';

export default function ResignationHeader({ record, refetch }) {
  const { can } = useModulePermissions(RESIGNATION_CONFIG.featureName);

  const { handlers, actionLoading } = useDetailsWorkflow({
    config: RESIGNATION_CONFIG,
    api: resignationApi,
    recordId: record?.id,
    onSuccess: refetch,
  });

  return (
    <DetailsHeader
      title={`Resignation - ${record?.employee_name}`}
      subtitle="Employee Lifecycle"
      status={record?.status}
      backUrl="/resignation/employee-resignation-management"
      record={record}
      can={can}
      handlers={handlers}
      actionLoading={actionLoading}
      actions={['edit', 'submit', 'approve', 'reject', 'delete']}
    />
  );
}
```

---

## 🔗 Related Components & Hooks
- [`useDetailsWorkflow`](../hooks/useDetailsWorkflow.md)
- [`DetailsCard`](DetailsCard.md)
- [`StatusBadge`](StatusBadge.md)
- [`RichActionDropdown`](RichActionDropdown.md)
