# ERP Architecture-Wise Phased Execution Roadmap (37 Phases Across 8 Tracks)

> **STATUS:** Live Execution Tracker — **ALL 37 / 37 Phases Signed Off (`✅ 100% Complete` — including Platform Admin, Notifications, Profile & Auth)**  
> **COMPANION GUIDES:**
> - [ERP_REFACTORING_MASTER_PLAN.md](./ERP_REFACTORING_MASTER_PLAN.md) — The 8 concrete `@/core` architectures (A–H), core engine specs, module-to-architecture matrix, and backend contract specs.
> - [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md) — Core `@/core` Living Catalog and global setup synchronization rules.
> - [ERP_MODULE_REFACTORING_PLAYBOOK.md](./ERP_MODULE_REFACTORING_PLAYBOOK.md) — ERP lookup protocols (`MetadataBuilder` & System B `/lookups/`) and testing templates.

---

## Working Cadence (One Phase at a Time — Developer + SQA Sign-Off Loop)

Every phase is intentionally scoped to either **1 pure `@/core` engine** OR **2–7 cohesive modules (or 1 mega-hub)**:
1. **Automated Gate:** `npx vitest run` + `erpArchitectureGuard.test.js` + `npx tsc --noEmit` + `npm run build` pass with zero errors.
2. **Developer Check:** Developer reviews the diff and verifies every touched frontend API call in Browser DevTools (`list`, `detail`, `utils`/`lookups`, `create`, `edit`, `workflow`, `export`).
3. **SQA Handoff:** Developer hands the phase's exact route & flow scope to SQA for manual testing.
4. **Phase Lock:** Once signed off, the phase's modules are appended to `VERIFIED_MODULES` in `src/__tests__/erpArchitectureGuard.test.js` and the next phase begins.

---

## Track Overview

| Track | Architecture Focus | Phases | Typical Size per Phase | Status |
|---|---|---:|---|---|
| **Track 0** | Critical Bug Fixes + Dead-Code Purge + CI Guard | **2** (`0.1–0.2`) | Surgical fixes / dead-file deletions | ✅ Done |
| **Track 1** | Core A–C Upgrade + Arch C (9) + Arch B (13) | **5** (`1.1–1.5`) | 1 core PR + 3–6 modules/phase | ✅ Done |
| **Track 2** | Arch A — Full Lifecycle CRUD (~30 modules) | **7** (`2.1–2.7`) | 2–7 modules/phase | ✅ Done |
| **Track 3** | Arch F — Company-Singleton Config (5 modules) | **2** (`3.1–3.2`) | 1 core PR + 5 config screens | ✅ Done |
| **Track 4** | Arch G — Tree & Grouped Lists (4 modules) | **2** (`4.1–4.2`) | 1 core PR + 4 tree/grouped screens | ✅ Done |
| **Track 5** | Arch D — Multi-Line Documents (~39 docs) | **10** (`5.0–5.9`) | 1 core PR + 3–8 docs/phase | ✅ Done |
| **Track 6** | Arch E — Workspace Hubs (14 hubs) | **6** (`6.0–6.5`) | 1 core PR + 1–3 hubs/phase | ✅ Done |
| **Track 7** | Arch H — Workbenches (8) + Legacy Retirement | **3** (`7.1–7.3`) | 1 core PR + 3–5 canvases + cleanup | ✅ Done |
| **TOTAL** | **All 8 Single-Source-of-Truth Architectures** | **37 Phases** | **Every phase independently reviewable & SQA-testable** | **37 / 37 Done (100%)** |

---

### Track 0 — Baseline Stabilization & Dead-Code Purge (2 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 0.1** | **Critical Live Bug, Crash & RBAC Fixes** *(surgical fixes only — no rewrites)* | 1. Restore 3 `planning-forecasting` RBAC guards (`resources`, `analytics`, `projects/[code]`).<br>2. Fix 4 `asset-management` crashes/props (`useToast`/`usePermissions`/`crud.refresh()`/`ActionConfirmModal`/`getFieldRequirementHistory`).<br>3. Fix 4 broken `<GlobalDropdown>` company pickers (`procurement-accounting-config`, `collections`, `receivables`, `revenue`).<br>4. Fix `payroll-accounting-config` `CONFIG_FIELDS` data-loss bug.<br>5. Fix 7 broken Create/Edit modals (`BoqModal`, `BudgetingModal`, `BoqItemModal`, `CreateSubCategoryModal`, `CreateWarehouseModal`, `CreateBatchModal`, `CreateSerialModal`) + 15 broken `applyServerErrors` calls.<br>6. *(Build-audit bonus)* Fix broken relative imports in `EditPurchaseOrderModal.jsx`, fix 9 hallucinated `@/core` imports (`useToast` in 7 Inventory `[id]` pages + `unwrapUtilsList` in `StatementDetailModal` & `EFTGenerateModal`), re-export 6 existing shared UI primitives in `@/core`, and add universal `@/core` import guard test.<br>7. *(Dev-check fixes)* Migrate 46 modals from `@hookform/resolvers/zod` to `@/core` `zodResolver`, set `useCompanySolver` mount sync `shouldValidate: false`, and remove HRM `employeeCompanyId` leak from ERP `AssetRequestModal` & `AssetReturnRequestModal`. | Open each fixed route; verify zero console crashes, company dropdowns populate, 400 validation errors map to fields, unauthorized user blocked on Planning `resources`/`analytics`, `payroll-accounting-config` preserves loan/advance accounts on reload. | Regression check on Asset Requests, Sub-Category/Warehouse/Batch/Serial create, BOQ/Budget edit, Payroll Accounting Config save, Sales Collections/Receivables/Revenue company switcher, Inventory detail pages, Purchase Order edit. | ✅ Done |
| **Phase 0.2** | **Dead Code Purge & Architecture Compliance Guard** | 1. Delete 22 verified dead-code files (~4,983 LOC: `planning-forecasting/_features/{budget,forecast,quality,risk,stakeholder,wbs}`, `LineItemFormRow`, `EditLineItemModal`, 4× `Asset*TableSection`, `EntityPeekDrawer`, `SignatoryTimeline`, 2 stray `.txt` files in `src/app/`). *(Note: `vendorApi.js` and `AddEditLineItemModal.jsx` were verified live with 13 and 1 callers respectively and preserved.)*<br>2. Create `src/__tests__/erpArchitectureGuard.test.js` with `VERIFIED_MODULES` registry + self-test. | `npm run build` (0 missing imports), `npx vitest run`, verify `erpArchitectureGuard.test.js` catches violations when tested. | None required (dead files with 0 callers; build-verified). | ✅ Done |

---

### Track 1 — Core A–C Hardening + Architecture C & B Rollout (5 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 1.1** | **`@/core` Upgrade for Arch A, B, C & Shared Primitives** *(Pure `@/core`)* | Fix `CrudFormModal`/`CrudForm`/`CrudFormCard`/`FormFieldRenderer`; build `CrudDetailModal`; build `WorkflowActionModal` & wire `requiresReason`/PDF/export/`visible`/`disabled`/`makerChecker` into `DetailsHeader` + `useCrudDetails`; upgrade `CrudListPage` & `CrudTabTable`; unify `VoucherLink`, `KpiStrip`/`AnalyticsDrawerStrip`, `handleFormError`, `erpMoney`, `todayDhaka()`, `ReportExplorerFrame`; normalize `UniversalSearchableDropdown` `onChange`. | Review `@/core` diff in isolation; full Vitest suite (new `@/core` tests + 88 HRM modules); spot-check 1 HRM Arch A & 1 HRM Arch B screen. | Light regression on 1 HRM list/detail screen + 1 report hub. | ✅ Done |
| **Phase 1.2** | **Arch C — All 9 ERP Report Hubs & Explorers** | Migrate `accounting-reports` (`explorer/*` + `general-ledger/[accountId]`), `inventory-reports` (3 explorers), and `planning-forecasting/analytics` (`ReportsView` + `AiView`) onto `ReportExplorerFrame` + `useQuery` + `erpHttp`. Lock all 9 Report Hubs into `erpArchitectureGuard`. | Verify `/catalogue/list/`, `/catalogue/utils/`, `/preview/`, PDF/Excel downloads, and drill-down explorer APIs. | Manual check of Accounting Reports (+ explorers/GL), Inventory Reports (+ 3 explorers), Planning Reports. | ✅ Done |
| **Phase 1.3** | **Arch B (Batch 1) — Signatory, Vendor & Project Masters** *(4 modules)* | `erp-signatory-layers`, `vendor-types`, `project-works`, `project-signatory` → Mode A `CrudFormModal` + `CrudDetailModal` + `RHFCompanyField`. | Verify `/utils/` & `/dropdown/` APIs, Create/Edit/View/Delete/History, zero `companyId` leaks. | Manual CRUD + quick-view + permission testing on all 4 screens. | ✅ Done |
| **Phase 1.4** | **Arch B (Batch 2) — Inventory & Sales Masters** *(6 modules)* | `batch`, `serial`, `adjustment-reason-accounts`, `customer-groups`, `payment-terms`, `write-offs` → `CrudListPage` + `CrudFormModal` + `WorkflowActionModal`. | Verify `MetadataBuilder` & System B `/lookups/` calls, Create/Edit/Delete, write-off workflow APIs. | Manual CRUD + validation testing on all 6 screens. | ✅ Done |
| **Phase 1.5** | **Arch B (Batch 3) — Accounting Masters & Cash/EFT** *(3 modules)* | `voucher-type-management`, `cash-management`, `electronic-banking` → `form.config.js` + `detail.config.js`, `CrudDetailModal`, `WorkflowActionModal`, `make*Column`. | Verify Journal CRUD, Cash restriction & KPI tiles, EFT generate/acknowledge/settle/reject APIs. | Manual CRUD + lifecycle testing on Voucher Types, Cash Management, Electronic Banking. | ✅ Done |

---

### Track 2 — Architecture A Rollout: Full Lifecycle CRUD (7 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 2.1** | **Arch A — Signatory Engine & Vendors** *(2 modules)* | `erp-signatory-engine`, `vendors` (pure RHF `VendorModal` + `DynamicAttributesFields` + `RHFCompanyField` + `CrudTabTable` tabs). | Verify Engine + Layers child CRUD; Vendor Create/Edit w/ dynamic attributes & capabilities, detail tabs. | Full E2E manual test of ERP Signatory Engine & Vendors. | ✅ Done |
| **Phase 2.2** | **Arch A — Asset Categories, Signatory & Requests** *(7 modules)* | `asset-category`, `asset-sub-category`, `asset-subcategory-signatory`, `all-asset-requests`, `my-asset-requests`, `all-asset-return-requests`, `my-asset-return-requests`. | Verify field requirements CRUD/history, signatory setup, self-service request/return & admin assign/remove APIs. | Manual test of all 7 Asset governance & request modules. | ✅ Done |
| **Phase 2.3** | **Arch A — Asset Core & Operational Logs** *(6 modules)* | `asset`, `asset-assignment`, `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan` (`RHFCompanyField`, `CrudTabTable`, `CrudDetailModal`, `KpiStrip`, `RHFTimePicker`). | Verify `/asset/${companyId}/list/`, dynamic fields, history modals, `asset/[id]` log tabs, nested meter/fuel creation. | Manual test of Assets, Assignments, Meter/Fuel/Work Logs & Maintenance Plans. | ✅ Done |
| **Phase 2.4** | **Arch A — Project Core Masters** *(3 modules)* | `project-types`, `work-type`, `project` (`CrudFormModal`, `CrudTabTable` for child sections, `AnalyticsDrawerStrip`, `RHFDropdown` `quickCreate`, `reportExport`). | Verify CRUD (`rowKey: 'project_code'`), inline Project Type create, Works child tab, BOQ link, bulk upload & exports. | Manual test of Project Types, Work Types, Projects (+ Works tab & bulk). | ✅ Done |
| **Phase 2.5** | **Arch A — Inventory Masters & Warehouses** *(6 modules)* | `unit-of-measurement`, `uom-conversion`, `item-category`, `item-sub-category`, `item` (5 `CrudTabTable`s), `warehouse-management` (`bin-locations` `CrudTabTable`). | Verify UOM/conversion, category tabs, Item CRUD/clone/bulk + 5 tabs, Warehouse dashboards + bins. | Manual test of all 6 Inventory master & warehouse screens. | ✅ Done |
| **Phase 2.6** | **Arch A — Procurement, Sales & Production Entities** *(7 modules)* | `terms-and-conditions`, `raised-requisitions-for-purchase`, `customers`, `intercompany`, `work-centers`, `routings`, `production-costing`. | Verify T&C, Raised Req, Customer 360 tabs + credit hold + bulk, Intercompany, Work Centers, Routings, Production Costing. | Manual test of all 7 Procurement/Sales/Production master modules. | ✅ Done |
| **Phase 2.7** | **Arch A — Planning Standalone Entities** *(3 modules)* | Migrate shared `planningApi` to `erpHttp`; refactor `calendars` (decompose 829L `[id]`), `projects` (list), `resources/[id]` (3 `CrudTabTable`s). | Verify Calendars CRUD + weekly/holidays/shifts, Projects list (`project_code`), Resource detail tabs via `erpHttp`. | Manual test of Planning Calendars, Projects Explorer list, Resource Profile detail. | ✅ Done |

---

### Track 3 — Architecture F: Company-Singleton Configuration (2 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 3.1** | **Build Arch F Core Engine (`CrudConfigPage`)** *(Pure `@/core`)* | Build & unit-test `src/core/components/config/CrudConfigPage.jsx` (RHF + Zod + TanStack Query + `useCompanySolver` + View/Edit + 404 init + `-1` sentinel + audit history + `extraTabs`). | Review `CrudConfigPage` API & Vitest suite. | None (pure core engine). | ✅ Done |
| **Phase 3.2** | **Arch F Rollout — All 5 ERP Config Modules** *(5 modules)* | `sales-configuration`, `production-configuration`, `procurement-accounting-config`, `payroll-accounting-config`, prep `accounting-configuration` config panels. Retire legacy `CompanyConfigPage.jsx`. | Verify load/404-init/edit/save/cancel/`-1` sentinel/history & payroll component mapping APIs. | Full manual test of all 4 standalone config pages. | ✅ Done |

---

### Track 4 — Architecture G: Hierarchical Tree & Grouped Lists (2 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 4.1** | **Build Arch G Core Engine (`useLazyTree` + `CrudTreeListPage`)** *(Pure `@/core`)* | Build & unit-test `src/core/components/tree/` (`useLazyTree`, `CrudTreeTable`, `CrudGroupedTable`, `CrudListPage` `viewMode='tree'\|'grouped'`). | Review tree hook & view engine tests. | None (pure core engine). | ✅ Done |
| **Phase 4.2** | **Arch G Rollout — All 4 ERP Hierarchy Modules** *(4 modules)* | `chart-of-accounts` (Tree/Flat + RHF/Zod `AccountModal`), `work-breakdown` (+ shared `useLazyTree` in picker), `budget-items` grouped list, `structure/HierarchyTab`. | Verify COA lazy tree/flat toggle (`company_uuid`), WBS lazy expand/CRUD/bulk, Budget Items grouped subtotals, Portfolio tree. | Full manual test of COA, WBS, Budget Items list, Portfolio Hierarchy tree. | ✅ Done |

---

### Track 5 — Architecture D: Multi-Line Commercial & Financial Documents (10 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 5.0** | **Build Arch D Core Engine (`src/core/components/document/`)** *(Pure `@/core`)* | Build & unit-test `RHFLineItemsGrid`, `DocumentTotalsCard`, `CrudDocumentLinesSection` (`modal` + `inline`), `AccountingTraceCard` (`VoucherLink` + `GLPreviewPanel`), `DocumentAttachmentsSection`. | Review Arch D core engine + full Vitest suite (`erpMoney`, grid, totals, inline/modal lines). | None (pure core engine). | ✅ Done |
| **Phase 5.1** | **Arch D (Wave 1) — Inventory Receiving & Issue Docs** *(5 modules)* | `opening-stock`, `manage-meterials-received` (GRN), `qc-inspection`, `debit-note`, `material-issue`. | Verify Opening Stock, PO/General GRN, QC inline + Debit Note, Material Issue, draft bulk-submit, reverse, PDF, vouchers. | Full manual E2E of Inventory Receiving → QC → Debit Note → Issue → Opening Stock. | ✅ Done |
| **Phase 5.2** | **Arch D (Wave 2) — Inventory Adjustments/Transfers & Requisition Suite** *(5 modules)* | `stock-adjustment`, `physical-count`, `stock-transfer`, `requisition-list`, `approved-requisitions`, `requisition-details/[id]`. | Verify Stock Adj/Count/Transfer lines & reverse; Requisition create/edit/BOQ line add/qty adjustment/raise-for-PO/signatory. | Full manual E2E of Adjustments, Counts, Transfers & Requisition suite. | ✅ Done |
| **Phase 5.3** | **Arch D (Wave 3) — Accounting Financial Documents** *(3 modules)* | `voucher-management` + `voucher-details/[entryId]`, `payment-management/[paymentId]`, `receipt-management/[receiptId]` (all on `CrudDetailsPage` + real RHF/Zod + `WorkflowActionModal`). | Verify double-entry Voucher inline lines/attachments/post/reverse/revise, Payment allocations/maker-checker/signatory, Receipt allocations/post/reverse. | Full manual E2E of Vouchers, Payments & Receipts (list + details + allocations). | ✅ Done |
| **Phase 5.4** | **Arch D (Wave 4) — Procurement Sourcing & Purchase Order** *(4 modules)* | `request-for-quotation`, `supplier-quotation`, `comparative-statement`, `purchase-order` (`CrudDocumentLinesSection` inline mode + unified PO modal on `RHFLineItemsGrid` + `erpMoney`). | Verify RFQ capable-vendors + inline lines, SQ pricing, CS comparison + award, PO create/edit/inline lines/shop bills/adjustments/PDF/Excel. | Full manual E2E of RFQ → SQ → CS → Purchase Order. | ✅ Done |
| **Phase 5.5** | **Arch D (Wave 5) — Procurement AP & Project BOQ / Budget** *(4 suites / 6 routes)* | `vendor-bill/[billId]`, `vendor-adjustment/[adjustmentId]`, `boq-management`/`boq-items`, `budget-management`/`budget-items`. | Verify Vendor Bill 3-way match/PPV/hold, Vendor Adjustment suggest/post, BOQ hierarchy/items, Budget versions/consumption/revise/signatory. | Full manual E2E of Vendor Bills, Vendor Adjustments, BOQ & Budgeting. | ✅ Done |
| **Phase 5.6** | **Arch D (Wave 6) — Sales O2C Core Documents** *(4 modules)* | `price-lists`, `quotations`, `sales-orders`, `deliveries` (colocated `form.config.js`, `RHFLineItemsGrid`, `erpMoney`, `todayDhaka()`, declarative actions). | Verify Price List versions, Quotation→SO conversion, SO credit override/advance link, Delivery dispatch/POD upload. | Full manual E2E of Price Lists, Quotations, Sales Orders, Deliveries. | ✅ Done |
| **Phase 5.7** | **Arch D (Wave 7) — Sales Invoicing, Returns & Notes** *(4 modules)* | `sales-invoices`, `sales-returns`, `credit-notes`, `debit-notes` (retire `SalesDocumentModal`, `SalesLinesEditor`, `NoteDetail`, `DocumentParts`). | Verify Direct & Delivery Invoices + service periods, Returns, Credit/Debit Notes, PDF preview, clickable `VoucherLink`s. | Full manual E2E of Sales Invoices, Sales Returns, Credit Notes, Debit Notes. | ✅ Done |
| **Phase 5.8** | **Arch D (Wave 8) — Production Manufacturing Documents** *(4 modules)* | `bom`, `production-orders`, `production-execution` (`receipts/[id]`), `overhead-true-up` (colocated `form.config.js`, `RHFLineItemsGrid`, `todayDhaka()`, `VoucherLink`). | Verify BOM versions/costing, Production Order 7 tabs/issue/log/receive/Job Card PDF, Receipt QC, Overhead True-Up. | Full manual E2E of BOM, Production Orders, Production Receipts, Overhead True-Up. | ✅ Done |
| **Phase 5.9** | **Arch D (Wave 9) — Planning Construction Documents** *(8 `[id]` routes)* | `contracts/[id]`, `vo/[id]`, `ipc/[id]`, `ra/[id]`, `revrec/[id]`, `packages/[id]`, `daily-progress/[id]`, `wip-relief/[id]` (+ `measurements`). | Verify all 8 Construction `[id]` routes load via `erpHttp`, line CRUD, GL preview + certify/post/signatory actions. | Full manual E2E of all 8 Construction document detail screens. | ✅ Done |

---

### Track 6 — Architecture E: Multi-Tab & Hierarchical Workspace Hubs (6 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 6.0** | **Build Arch E Core Engine (`CrudWorkspaceHub` + `useWorkspaceScope`)** *(Pure `@/core`)* | Build & unit-test `src/core/components/workspace/` (`CrudWorkspaceHub`, `useWorkspaceScope()`, 1- & 2-level `?tab=&sub_tab=` URL sync, combined multi-feature RBAC). | Review `CrudWorkspaceHub` & Vitest suite. | None (pure core engine). | ✅ Done |
| **Phase 6.1** | **Arch E (Wave 1) — Accounting Operational Hubs** *(3 hubs / 10 tabs)* | `bank-management`, `bank-reconciliation`, `cheque-management` (convert all 13 remaining non-RHF modals to RHF/Zod + `CrudWorkspaceHub`). | Verify Banks/Accounts/Branches, Manual Recon/Statements/Recons, Cheque Register/PDC/Books/Slips/Print PDFs. | Full manual E2E of Bank Management, Bank Reconciliation, Cheque Management. | ✅ Done |
| **Phase 6.2** | **Arch E (Wave 2) — Accounting Configuration Mega-Hub** *(12 steps / 9.2k LOC)* | `accounting/accounting-configuration` (`CrudWorkspaceHub` hosting 8 Arch B + 2 Arch F steps, 6 raw `fetch()` APIs → `erpHttp`, 11 raw modals → RHF/Zod). | Verify all 10 in-hub steps (Currency, Config, FX, Fiscal Year/Period, Cost Center, Sub-Ledger, Subsidiary Entity, Tax Code, Module GL) + `statistics`. | Full manual E2E of Accounting Configuration (all steps). | ✅ Done |
| **Phase 6.3** | **Arch E (Wave 3) — Inventory, Sales & Production Hubs** *(7 hubs)* | `stock-management` (split 1,477L `StockAnalyticsTab`), `gl-reconciliation`, `qc-inspection`/`stock-adjustment` hubs, `receivables`, `revenue`, `production-execution`. | Verify Stock Balance/Ledger/Analytics, GL Recon, Receivables Ageing/Dunning/Statement, Revenue Runs/Schedules/Ledger, Production Execution tabs. | Full manual E2E of Stock Management, GL Reconciliation, Receivables, Revenue, Production Execution. | ✅ Done |
| **Phase 6.4** | **Arch E (Wave 4) — Planning Structure, Resources & Construction Hubs** *(3 hubs)* | `structure` (5 tabs), `resources` (5 tabs), `construction` (2-level 7→16 leaf tabs); delete **16 `*Filters.jsx` clones**, 4 intermediate wrappers, and 4 split modals; unify Material & WorkOrder Create/Edit modals. | Verify `?tab=&sub_tab=` navigation & RBAC across all 5 construction feature keys + structure & resources APIs. | Full manual E2E of Planning Structure, Resources, Construction & WIP hub tabs. | ✅ Done |
| **Phase 6.5** | **Arch E (Wave 5) — Planning 11-Tab Project Workspace & Nested Details** *(1 mega-hub + 10 `[id]` routes)* | `planning-forecasting/projects/[code]` (11→32 tabs on `CrudWorkspaceHub`) + 10 nested `[id]`/`[responseId]` routes on `CrudDetailsPage`; fix `planningRoutes.js`; deduplicate `BaselineModal`. | Verify `?project=<code>` `MetadataBuilder` APIs across all 11 tabs + all 10 nested detail routes + `EntityLink` routing. | Full manual E2E of Project Workspace (`projects/[code]`) tabs & nested detail pages. | ✅ Done |

---

### Track 7 — Architecture H: Specialized Workbenches + Final Legacy Retirement (3 Phases)

| Phase | Scope | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **Phase 7.1** | **Build Arch H Core Engine (`CrudWorkbenchPage`) + Sales & Requisition Workbenches** *(3 workbenches)* | Build & unit-test `CrudWorkbenchPage`. Migrate `collections` (decompose 1,337L monolith), `requisition-summarizer`, `daily-site-requisitions`. | Verify AR allocation/auto-match/certificate/write-off APIs, Daily Site inline edit, AI Summarizer polling & Export Studio. | Full manual E2E of Collections, Daily Site Requisitions, Requisition Summarizer. | ✅ Done |
| **Phase 7.2** | **Arch H — Planning, Production & Accounting Visual Workbenches** *(5 workbenches)* | `planning-forecasting/cockpit`, `projects/[code]` canvases (`GanttChart`, `KanbanBoard`, `DependencyNetwork`, `PowerInterestGrid`, `ai-insights`), `resources` Optimiser/Allocation, `mrp/[id]`, `cheque-management/PrintTemplatesTab`, `gl-reconciliation` `VarianceWaterfall`. | Verify Gantt/Kanban/DAG/AI/Cockpit, MRP shortage→requisition, Cheque calibrator save/test-print, GL Waterfall routing. | Full manual E2E of Cockpit, Gantt/DAG, Kanban, AI Insights, MRP, Cheque Print Templates, GL Waterfall. | ✅ Done |
| **Phase 7.3** | **Platform Admin Cleanup, Legacy Retirement & Final Sign-Off** | Standardize `permissions`, `settings`, `notifications`, `profile`, and `(other)/auth` (6 auth flows migrated from `yup` + `TextFormInput` to Zod + `RHFTextInput` + `authApi`; keep permission redirect stubs). Delete 14 zero-caller legacy files. Lock 100% of ERP + platform surfaces into `erpArchitectureGuard.test.js`, sync `guides/MODULE_REFACTORING_GUIDE.md`, pass full-repo Vitest + `npx tsc --noEmit` + `npm run build`. | Zero legacy imports across ERP & platform surfaces, full `npx vitest run`, `npx tsc --noEmit`, `npm run build`. | Final SQA cross-menu smoke sign-off (Permissions/Settings/Notifications/Auth + E2E P2P, O2C, Inventory, Accounting & Planning flows). | ✅ Done |
