# 07. Unified Permissions & Navigation Store Architecture

## 1. Problem Statement: Three Disconnected Systems

Currently, the application runs **three completely disconnected, fragmented systems** that all deal with the same feature keys and permissions:

```
┌─────────────────────────────────┐
│ System 1: Sidebar Menu          │ --> Reads MENU_ITEMS (1,860 lines)
│ useMenuPermissions              │ --> Checks /view-permissions/
└─────────────────────────────────┘

┌─────────────────────────────────┐
│ System 2: Global Page Search    │ --> PageSearch.jsx (2,576 lines! 105 KB)
│ (Top Navigation Bar)            │ --> Hardcodes 1,000 lines of DEFAULT_PROTECTED_PERMISSIONS!
└─────────────────────────────────┘

┌─────────────────────────────────┐
│ System 3: Page & Action RBAC    │ --> usePermissions / useModulePermissions
│ (PageAccessGuard, Buttons, etc.)│ --> Checks /bulk-check/ with in-memory caches
└─────────────────────────────────┘
```

### The Inefficiencies:
1. **`PageSearch.jsx` is 2,576 lines long** because it duplicates every feature key and menu item in the ERP manually.
2. **`MENU_ITEMS` is 1,860 lines long** and defines URLs, labels, and keys disconnected from page modules.
3. Every `page.jsx` manually declares `FEATURE_NAME` and calls `useModulePermissions` independently.
4. **Zero Single Source of Truth:** If a permission key or feature route changes, it must be updated in 4 different places or it silently breaks in Page Search or the Sidebar.

---

## 2. The Architectural Solution: One Central Store

We consolidate everything into **One Feature Registry** and **One Unified Permission Store** (using TanStack Query & Context):

```mermaid
graph TD
    Registry[Single Feature & Navigation Registry] --> Sidebar[Sidebar Navigation]
    Registry --> Search[Global Page Search (50 lines!)]
    Registry --> Pages[Module Pages & Guards]

    Backend[Backend Permissions API] --> Store[Unified Permission Store / TanStack Query]
    Store -->|canAccess(feature)| Sidebar
    Store -->|canAccess(feature)| Search
    Store -->|can(feature, action)| Pages
```

---

## 3. Pillar 1: The Unified Navigation & Feature Registry

At **one single place** in the codebase (`src/config/featuresRegistry.js`), every feature in the ERP is declared once:

```javascript
// src/config/featuresRegistry.js

export const FEATURES_REGISTRY = {
  'employee-salary-increment-management': {
    key: 'employee-salary-increment-management',
    label: 'Employee Salary Increment Management',
    url: '/salary-appraisal/employee-salary-increment-management',
    category: 'Salary Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:dollar-minimalistic-broken',
    keywords: ['increment', 'appraisal', 'salary hike', 'raise'], // For instant search
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },

  'workshifts': {
    key: 'workshifts',
    label: 'Work Shifts',
    url: '/attendance/workshifts',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:clock-circle-broken',
    keywords: ['shift', 'timing', 'schedule', 'roster'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view'],
  },

  // ... All ERP features declared once
};
```

---

## 4. Pillar 2: The Unified Permission Store

Instead of fragmented hooks querying different endpoints, the **Unified Permission Store** (powered by TanStack Query) loads the user's permissions **once** upon authentication:

```javascript
// src/context/PermissionsStore.jsx
import { useQuery } from '@tanstack/react-query';

export function usePermissionStore() {
  // TanStack Query caches all user permissions for the entire session
  const { data: userPermissions = {}, isLoading } = useQuery({
    queryKey: ['user-permissions'],
    queryFn: fetchAllUserPermissions,
    staleTime: Infinity, // Remains valid until user switches companies or logs out
  });

  /**
   * Check if user has a specific action permission for a feature
   * e.g. can('employee-salary-increment-management', 'create')
   */
  const can = (featureKey, action = 'view') => {
    if (isSuperUser()) return true;
    return Boolean(userPermissions[featureKey]?.[action]);
  };

  /**
   * Check if user can view/access a feature or menu item
   */
  const canAccess = (featureKey) => {
    return can(featureKey, 'view');
  };

  /**
   * Returns camelCase permission map for a specific module
   * e.g. { view: true, create: true, update: false, auditView: true }
   */
  const getModuleCan = (featureKey) => {
    const featureActions = FEATURES_REGISTRY[featureKey]?.actions || ['view'];
    const result = {};
    featureActions.forEach((act) => {
      const camel = act.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      result[camel] = can(featureKey, act);
    });
    return result;
  };

  return { can, canAccess, getModuleCan, isLoading };
}
```

---

## 5. How This Simplifies the Whole Application

### 1. Global Page Search (`PageSearch.jsx` Drops from 2,576 Lines to 60 Lines!)
Because all features, URLs, labels, keywords, and access checks live in the central store, Page Search simply filters the registry in memory:

```jsx
// TopNavigationBar/components/PageSearch.jsx (Clean & Composable)
export default function PageSearch() {
  const { canAccess } = usePermissionStore();
  const [query, setQuery] = useState('');

  // 1. Filter features by user permission AND search query instantly:
  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const term = query.toLowerCase();

    return Object.values(FEATURES_REGISTRY).filter((feat) => {
      if (!canAccess(feat.key)) return false; // Hide if user has no view permission

      return (
        feat.label.toLowerCase().includes(term) ||
        feat.category.toLowerCase().includes(term) ||
        feat.keywords?.some((k) => k.toLowerCase().includes(term))
      );
    });
  }, [query, canAccess]);

  return (
    <SearchModal results={searchResults} onSelect={(feat) => router.push(feat.url)} />
  );
}
```

---

### 2. Sidebar Menu (Automated Filtering)
The sidebar renders directly by checking:
```javascript
const visibleMenuItems = allMenuItems.filter(item => canAccess(item.key));
```
* No more duplicate tree crawling.
* No more desynchronization between what's in the menu and what's in Page Search.

---

### 3. Module Pages (`page.jsx`)
In any module page:
```javascript
// Automatically returns { view, create, update, delete, ... } from the store with 0 network calls:
const can = useModulePermissions(SALARY_INCREMENT_CONFIG.featureName);
```
* Page loads are **instantaneous** because permissions are already in the store (no waiting for `/bulk-check/` on every single route change).

---

## 6. Comparison & Impact

| Metric | Current System | Unified Store Architecture |
|---|---|---|
| **`PageSearch.jsx` Size** | 2,576 lines (105 KB) | **~60 lines** (98% reduction) |
| **`MENU_ITEMS` Redundancy** | 1,860 lines disconnected from pages | Generated from `FEATURES_REGISTRY` |
| **Permission Network Calls** | Ad-hoc `/bulk-check/` requests on every page mount | **1 single cached query** at session start |
| **Search Desynchronization** | High (search dictionary frequently misses new pages) | **Zero** (new features registered once are instantly searchable) |
| **DRY Compliance** | Violated across 4 distinct files | **100% DRY** |
