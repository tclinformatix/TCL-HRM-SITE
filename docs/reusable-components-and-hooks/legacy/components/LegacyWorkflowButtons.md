# Legacy Workflow Buttons (`SubmitReverseButtons`, `SubmitResubmitReverseButtons`, `EditDeleteHistoryButtons`)

> **File Paths:**
> - [`src/components/legacy/SubmitReverseButtons.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/legacy/SubmitReverseButtons.jsx)
> - [`src/components/legacy/SubmitResubmitReverseButtons.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/legacy/SubmitResubmitReverseButtons.jsx)
> - [`src/components/legacy/EditDeleteHistoryButtons.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/legacy/EditDeleteHistoryButtons.jsx)
> - [`src/components/legacy/DetailsPageActions.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/legacy/DetailsPageActions.jsx)
>
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`DetailsHeader`](../../current/components/DetailsHeader.md) with [`useDetailsWorkflow`](../../current/hooks/useDetailsWorkflow.md)

---

## ⚠️ Architectural Deprecation Notice

In early versions of the ERP, workflow buttons were implemented as ad-hoc button groups that manually managed modal popups, reversal reason inputs, and API calls inside individual UI component files.

### Why They Were Deprecated:
1. **Scattered Business Logic:** Reversal prompts and validation were duplicated across multiple components.
2. **Prop-Drilling Chaos:** Required 15–20 props passed down from the page (e.g. `submitLoading`, `reverseLoading`, `onSubmit`, `onReverse`, `showReverseModal`, `reverseReason`...).
3. **Replaced by Unified Header:** In the modern architecture, [`DetailsHeader`](../../current/components/DetailsHeader.md) orchestrates all buttons, and [`useDetailsWorkflow`](../../current/hooks/useDetailsWorkflow.md) manages all TanStack Query mutations.

---

## 🔄 Migration Path

Replace all legacy button groups with the declarative `actions` array in `<DetailsHeader />`:

```jsx
// 🌟 Current Modern Pattern
<DetailsHeader
  title={`Loan #${record.id}`}
  status={record.status}
  record={record}
  can={can}
  handlers={handlers}
  actionLoading={actionLoading}
  actions={['submit', 'approve', 'reject', 'reverse', 'cancel', 'delete']}
/>
```
