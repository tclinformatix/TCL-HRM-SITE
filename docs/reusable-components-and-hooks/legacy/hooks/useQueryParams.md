# `useQueryParams` (Legacy Architecture)

> **File Path:** [`src/hooks/useQueryParams.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useQueryParams.js)  
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`useUrlFilter`](../../current/hooks/useUrlParamSync.md) / [`useUrlParamSync`](../../current/hooks/useUrlParamSync.md)

---

## ⚠️ Architectural Deprecation Notice

`useQueryParams` was a micro-hook wrapping `new URLSearchParams(window.location.search)`. It has been superseded by Next.js 14 App Router standards and `useUrlFilter`, which safely performs URL patching using Next.js `useRouter`, `usePathname`, and `useSearchParams`.

---

## 🔄 Migration Path

Replace:
```javascript
// ❌ Legacy
import useQueryParams from '@/hooks/useQueryParams';
```

With:
```javascript
// 🌟 Current
import useUrlFilter from '@/hooks/useUrlFilter';

const patchUrl = useUrlFilter();
patchUrl({ status: 'approved', page: '1' });
```
