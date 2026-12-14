# Architecture E — Multi-Tab & Hierarchical Workspace Hub

> **Use When:** A single top-level route (or project workspace route like `projects/[code]`) hosts **multiple feature tabs** — either 1-level (`?tab=`) or 2-level (`?tab=&sub_tab=`) — sharing a common company or project scope and gated by combined multi-feature RBAC.
>
> **Core `@/core` Engines:** `CrudWorkspaceHub`, `WorkspaceProvider`, `useWorkspaceScope`, `useWorkspaceList`, `CrudTabs`, `CrudTabTable`, `defineTabConfig`.

---

## 1. When to Choose Architecture E vs Adjacent Architectures

| Compare Against | Choose **Arch E** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch A (`CrudDetailsPage` with `CrudTabs`)** | The **top-level screen itself** is a multi-feature operational hub (e.g., Bank Management, Cheque Management, Accounting Configuration, Stock Management, Construction & WIP) where each tab may even belong to a *different* RBAC feature key. | You are viewing **one single record** (`/entity/[id]`) with header metadata, signatory approvals, and child tabs of that record (**Arch A** / **Arch D**). |
| **Arch H (Interactive Workbench)** | The page is organized around multiple navigable tabs/sub-tabs hosting tables, configs, trees, or canvases under shared scope. | The screen is one cohesive interactive visual workspace without multi-feature tab orchestration (**Arch H**). |

---

## 2. Core Building Blocks & Data Flow

```text
                       page.jsx (~25-35 lines)
┌─────────────────────────────────────────────────────────────────────────┐
│ <CrudWorkspaceHub                                                       │
│   config={HUB_CONFIG}                                                   │
│   features={HUB_FEATURES}         ──► 1 single useBulkPagePermissions() │
│   tabs={HUB_TABS}                     call gates EVERY tab & sub-tab!   │
│   tabKey="tab" subTabKey="sub_tab"                                      │
│   companyScope={{ utilsApi, urlKey, autoSelectFirst, syncUrl }}         │
│   projectCode={code}              ──► Optional project workspace scope  │
│ />                                                                      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Wraps tree in <WorkspaceProvider>
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Automatic Shell Responsibilities                                        │
│  1. Permissions Gate: filters tabs/sub-tabs by canByFeature; auto-      │
│     redirects invalid/unauthorized ?tab= deep links to 1st allowed tab  │
│  2. Scope Bar: renders shared GlobalDropdown company picker (+ extra)   │
│  3. 1-Level Tab Bar (?tab=) + optional 2-Level Sub-Tab Pills (?sub_tab=)│
│  4. URL Preservation: keeps company/project params while clearing stale │
│     page/search/filter params on tab switch (zero cross-tab bleed!)     │
│  5. Zero-Remount Leaf Rendering: mounts stable `component: MyTab`       │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Any descendant calls:
                                    │ const { companyId, projectCode, can,
                                    │   canByFeature, setActiveTab, reload }
                                    │   = useWorkspaceScope();
                                    ▼
┌─────────────────────┬─────────────────────┬─────────────────────────────┐
│ Leaf Tab (Arch B)   │ Leaf Tab (Arch F)   │ Leaf Tab (Arch G / H / D)   │
│ useWorkspaceList()  │ <CrudConfigPage     │ Tree, Gantt/Kanban canvas,  │
│ or CrudTabTable     │   embedded={true}   │ or doc list drilling into   │
│                     │   companyId={id} /> │ /construction/ipc/[id]      │
└─────────────────────┴─────────────────────┴─────────────────────────────┘
```

---

## 3. Standard Folder Structure

> **Next.js TypeScript Rule:** Always put `HUB_FEATURES` and `HUB_TABS` in **`config/tabs.config.js`** — NEVER export custom constants from `page.jsx`, because Next.js App Router type validation (`npx tsc --noEmit`) rejects non-route named exports in `page.jsx`!

```text
src/app/(admin)/<domain>/<hub-name>/
├── config/
│   ├── module.config.js           # defineModuleConfig(FEATURE_KEYS.HUB, { ... })
│   └── tabs.config.js             # HUB_FEATURES map + HUB_TABS (1-level or 2-level)
├── utils/
│   └── <hub>Api.js                # erpHttp / http API clients
├── tabs/ (or _features/)          # Cohesive tab components (each can be B, D, F, G, or H)
│   ├── TabOne.jsx                 # Consumes useWorkspaceScope() + useWorkspaceList()
│   └── TabTwo.jsx
├── page.jsx                       # ~25 lines rendering <CrudWorkspaceHub />
└── __tests__/
    └── <hub>.test.js
```

---

## 4. Canonical Implementation Blueprint

### 4.1 `config/tabs.config.js` (1-Level & 2-Level Tabs)
```javascript
import { FEATURE_KEYS } from '@/core';
import ContractsTab from '../_features/contracts/ContractsTab';
import IpcTab from '../_features/billing/ipc/IpcTab';
import RaTab from '../_features/billing/ra/RaTab';
import RevRecTab from '../_features/billing/revrec/RevRecTab';

// Single bulk RBAC declaration covering all features hosted inside this hub
export const CONSTRUCTION_FEATURES = {
  [FEATURE_KEYS.CONSTRUCTION_CONTRACT]: ['view', 'create', 'update', 'delete', 'approve', 'audit-view'],
  [FEATURE_KEYS.CONSTRUCTION_BILLING]: ['view', 'create', 'update', 'delete', 'certify', 'post', 'reverse'],
};

export const CONSTRUCTION_TABS = [
  {
    key: 'contracts',
    label: 'Contracts',
    icon: 'solar:document-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
    permission: 'view',
    component: ContractsTab, // ✅ Stable component reference (NEVER () => <ContractsTab />)
  },
  {
    key: 'billing',
    label: 'Billing (IPC / RA)',
    icon: 'solar:bill-list-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_BILLING,
    permission: 'view',
    defaultSubTab: 'ipc',
    subTabs: [
      { key: 'ipc', label: 'Client IPC', feature: FEATURE_KEYS.CONSTRUCTION_BILLING, permission: 'view', component: IpcTab },
      { key: 'ra', label: 'Subcontractor RA', feature: FEATURE_KEYS.CONSTRUCTION_BILLING, permission: 'view', component: RaTab },
      { key: 'revrec', label: 'POC Revenue', feature: FEATURE_KEYS.CONSTRUCTION_BILLING, permission: 'view', component: RevRecTab },
    ],
  },
];
```

### 4.2 `page.jsx`
```jsx
'use client';

import { CrudWorkspaceHub } from '@/core';
import { planningCommonApi } from '../_shared/planningApi';
import { CONSTRUCTION_HUB_CONFIG } from './config/module.config';
import { CONSTRUCTION_FEATURES, CONSTRUCTION_TABS } from './config/tabs.config';

const CONSTRUCTION_COMPANY_SCOPE = {
  utilsApi: planningCommonApi.getUtils,
  urlKey: 'company_id',
  autoSelectFirst: true,
  syncUrl: true,
};

export default function ConstructionPage() {
  return (
    <CrudWorkspaceHub
      config={CONSTRUCTION_HUB_CONFIG}
      features={CONSTRUCTION_FEATURES}
      tabs={CONSTRUCTION_TABS}
      tabKey="tab"
      subTabKey="sub_tab"
      defaultTab="contracts"
      preserveParams={['company_id']}
      companyScope={CONSTRUCTION_COMPANY_SCOPE}
    />
  );
}
```

### 4.3 Inside a Leaf Tab Component (`useWorkspaceScope` + `useWorkspaceList`)
```jsx
'use client';

import { SmartTableSection, useWorkspaceScope, useWorkspaceList, GlobalDropdown } from '@/core';
import { contractsApi } from './contractsApi';

export default function ContractsTab() {
  const { companyId, can } = useWorkspaceScope();

  const list = useWorkspaceList({
    queryKey: ['construction-contracts', companyId],
    enabled: Boolean(companyId),
    filterKeys: ['status', 'project'],
    dependentFilters: { project: ['contract_type'] },
    queryFn: ({ page, pageSize, search, filters }) =>
      contractsApi.get({ company_id: companyId, page, page_size: pageSize, search, ...filters }),
  });

  return (
    <SmartTableSection
      data={list.records}
      pagination={list.pagination}
      tableLoading={list.loading}
      searchValue={list.searchText}
      onSearchChange={list.handleSearchChange}
      onPageChange={list.handlePageChange}
      onPageSizeChange={list.handlePageSizeChange}
      can={can}
      columns={/* ... */}
    />
  );
}
```

---

## 5. Working With Architecture E — Based on Situations

### Situation 1: 1-Level Operational Hub vs 2-Level Hierarchical Hub
- **1-Level Hub** (e.g., `bank-management`, `bank-reconciliation`, `stock-management`, `receivables`, `revenue`): Define flat `tabs` entries with `key`, `label`, `feature`, and `component`. URL stays `?company=X&tab=statements`.
- **2-Level Hub** (e.g., `planning-forecasting/construction` with 7 groups → 16 leaf tabs): Add `subTabs: [...]` and `defaultSubTab` on parent tab entries. `CrudWorkspaceHub` renders primary underline tabs + secondary pill sub-tabs and syncs `?tab=billing&sub_tab=ipc` automatically!

### Situation 2: Hosting Mixed Architectures Inside One Hub (e.g., Arch B + Arch F + Arch H)
- **Example:** `accounting/accounting-configuration` hosts 8 Arch B master steps + 2 Arch F config steps (`AccountingConfig`, `ModuleGL`).
- **How to Handle:**
  - For **Arch F** tabs: render `<CrudConfigPage embedded={true} companyId={companyId} can={can} ... />` so it uses the hub's company selector instead of rendering a duplicate `PageTitle` or company bar!
  - For **Arch B** tabs: render `<CrudListPage title={false} ... />` or `<CrudTabTable ... />` or `useWorkspaceList` + `SmartTableSection` + `CrudFormModal`.
  - For **Arch G** tabs (e.g., `structure/HierarchyTab`): render `useLazyTree` + `CrudTreeTable`.
  - For **Arch H** tabs (e.g., `projects/[code]` Gantt/Kanban, `cheque-management/PrintTemplatesTab`): render your custom visual canvas consuming `useWorkspaceScope()`.

### Situation 3: Project-Scoped or Entity-Scoped Workspace (Not Just Company-Scoped)
- **Example:** `planning-forecasting/projects/[code]` (11-tab Project Workspace).
- **How to Handle:**
  1. Fetch the parent project record with `useQuery` in `[code]/page.jsx`.
  2. Pass `projectCode={code}`, `record={project}`, `reload={refetch}`, and a custom `header={(ctx) => <ProjectWorkspaceHeader ... />}` (or `stats={(ctx) => [...]}` KPI strip) into `<CrudWorkspaceHub />`.
  3. Every tab accesses `{ projectCode, record, companyId, can, canByFeature, navigateTab }` via `useWorkspaceScope()`.

### Situation 4: Cross-Tab Navigation With Pre-Applied Filters
- **Problem:** Clicking a summary card or button in Tab A should jump to Tab B (or Sub-Tab B2) with a specific filter param pre-set.
- **How to Handle:** Call `navigateTab('billing', { subTab: 'ipc', params: { status: 'CERTIFIED' } })` from `useWorkspaceScope()`. `CrudWorkspaceHub` preserves `company_id`/`project`, clears stale params from Tab A, and sets the new tab/sub-tab + params atomically with `router.replace(..., { scroll: false })`.

### Situation 5: External Route Tab Inside a Hub
- **Problem:** One tab in a hub links out to a separate dedicated route (preserving the currently selected `?company=`).
- **How to Handle:** Mark the tab descriptor `{ key: 'payroll-bridge', label: 'Payroll GL Bridge', external: true, href: '/accounting/payroll-accounting-config', feature: ... }`. Clicking it runs `router.push(`${href}?company=${companyId}`)`.

### Situation 6: Extra Scope Controls Next to the Company Picker
- **Problem:** All tabs in the hub share a second scope dropdown (e.g., Fiscal Year, Bank Account, or Project) alongside Company.
- **How to Handle:** Use `initialScope={{ fiscalYear: '' }}` + `scopeBarExtra={({ scope, setScopeValue, companyId }) => (<Col md={3}><GlobalDropdown ... onChange={(v) => setScopeValue('fiscalYear', v, { syncUrl: true })} /></Col>)}`. Every tab reads `scope.fiscalYear` from `useWorkspaceScope()`.

### Situation 7: Tab Component Used Both Standalone AND Embedded in a Hub
- **How to Handle:** Call `const ws = useWorkspaceScope({ optional: true })` so the component gracefully falls back to its own props when rendered outside a `<CrudWorkspaceHub>`.

### Situation 8: Deep-Linking Sub-Tabs in the Global Command Palette (`PageSearch`)
- **How to Handle:** Register important hub tabs in `SEARCH_TAB_ITEMS` in `src/assets/data/searchIndex.js` (e.g., `?step=module-gl` or `?tab=wip`) so users can jump directly to a deep tab from the topbar search box while obeying RBAC!

---

## 6. Real Production Examples in This Codebase

- **2-Level Hierarchical Hub (7 groups → 16 leaf tabs):** `src/app/(admin)/planning-forecasting/construction/`
- **11-Tab Project Workspace (`[code]`):** `src/app/(admin)/planning-forecasting/projects/[code]/`
- **Mega Configuration Hub (Arch B + Arch F steps):** `src/app/(admin)/accounting/accounting-configuration/`
- **Accounting Operational Hubs:** `bank-management/`, `bank-reconciliation/`, `cheque-management/`
- **Inventory, Sales & Production Hubs:** `stock-management/`, `gl-reconciliation/`, `receivables/`, `revenue/`, `production-execution/`
- **HRM Calculator Hub:** `src/app/(admin)/loan/loan-calculator/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'E'`):
- **Root `page.jsx` must render `<CrudWorkspaceHub>`** from `@/core`.
- **CRITICAL — Zero Inline Tab Component Factories:** NEVER write `component: () => <MyTab foo={bar} />`! React treats every render as a brand-new component type, unmounting and remounting the entire tab (wiping state and re-fetching APIs) whenever any parent state or company changes.
  - ✅ Pass a stable component reference: `component: MyTab` (plus optional `props: (ctx) => ({ foo: bar })`), OR
  - ✅ Use `render: (ctx) => <MyTab foo={bar} companyId={ctx.companyId} />`.
- **Never use retired legacy hub primitives:** `CompanySelector`, `useTabState` (for top-level Arch E hubs), `PageAccessGuard`, `ModuleStateGuard`, `useFetchList`, or `useModuleFilters` (use `useWorkspaceList` instead!).
- **Keep `TABS` / `FEATURES` exports in `config/tabs.config.js`**, not exported from `page.jsx`.
