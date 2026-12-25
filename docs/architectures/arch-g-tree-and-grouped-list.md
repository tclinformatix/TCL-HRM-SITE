# Architecture G — Hierarchical Tree & Grouped List

> **Use When:** A listing screen displays either:
> 1. A **lazy-loaded parent-child hierarchy** (Chart of Accounts, Work Breakdown Structure, Portfolio/Program Hierarchy), OR
> 2. **Collapsible grouped sections with per-group subtotals** (Budget Items grouped by BOQ Item Type, Multi-COA Mother + Entity groups).
>
> **Core `@/core` Engines:** `CrudTreeListPage`, `useLazyTree`, `CrudTreeTable`, `CrudGroupedTable`, `CrudListPage (viewMode="tree" | "grouped")`, `treeHelpers` (`buildTreeFromFlat`, `flattenVisibleTree`, `groupRootsBy`, `groupRecordsBy`, `normalizeGroupedSections`).

---

## 1. When to Choose Architecture G vs Adjacent Architectures

| Compare Against | Choose **Arch G** When... | Choose the Other Arch Instead When... |
|---|---|---|
| **Arch A / Arch B (Flat Table)** | Records have recursive `parent → children` nesting (expandable nodes, add-child action, optional Tree/Flat toggle) OR must be visually grouped into collapsible subtotaled sections. | Records are a flat paginated table without hierarchy or section subtotals (**Arch A** / **Arch B**). |
| **Arch H (Interactive Workbench)** | The primary UI is a structured tabular tree or grouped table inheriting `CrudListPage` filters, actions, bulk upload, and modals. | The hierarchy is a freeform graphical org chart, DAG node-link diagram, or drag-and-drop canvas (**Arch H**). |

---

## 2. Core Building Blocks & Data Flow

Architecture G reuses **100% of `CrudListPage` chrome** (`ModuleGuard`, `PageTitle`, `CrudFilterPanel`, `CrudHeaderActions`, `statsStrip`, `BulkUploadModal`, `ModuleActionModals`) and swaps only the table body:

```text
MODE 1: LAZY TREE (CrudTreeListPage + useLazyTree)
┌─────────────────────────────────────────────────────────────────────────┐
│ useLazyTree({                                                           │
│   roots: crud.records   // Controlled roots from useCrudList (e.g. WBS) │
│   /* OR */                                                              │
│   fetchRoots: async ()  // Imperative async roots (e.g. COA)            │
│   fetchChildren: async (parentNode, { page, pageSize }) => ...          │
│   fetchAll: async ()    // Optional single-shot Expand All              │
│   searchTree: async (q) // Optional server search w/ auto ancestor path │
│ })                                                                      │
│   • Normalized nodesById + childrenByParent store (zero duplicate fetch)│
│   • Per-node loadingIds, paginated child "Load more" rows               │
│   • Targeted branch refresh: tree.reloadParent(parentId)                │
│   • Memoized flatRows -> passed straight into <CrudTreeTable />         │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ <CrudTreeListPage                                                       │
│   tree={tree}  allowFlatToggle={true}   // Built-in Tree <-> Flat btn!  │
│   treeKey="name"  indentSize={24}  showTreeControls={true}              │
│   ...all standard CrudListPage props (config, crud, columns, bulk...)   │
│ />                                                                      │
└─────────────────────────────────────────────────────────────────────────┘

MODE 2: COLLAPSIBLE GROUPED LIST (CrudListPage viewMode="grouped")
┌─────────────────────────────────────────────────────────────────────────┐
│ <CrudListPage                                                           │
│   viewMode="grouped"                                                    │
│   groupedProps={{                                                       │
│     sections,         // Pre-grouped map/array from backend, OR:        │
│     groupBy: 'type',  // Auto-group flat data + computeSubtotal(erpMoney)│
│     labelMap,                                                           │
│     pageTotalComponent,                                                 │
│     grandTotalComponent,                                                │
│   }}                                                                    │
│ />                                                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Standard Folder Structure

```text
src/app/(admin)/<domain>/<hierarchy-module>/
├── config/
│   ├── module.config.js           # Standard defineModuleConfig (with filterKeys, bulk, etc.)
│   ├── form.config.js             # Zod schema (supports optional parent preselect)
│   └── detail.config.js           # Optional quick-view detail modal config
├── utils/
│   └── <module>Api.js             # List roots, fetchChildren(parent_id), optional fetchAll/search
├── hooks/
│   └── use<Module>TableConfig.js  # Tree/grouped columns + row actions (incl. "Add Child")
├── modals/                        # (Optional) Mode B modal if parent preselection/COA code rules apply
├── page.jsx                       # CrudTreeListPage (tree) or CrudListPage viewMode="grouped"
└── __tests__/
    └── <module>.test.js
```

---

## 4. Canonical Implementation Blueprints

### 4.1 Lazy Tree Powered by `useCrudList` + `useLazyTree` + `CrudTreeListPage` (e.g., WBS)
```jsx
'use client';

import { CrudTreeListPage, useCrudList, useLazyTree, showToast } from '@/core';
import { WORK_BREAKDOWN_CONFIG } from './config/module.config';
import { workBreakdownApi } from './utils/workBreakdownApi';
import { useWorkBreakdownTableConfig } from './hooks/useWorkBreakdownTableConfig';

export default function WorkBreakdownPage() {
  const crud = useCrudList(WORK_BREAKDOWN_CONFIG, workBreakdownApi);
  const { columns } = useWorkBreakdownTableConfig();

  const tree = useLazyTree({
    roots: crud.records || [],
    fetchChildren: async (parentNode) =>
      workBreakdownApi.get({ company_id: crud.company, parent_id: parentNode.id }),
    onError: (err) => showToast(err?.message || 'Failed to load children.', 'danger'),
  });

  return (
    <CrudTreeListPage
      config={WORK_BREAKDOWN_CONFIG}
      crud={crud}
      columns={columns}
      tree={tree}
      treeKey="name"
      allowFlatToggle={false}
      showTreeControls={true}
    />
  );
}
```

### 4.2 Collapsible Grouped List via `CrudListPage viewMode="grouped"` (e.g., Budget Items)
```jsx
<CrudListPage
  config={BUDGET_ITEMS_CONFIG}
  crud={crud}
  columns={columns}
  viewMode="grouped"
  groupedProps={{
    sections,                   // OR omit `sections` and pass `groupBy="item_type"` + `computeSubtotal`
    labelMap: itemTypes,
    showGroupControls: true,    // Expand All / Collapse All buttons
    pageTotalComponent: <BudgetPageTotalCard total={pageTotal} />,
    grandTotalComponent: <BudgetGrandTotalCard total={grandTotal} />,
  }}
/>
```

---

## 5. Working With Architecture G — Based on Situations

### Situation 1: Controlled Roots (Paginated Roots From `useCrudList`) vs Imperative Async Roots
Choose the right `useLazyTree` root mode:
- **Controlled `roots` mode** (`roots: crud.records`): Best when roots are server-paginated and filtered through standard `useCrudList` (e.g., `work-breakdown`). Changing page/filters in `useCrudList` automatically syncs new roots into `useLazyTree`!
- **Imperative `fetchRoots` mode** (`fetchRoots: async (params) => ...`): Best when the backend has specialized tree endpoints with `expand_all=true` and server-side tree search (e.g., `chart-of-accounts`, which also needs `company_uuid`).

### Situation 2: Creating or Editing a Child Node Without Collapsing the Whole Tree
- **Problem:** Calling `crud.refetch()` after adding a child node resets `roots` and collapses every expanded branch the user carefully opened!
- **How to Handle:**
  - If creating/editing a **child node** (`parentId` is present), call **`await tree.reloadParent(parentId)`**! Only that parent's children are refreshed and expanded; the rest of the tree stays intact.
  - If creating/editing a **root node** (`!parentId`), call `crud.refetch()` (or `tree.loadRoots()`).
  - For instant optimistic updates, `useLazyTree` also exposes `tree.upsertNode(node, parentId)` and `tree.removeNode(id)`.

### Situation 3: Adding a "Tree ↔ Flat" View Switcher
- **Example:** `chart-of-accounts` lets accountants switch between hierarchical Tree view and Flat paginated list view.
- **How to Handle:** Pass **`allowFlatToggle={true}`** to `<CrudTreeListPage />` (with optional controlled `viewMode` + `onViewModeChange` synced to `?view_mode=` in URL). `CrudTreeListPage` automatically injects the segmented **Tree / Flat** button group into both `CrudTreeTable` and `SmartTableSection` toolbars!

### Situation 4: Large Branches With Paginated Children ("Load More")
- **Problem:** A parent node in a large COA or Portfolio tree has 200+ children; fetching all 200 on expand slows down the UI.
- **How to Handle:** Pass `childPageSize={20}` and `includeLoadMoreRows={true}` to `useLazyTree`. Return a paginated response from `fetchChildren(node, { page, pageSize })`. `CrudTreeTable` automatically renders an inline **"Load more..."** row under that parent wired to `tree.loadMoreChildren(parentId)`.

### Situation 5: Server-Side Tree Search That Reveals Ancestor Paths
- **Problem:** Searching for a leaf account `"Petty Cash"` should show `"Assets → Current Assets → Cash & Bank → Petty Cash"` already expanded!
- **How to Handle:** Pass `searchTree: async (query, params) => ...` to `useLazyTree`. When `tree.search(query)` runs, `useLazyTree` calls `buildTreeFromFlat(items, { autoExpandParents: true })`, rendering the matching nodes in full ancestor context, and `tree.clearSearch()` cleanly restores the normal root tree.

### Situation 6: Fast Single-Shot "Expand All" vs Recursive Level Expansion
- **How to Handle:**
  - If your backend supports `?expand_all=true`, pass **`fetchAll: async (params) => ...`** to `useLazyTree` — clicking "Expand All" executes **1 single network call** instead of N recursive calls!
  - If your backend has no `expand_all` endpoint, omit `fetchAll` and `useLazyTree` safely expands level-by-level (capped at `maxDepth = 10` with cycle protection).

### Situation 7: Multi-Section Grouped Tree (e.g., Multiple COA Mode: Mother COA + Entity COAs)
- **Example:** `chart-of-accounts` in `coa_type === 'MULTIPLE'` mode groups root accounts into Mother COA and per-Entity COA collapsible panels, each rendering a `CrudTreeTable` inside `CrudGroupedTable`!
- **How to Handle:** Combine `groupRootsBy` + `<CrudGroupedTable renderGroupBody={(group) => <CrudTreeTable bare ... />} />`.

### Situation 8: Embedding an Arch G Tree Inside an Arch E Workspace Hub
- **Example:** `planning-forecasting/structure/_features/hierarchy` renders a portfolio/program/project tree inside the `structure` `CrudWorkspaceHub`.
- **How to Handle:** Use `useWorkspaceScope()` for `companyId` + `can`, drive the tree with `useLazyTree`, and render `<CrudTreeTable tree={tree} ... />` directly inside the hub tab (without a duplicate `ModuleGuard` or `PageTitle`).

---

## 6. Real Production Examples in This Codebase

- **Lazy Tree + Tree/Flat Toggle + Multi-COA Grouped Trees:** `src/app/(admin)/accounting/chart-of-accounts/page.jsx`
- **Controlled `useCrudList` + `useLazyTree` + `CrudTreeListPage` + `reloadParent`:** `src/app/(admin)/project-management/work-breakdown/page.jsx`
- **Grouped Subtotal List (`viewMode="grouped"`):** `src/app/(admin)/project-management/budget-management/budget-items/page.jsx`
- **Embedded Arch G Tree Inside Arch E Hub:** `src/app/(admin)/planning-forecasting/structure/_features/hierarchy/`

---

## 7. Automated Compliance Guard Rules & Pitfalls

Enforced by `src/__tests__/erpArchitectureGuard.test.js` (`arch: 'G'`):
- **Root `page.jsx` must render `CrudTreeListPage`, `CrudTreeTable`, `CrudGroupedTable`, or `CrudListPage` with `viewMode="tree"|"grouped"`.**
- **Legacy `TreeTableView` and `GroupedSmartTableSection` are forbidden** — always use `CrudTreeTable` and `CrudGroupedTable` from `@/core`.
- Always compute grouped financial subtotals with **`erpMoney`** (`sumMoney`) — never floating-point `.reduce((a, b) => a + b, 0)`.
- Preserve backend-specific tenant keys (e.g., `chart-of-accounts` uses `company_uuid`, not `company_id`!).
