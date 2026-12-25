# `PageAccessGuard` (Legacy Architecture)

> **File Path:** [`src/components/guards/PageAccessGuard.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/guards/PageAccessGuard.jsx)  
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`ModuleGuard`](../../current/components/ModuleGuard.md) (Listing) & [`DetailsStateGuard`](../../current/components/DetailsStateGuard.md) (Details)

---

## ⚠️ Architectural Deprecation Notice

In the legacy architecture, pages wrapped their content in `<PageAccessGuard>` which independently called `/api/system_manager/bulk-check/` on every mount.

### Why It Was Deprecated:
1. **Duplicate Network Waterfall:** Pages were often wrapped in both `<PageAccessGuard>` and `<ModuleStateGuard>`, firing **two identical network requests** to check the same permission flags.
2. **Hardcoded Feature Strings:** Relied on raw magic strings (`'employee-resignation'`) instead of `FEATURE_KEYS.*` constants.
3. **Replaced by Unified Guards:** In the modernized architecture, permissions are resolved once at the page level via [`useModulePermissions`](../../current/hooks/useModulePermissions.md) and passed into [`ModuleGuard`](../../current/components/ModuleGuard.md) or [`DetailsStateGuard`](../../current/components/DetailsStateGuard.md).

---

## 🔄 Migration Path

### ❌ Before (Legacy Architecture):
```jsx
// ❌ Legacy: Duplicate network check & string literal
<PageAccessGuard featureName="employee-resignation">
  <ModuleStateGuard title="Employee Resignations">
    {/* Page content */}
  </ModuleStateGuard>
</PageAccessGuard>
```

### 🌟 After (Current Architecture):
```jsx
// 🌟 Current: Zero redundant network checks
const { can, loading } = useModulePermissions(RESIGNATION_CONFIG.featureName);

<ModuleGuard config={RESIGNATION_CONFIG} can={can} loading={loading}>
  {/* Page content */}
</ModuleGuard>
```
