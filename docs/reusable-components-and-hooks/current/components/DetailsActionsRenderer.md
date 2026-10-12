# `DetailsActionsRenderer`

> **File Path:** [`src/components/details/DetailsActionsRenderer.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/details/DetailsActionsRenderer.jsx)  
> **Type:** React UI / Action Component  
> **Role:** Workflow Action Button Bar for Entity Details Views

---

## 📌 Overview

`DetailsActionsRenderer` maps canonical action keys (`'edit'`, `'delete'`, `'submit'`, `'approve'`, `'reject'`, `'cancel'`, `'reverse'`) into stylized buttons with:
1. Built-in permission checks via `can`.
2. Automatic confirmation dialog triggers for destructive/transition actions.
3. Disabled/loading spinners matching active workflow mutations.

---

## 📥 Import

```javascript
import DetailsActionsRenderer from '@/components/details/DetailsActionsRenderer';
```

---

## ⚙️ Props API

| Prop | Type | Default | Required | Description |
| :--- | :--- | :--- | :--- | :--- |
| `actions` | `Array<string\|object>` | `[]` | **Yes** | Action names array. |
| `record` | `object` | `{}` | **Yes** | Active record data. |
| `can` | `object` | `{}` | No | RBAC permissions map. |
| `handlers` | `object` | `{}` | **Yes** | Action handlers dictionary from `useDetailsWorkflow`. |
| `actionLoading`| `boolean`| `false` | No | Mutation loading state. |

---

## 🔗 Related Components & Hooks
- [`DetailsHeader`](DetailsHeader.md)
- [`useDetailsWorkflow`](../hooks/useDetailsWorkflow.md)
