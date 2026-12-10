# Nexora Frontend Architectures (A–H) — Situation-Based Handbook

> **Single Source of Truth:** Every HRM and ERP screen in `TCL-HRM-SITE` is built on one of **8 concrete `@/core` architectures (A–H)** exported from `src/core/index.js` and enforced automatically by `src/__tests__/erpArchitectureGuard.test.js`.
>
> Rather than maintaining ad-hoc page shells, pick the exact architecture that fits your business scenario, follow its situation playbooks, and let `@/core` own the layout, RBAC, URL sync, caching, forms, audit history, and bulk operations.

---

## 1. Architecture Documentation Index

| File | Architecture | Primary `@/core` Engine(s) | Typical Codebase Footprint |
|---|---|---|---|
| **[arch-a-full-lifecycle-crud.md](./arch-a-full-lifecycle-crud.md)** | **Arch A — Full Lifecycle CRUD** | `CrudListPage`, `useCrudList`, `CrudDetailsPage`, `useCrudDetails`, `CrudTabTable`, `CrudSubTable` | Entities with dedicated `[id]` pages, approvals, signatories, or child tabs (`vendors`, `item`, `asset`, `project`, `employees`, `offboarding`) |
| **[arch-b-master-data-quick-view.md](./arch-b-master-data-quick-view.md)** | **Arch B — Master Data & Quick View** | `CrudListPage (isNavigation=false)`, `CrudFormModal`, `CrudDetailModal`, `WorkflowActionModal` | Compact masters, lookups, and modal-only queues with no `[id]` route (`vendor-types`, `batch`, `serial`, `payment-terms`, `voucher-type-management`, `write-offs`) |
| **[arch-c-report-hub-and-explorer.md](./arch-c-report-hub-and-explorer.md)** | **Arch C — Report Hub & Explorer** | `ReportHubPage`, `ReportExplorerFrame`, `defineReportConfig`, `createReportApi` | All 9 ERP report hubs + HRM report hubs + interactive GL/inventory/analytics drill-downs |
| **[arch-d-multi-line-document.md](./arch-d-multi-line-document.md)** | **Arch D — Multi-Line Document** | `RHFLineItemsGrid`, `CrudDocumentLinesSection`, `DocumentTotalsCard`, `AccountingTraceCard`, `GLPreviewPanel`, `DocumentAttachmentsSection`, `WorkflowActionModal`, `erpMoney` | Transactional documents with line-item math, Dr/Cr checks, attachments, PDFs, and GL posting (`purchase-order`, `voucher-management`, `manage-meterials-received`, `sales-invoices`, `bom`, `ipc`/`ra`/`contracts`) |
| **[arch-e-workspace-hub.md](./arch-e-workspace-hub.md)** | **Arch E — Workspace Hub** | `CrudWorkspaceHub`, `useWorkspaceScope`, `useWorkspaceList`, `CrudTabs`, `CrudTabTable` | Multi-feature 1-level (`?tab=`) and 2-level (`?tab=&sub_tab=`) operational hubs sharing company/project scope (`accounting-configuration`, `bank-reconciliation`, `cheque-management`, `stock-management`, `construction`, `projects/[code]`) |
| **[arch-f-company-singleton-config.md](./arch-f-company-singleton-config.md)** | **Arch F — Company-Singleton Config** | `CrudConfigPage`, `useCrudConfig`, `configHelpers` | 1-record-per-company settings & GL wiring with 404 init and `-1` sentinel handling (`sales-configuration`, `production-configuration`, `procurement-accounting-config`, `payroll-accounting-config`, `attendance-settings`, `payroll-settings`) |
| **[arch-g-tree-and-grouped-list.md](./arch-g-tree-and-grouped-list.md)** | **Arch G — Tree & Grouped List** | `CrudTreeListPage`, `useLazyTree`, `CrudTreeTable`, `CrudGroupedTable`, `CrudListPage (viewMode="tree"\|"grouped")` | Lazy parent-child hierarchies & collapsible subtotal groups (`chart-of-accounts`, `work-breakdown`, `budget-items`, `structure/hierarchy`) |
| **[arch-h-interactive-workbench.md](./arch-h-interactive-workbench.md)** | **Arch H — Interactive Workbench** | `CrudWorkbenchPage`, `useWorkbenchScope`, `KpiStrip`, `WorkflowActionModal`, `CrudModal` | Custom visual canvases, allocators, schedulers, wizards, and template studios (`collections`, `requisition-summarizer`, `daily-site-requisitions`, `cockpit`, `add-employee`, `generate-documents`) |
| **[cross-cutting-foundations.md](./cross-cutting-foundations.md)** | **Cross-Cutting Foundations** | `http` / `erpHttp`, `createCrudApi`, `DROPDOWN_REGISTRY`, `CrudFormModal` vs `CrudModal`, `BulkUploadModal`, `erpMoney`, `todayDhaka`, `crudTestKit` | Rules that apply across **all 8 architectures**: HRM vs ERP clients, System A vs System B lookups, Mode A vs Mode B forms, RBAC, Bulk Ops, Guidance, Testing, and Compliance Guard |

---

## 2. 30-Second Architecture Decision Tree

Start at the top and take the **first "Yes"** branch. Always choose the most specific engine that fits your screen so you inherit the maximum out-of-the-box behavior.

```text
                       [ New or Refactored Screen ]
                                    │
                                    ▼
      ┌──────────────────────────────────────────────────────────┐
      │ 1. Is it a Report Catalogue (section-spec preview, PDF,  │
      │    Excel) or a Drill-Down Ledger / Analytics Explorer?   │
      └─────────────────────────────┬────────────────────────────┘
                         Yes ───────┴─────── No
                          │                   │
                          ▼                   ▼
              ┌───────────────────┐  ┌────────────────────────────────────────┐
              │ ARCH C            │  │ 2. Does each company own AT MOST ONE   │
              │ Report Hub &      │  │    settings / GL-wiring singleton?     │
              │ Explorer          │  └───────────────────┬────────────────────┘
              └───────────────────┘           Yes ───────┴─────── No
                                               │                   │
                                               ▼                   ▼
                                   ┌───────────────────┐  ┌────────────────────────────────────────┐
                                   │ ARCH F            │  │ 3. Does one URL host multiple top-level│
                                   │ Company-Singleton │  │    feature tabs (or 2-level sub-tabs)  │
                                   │ Config            │  │    sharing company/project scope?      │
                                   └───────────────────┘  └───────────────────┬────────────────────┘
                                                                   Yes ───────┴─────── No
                                                                    │                   │
                                                                    ▼                   ▼
                                                        ┌───────────────────┐  ┌────────────────────────────────────┐
                                                        │ ARCH E            │  │ 4. Is the main body an irreducible │
                                                        │ Workspace Hub     │  │    interactive visual canvas       │
                                                        │ (hosts A/B/D/F/H) │  │    (Gantt, Kanban, Allocator,      │
                                                        └───────────────────┘  │    Calibrator, Multi-Step Wizard)? │
                                                                               └──────────────────┬─────────────────┘
                                                                                       Yes ───────┴─────── No
                                                                                        │                   │
                                                                                        ▼                   ▼
                                                                            ┌───────────────────┐  ┌────────────────────────────────────┐
                                                                            │ ARCH H            │  │ 5. Is the main list a parent-child │
                                                                            │ Interactive       │  │    lazy tree OR collapsible        │
                                                                            │ Workbench         │  │    grouped sections w/ subtotals?  │
                                                                            └───────────────────┘  └──────────────────┬─────────────────┘
                                                                                                           Yes ───────┴─────── No
                                                                                                            │                   │
                                                                                                            ▼                   ▼
                                                                                                ┌───────────────────┐  ┌────────────────────────────────────┐
                                                                                                │ ARCH G            │  │ 6. Does the record have a header + │
                                                                                                │ Tree / Grouped    │  │    dynamic line-items grid, live   │
                                                                                                │ List              │  │    tax/Dr-Cr math, or GL posting?  │
                                                                                                └───────────────────┘  └──────────────────┬─────────────────┘
                                                                                                                               Yes ───────┴─────── No
                                                                                                                                │                   │
                                                                                                                                ▼                   ▼
                                                                                                                    ┌───────────────────┐  ┌────────────────────────────────────┐
                                                                                                                    │ ARCH D            │  │ 7. Does a record need its own      │
                                                                                                                    │ Multi-Line        │  │    /[id] URL, signatory workflow,  │
                                                                                                                    │ Document          │  │    or child tabs / sub-tables?     │
                                                                                                                    └───────────────────┘  └──────────────────┬─────────────────┘
                                                                                                                                                   Yes ───────┴─────── No
                                                                                                                                                    │                   │
                                                                                                                                                    ▼                   ▼
                                                                                                                                        ┌───────────────────┐  ┌───────────────────┐
                                                                                                                                        │ ARCH A            │  │ ARCH B            │
                                                                                                                                        │ Full Lifecycle    │  │ Master Data &     │
                                                                                                                                        │ CRUD              │  │ Quick-View Modal  │
                                                                                                                                        └───────────────────┘  └───────────────────┘
```

---

## 3. Situation-to-Architecture Playbook Matrix

Use this table whenever a product requirement arrives to immediately identify **which architecture** (or combination of architectures) to use and **how to configure it**.

| Business Situation | Primary Arch | Secondary / Companion Pattern | Why This Choice Fits |
|---|---|---|---|
| **Simple lookup / master table** (e.g., Vendor Types, Payment Terms, Customer Groups, Salary Grades, Voucher Types) | **Arch B** | Mode A `CrudFormModal` + `CrudDetailModal` | Zero `[id]` route, zero custom modal JSX; 3 declarative configs (`module`, `form`, `detail`) handle everything. |
| **Workflow queue without a dedicated detail route** (e.g., Write-Offs, Cash Restriction, EFT Batches) | **Arch B** | `detailConfig` + `WorkflowActionModal` (`readOnlyWorkflowQueue` if no create) | Keeps list-level Approve / Reject / Reverse / Settle fast without creating an unnecessary `[id]` route. |
| **Master entity with deep detail profile, child collections, or signatory approvals** (e.g., Vendors, Items, Warehouses, Assets, Employees, Projects, Resignations) | **Arch A** | `CrudDetailsPage` + `CrudTabTable` / `CrudSubTable` | Dedicated `[id]` URL gives bookmarkable detail views, KPI strip, 3-tier action resolution, and namespaced child tables. |
| **Self-service "My" screen + Admin "All" screen** (e.g., `my-asset-requests` vs `all-asset-requests`, `my-leave-requests` vs `employee-leave-management`) | **Arch A** | Separate `FEATURE_KEYS` + shared `detail.config.js` / `hooks/` | Distinct RBAC gates while sharing 80%+ of config, schema, and detail view components. |
| **Commercial or financial document with lines & money math** (PO, GRN, Quotation, Sales Order, Invoice, Vendor Bill, Credit/Debit Note, Payment, Receipt, Voucher, BOM, Production Order, IPC/RA/Contract) | **Arch D** | `CrudListPage` (list) + `CrudDetailsPage` (`[id]`) + `RHFLineItemsGrid` + `CrudDocumentLinesSection` + `DocumentTotalsCard` + `AccountingTraceCard` + `erpMoney` | Exact BigInt `10^4` math, pick-lines or editable grid, inline/modal detail lines, mandatory-reason workflow transitions, PDF preview, and clickable `VoucherLink`s. |
| **Multi-feature operational hub under one sidebar item** (Bank Management, Bank Recon, Cheque Mgmt, Stock Mgmt, Receivables, Revenue, Production Execution, Accounting Config) | **Arch E** | Hosts **Arch B**, **Arch F**, **Arch D**, or **Arch H** leaf tabs via `CrudWorkspaceHub` | One bulk permission call gates all tabs, shared company/project scope bar avoids repeated pickers, `?tab=&sub_tab=` URL sync never remounts tabs. |
| **2-level nested hub or Project Workspace** (Construction & WIP 7→16 tabs, Project Workspace `projects/[code]` 11 tabs) | **Arch E** | `tab.subTabs` + `useWorkspaceScope()` + `useWorkspaceList()` | Clean URL deep linking (`?tab=billing&sub_tab=ipc`), per-tab RBAC auto-redirect, and isolated child filter resets. |
| **1-record-per-company module settings or GL account wiring** (Sales Config, Production Config, Procurement Accounting Config, Payroll Accounting Config, Attendance/Payroll Settings) | **Arch F** | `CrudConfigPage` + optional `extraTabs` + `-1` sentinel banner | Handles 404/400 unconfigured init state, read/edit toggle, `-1` uninitialized COA warnings, audit history, and optional embedded mode inside Arch E. |
| **Parent-child lazy-loaded tree** (Chart of Accounts, Work Breakdown Structure, Portfolio Hierarchy) | **Arch G** | `CrudTreeListPage` + `useLazyTree` + `allowFlatToggle` | Reuses 100% of `CrudListPage` chrome while loading branches on demand, refreshing only mutated branches (`reloadParent`), and optionally toggling to Flat table view. |
| **Collapsible grouped list with section subtotals** (Budget Items grouped by BOQ Item Type, Multi-COA Mother + Entity sections) | **Arch G** | `CrudListPage (viewMode="grouped")` + `CrudGroupedTable` | Automatic expand/collapse all, group badges, per-group `erpMoney` subtotals, and page/grand total footers. |
| **Backend section-spec report catalogue + preview + PDF/Excel** (all 9 ERP Report Hubs + HRM Reports) | **Arch C** | `ReportHubPage` + `defineReportConfig` + `createReportApi` | Ultra-lean ~10-line `page.jsx`; automatically chooses HRM (`BaseURL`) vs ERP (`ERP_BASE_URL`) and `companyNameKey`. |
| **Interactive report drill-down / GL Ledger / AI Analytics** (Accounting GL Drill-Down, Inventory Valuation/Ageing Explorers, Planning AI View) | **Arch C** | `ReportExplorerFrame` + TanStack `useQuery` + `KpiStrip` | Standardized back button, collapsible filter bar, KPI strip, loading/retry/empty states, and PDF/Excel buttons around interactive tables/charts. |
| **Non-tabular visual canvas, allocator, calibrator, wizard, or inline spreadsheet** (AR Collections Allocator, AI Requisition Summarizer, Daily Site Requisitions, Portfolio Cockpit, Gantt/Kanban/DAG, Cheque Print Calibrator, Add Employee Wizard, Generate Documents) | **Arch H** | `CrudWorkbenchPage` + `useWorkbenchScope()` + `CrudModal`/RHF/Zod interior | Locks down perimeter (fail-closed RBAC, `companyScope`, filters, KPIs, guidance anchors) while keeping the visual canvas cleanly isolated and testable. |

---

## 4. Composing Architectures Together (Real-World Hybrid Patterns)

The 8 architectures are designed like **Lego bricks** — large enterprise domains compose them cleanly instead of inventing bespoke shells:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Pattern 1: Arch E Hub Hosting Mixed Leaf Architectures                  │
│ Example: accounting/accounting-configuration                            │
│   CrudWorkspaceHub (Arch E)                                             │
│     ├── Step 1: Currencies ───────────────► Arch B (CrudListPage)       │
│     ├── Step 2: Accounting Config ────────► Arch F (CrudConfigPage      │
│     │                                               embedded={true})    │
│     ├── Step 8: Tax Codes ────────────────► Arch B (CrudListPage)       │
│     └── Step 9: Module GL Wiring ─────────► Arch F (CrudConfigPage      │
│                                                     embedded={true})    │
├─────────────────────────────────────────────────────────────────────────┤
│ Pattern 2: Arch E Hub Drilling Into Arch D Document Details             │
│ Example: planning-forecasting/construction                              │
│   /construction?tab=billing&sub_tab=ipc ──► Arch E (CrudWorkspaceHub)   │
│     └── Click IPC row ────────────────────► /construction/ipc/[id]      │
│                                             Arch D (CrudDetailsPage +   │
│                                             CrudDocumentLinesSection +  │
│                                             AccountingTraceCard)        │
├─────────────────────────────────────────────────────────────────────────┤
│ Pattern 3: Arch A / Arch D Details Page Hosting Arch E-style Child Tabs │
│ Example: inventory-management/item/[id] or purchase-order/[id]          │
│   CrudDetailsPage (Arch A or D)                                         │
│     ├── DetailsGrid (Header summary & metadata)                         │
│     ├── CrudDocumentLinesSection (Arch D lines + DocumentTotalsCard)    │
│     └── CrudTabs                                                        │
│           ├── Tab 1: Child Entities ──────► CrudTabTable (server paged) │
│           ├── Tab 2: Embedded Array ──────► CrudSubTable (in-memory)    │
│           └── Tab 3: GL Trace ────────────► AccountingTraceCard         │
├─────────────────────────────────────────────────────────────────────────┤
│ Pattern 4: Arch E Hub Hosting Arch G Tree + Arch H Visual Canvases      │
│ Example: planning-forecasting/projects/[code] & structure               │
│   CrudWorkspaceHub (Arch E, projectCode={code})                         │
│     ├── Tab: Hierarchy ───────────────────► Arch G (useLazyTree +       │
│     │                                               CrudTreeTable)      │
│     ├── Tab: Schedule Gantt / Kanban ─────► Arch H (Visual Canvas +     │
│     │                                               CrudModal/RHF)      │
│     └── Tab: Risks / Scope / Quality ─────► Arch A/B (useWorkspaceList) │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Universal Non-Negotiable Rules (All 8 Architectures)

Every architecture A–H is checked automatically by `npx vitest run src/__tests__/erpArchitectureGuard.test.js`:

1. **Single Import Barrel (`@/core`):** Import containers, hooks, RHF inputs, column builders, `zodResolver`, `erpMoney`, `todayDhaka`, `showToast`, `handleFormError`, `applyServerErrors`, `http`, and `erpHttp` from `@/core`. Never import from `@hookform/resolvers/zod` or deleted legacy paths.
2. **Zero Raw `fetch()` & Correct Service Client:** HRM modules use `http` (`BaseURL` `:8000`); ERP modules use `erpHttp` (`ERP_BASE_URL` `:4000`). Declare HRM vs ERP **once** in `src/config/featuresRegistry.js` (`HRM_FEATURES` vs `ERP_FEATURES`), never hardcoded as `isHrm: false` in pages.
3. **Zero Raw `<Modal>`:** Always use `CrudFormModal`, `CrudModal`, `CrudDetailModal`, `WorkflowActionModal`, `ActionConfirmModal`, or `AppModal`.
4. **Zero Arbitrary Fallbacks:** Never hide contract bugs with guessing ladders (`record?.title || record?.name || '—'`, `|| 0`, `|| 'Active'`). Trust backend `can_*` flags (`can_edit`, `can_submit`, `can_cancel`, `can_delete`) over status-string guessing.
5. **Zero Company Prop Leaks Into Modals:** Never pass `companyId={crud.company}` into `CreateModal` / `EditModal` / `createModalProps` / `editModalProps`. Use autonomous `<RHFCompanyField />` (`editDisabled: true`, never `hidden: true` on edit).
6. **Timezone & Money Safety:** Use `todayDhaka()` from `@/core` (never `new Date().toISOString().slice(0, 10)`). Use `erpMoney` (`addMoney`, `subMoney`, `mulMoney`, `divMoney`, `percentOf`, `sumMoney`, `isBalanced`) for all financial math — and remember `erpMoney` is an object, not a function (use `formatAmount` / `formatMoney` to format).
7. **Zero Redundant `<Suspense>` in `page.jsx`:** `src/app/(admin)/layout.jsx` owns the Suspense boundary.

See **[cross-cutting-foundations.md](./cross-cutting-foundations.md)** for full recipes on all cross-cutting rules, lookup protocols (System A `MetadataBuilder` vs System B `/lookups/`), testing with `crudTestKit`, and compliance verification.
