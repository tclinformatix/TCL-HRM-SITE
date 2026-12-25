# `DetailsPageHeader` (Legacy Architecture)

> **File Path:** [`src/components/details/DetailsPageHeader.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/details/DetailsPageHeader.jsx)  
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`DetailsHeader`](../../current/components/DetailsHeader.md)

---

## ⚠️ Architectural Deprecation Notice

In the legacy architecture, `DetailsPageHeader.jsx` attempted to inspect and parse arbitrary React children using 130 lines of runtime AST reflection (`extractItemsFromNode`). It recursively walked JSX nodes trying to guess whether a child button had `standalone: true` or should be converted into a dropdown item.

### Why It Was Deprecated:
1. **Fragile JSX Reflection:** Passing complex wrapped components, conditional ternary buttons, or React Fragments broke the child inspection engine.
2. **Exploding Prop Drilling:** Required passing dozens of custom flags and callbacks (`showDelete`, `setShowDelete`, `onApprove`, `onReject`, `onReverse`...).
3. **Replaced by Declarative Actions Catalog:** In the modern architecture, [`DetailsHeader`](../../current/components/DetailsHeader.md) reads from `canonicalActions.js` and consumes `handlers` directly from [`useDetailsWorkflow`](../../current/hooks/useDetailsWorkflow.md).

---

## 🔄 Migration Path

### ❌ Before (Legacy Architecture):
```jsx
// ❌ Legacy: AST reflection parsing children
<DetailsPageHeader
  title={record.employee_name}
  status={record.status}
  backUrl="/my-module"
>
  <button onClick={handleEdit}>Edit</button>
  <button onClick={handleDelete}>Delete</button>
  <button onClick={handleSubmit}>Submit</button>
</DetailsPageHeader>
```

### 🌟 After (Current Architecture):
```jsx
// 🌟 Current: 100% Declarative actions catalog
const { handlers, actionLoading } = useDetailsWorkflow({
  config: MY_CONFIG,
  api: myApi,
  recordId: record.id,
  onSuccess: refetch,
});

<DetailsHeader
  title={record.employee_name}
  status={record.status}
  record={record}
  can={can}
  handlers={handlers}
  actionLoading={actionLoading}
  actions={['edit', 'submit', 'approve', 'reject', 'delete']}
/>
```
