# `useModuleFilters` (Legacy Architecture)

> **File Path:** [`src/hooks/useModuleFilters.js`](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/hooks/useModuleFilters.js)  
> **Status:** ⚠️ **LEGACY / DEPRECATED**  
> **Direct Replacement:** [`useCrudList`](../../current/hooks/useCrudList.md) & [`useDependencyDropdowns`](../../current/hooks/useDependencyDropdowns.md)

---

## ⚠️ Architectural Deprecation Notice

`useModuleFilters` was the legacy hook used to parse flat URL parameters and synchronize input fields with query strings.

### Why It Was Deprecated:
1. **No Dropdown Registry Integration:** It lacked knowledge of `dropdownRegistry.js`, forcing developers to manually map query parameter names (e.g., `emp_id` vs `employee`).
2. **No Cascading Graph:** Did not handle parent-child dependencies or recursive clearing of stale child selections.
3. **Replaced by `useCrudList`:** `useCrudList` auto-extracts filter values from `config.filterKeys` and registry configurations without manual wiring.

---

## 🔄 Migration Path

Replace:
```javascript
// ❌ Legacy
const { filters, handleFilterChange, resetFilters } = useModuleFilters({ ... });
```

With:
```javascript
// 🌟 Current
const { filterProps } = useCrudList(CONFIG, api);
// filterProps already includes filterValues, onFilterChange, and onResetFilters!
```
