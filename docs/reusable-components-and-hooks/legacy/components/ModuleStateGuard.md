# `ModuleStateGuard` (Legacy Architecture)

> **File Path:** [`src/components/guards/ModuleStateGuard.jsx`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/components/guards/ModuleStateGuard.jsx)  
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`ModuleGuard`](../../current/components/ModuleGuard.md) (Listing) & [`DetailsStateGuard`](../../current/components/DetailsStateGuard.md) (Details)

---

## ⚠️ Architectural Deprecation Notice

`ModuleStateGuard` was originally paired with `PageAccessGuard` to handle page-level error and loading states. It has been replaced by the streamlined [`ModuleGuard`](../../current/components/ModuleGuard.md) on listing pages and [`DetailsStateGuard`](../../current/components/DetailsStateGuard.md) on details pages.

---

## 🔄 Migration Path

Replace the nested guards with a single `<ModuleGuard />`:
```jsx
// 🌟 Current
<ModuleGuard
  config={MY_CONFIG}
  can={can}
  loading={loading}
  apiError={apiError}
>
  {children}
</ModuleGuard>
```
