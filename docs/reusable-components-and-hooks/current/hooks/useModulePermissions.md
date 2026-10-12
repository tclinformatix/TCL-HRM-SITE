# `useModulePermissions`

> **File Path:** [`src/hooks/useModulePermissions.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useModulePermissions.js)  
> **Type:** React Custom Hook  
> **Role:** Role-Based Access Control (RBAC) Permission Evaluator

---

## 📌 Overview

`useModulePermissions` evaluates the current authenticated user's privileges for a specific feature key. It translates backend kebab-cased permissions (`'view'`, `'create'`, `'update'`, `'delete'`, `'audit-view'`, `'audit-view-model'`) into ergonomic **camelCase boolean flags** (`can.view`, `can.create`, `can.update`, `can.delete`, `can.auditView`, `can.auditViewModel`).

This allows instantaneous gating of buttons, table row actions, tabs, and page guards without manual permission string checks.

---

## 📥 Import

```javascript
import { useModulePermissions } from '@/hooks/useModulePermissions';
// or
import useModulePermissions from '@/hooks/useModulePermissions';
```

---

## ⚙️ Parameters API

```typescript
useModulePermissions(featureName: string, actions?: Array<string>): UseModulePermissionsReturn
```

| Parameter | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `featureName` | `string` | — | **Yes** | The canonical feature key (e.g. `'employee-resignation'`, `'loan-management'`). Always use `FEATURE_KEYS.*` constants. |
| `actions` | `Array<string>` | `['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']` | No | Permission action strings to query. |

---

## 📤 Return Value

- **`can`** (`Record<string, boolean>`): Dictionary of camelCased permission booleans:
  - `can.view`: User can view the module or record.
  - `can.create`: User can create records.
  - `can.update`: User can edit records.
  - `can.delete`: User can delete records.
  - `can.auditView`: User can view record-level audit trail.
  - `can.auditViewModel`: User can view model-level audit trail.
- **`loading`** (`boolean`): `true` while permissions are being queried.

---

## 💡 Real-World Usage Example

```jsx
'use client';

import React from 'react';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import ModuleGuard from '@/components/guards/ModuleGuard';
import { RESIGNATION_CONFIG } from './config/module.config';

export default function ResignationListPage() {
  const { can, loading } = useModulePermissions(RESIGNATION_CONFIG.featureName);

  return (
    <ModuleGuard config={RESIGNATION_CONFIG} can={can} loading={loading}>
      <div className="d-flex justify-content-between mb-3">
        <h4>Resignation Requests</h4>
        
        {/* Conditional Create Button */}
        {can.create && (
          <button className="btn btn-primary btn-sm">
            + New Resignation
          </button>
        )}
      </div>
      
      {/* Table with permission-gated actions */}
      {/* ... */}
    </ModuleGuard>
  );
}
```

---

## ⚠️ Anti-Patterns & Best Practices

| Anti-Pattern (NEVER DO) | Recommended Pattern (DO THIS) |
| :--- | :--- |
| Hardcoding raw strings: `useModulePermissions('employee-resignation')` | Use `FEATURE_KEYS.EMPLOYEE_RESIGNATION` or `config.featureName`. |
| Wrapping components in both `PageAccessGuard` and `ModuleStateGuard` | Pass `can` and `loading` directly to `<ModuleGuard />` to prevent duplicate network calls. |
| Checking permissions in JSX with raw arrays like `permissions.includes('can_edit')` | Use clean `can.update` or `can.delete` booleans. |

---

## 🔗 Related Components & Hooks
- [`ModuleGuard`](../components/ModuleGuard.md)
- [`DetailsStateGuard`](../components/DetailsStateGuard.md)
- [`SmartTableSection`](../components/SmartTableSection.md)
