# ERP Architecture-Wise Refactoring Master Plan (Single Source of Truth)

> **STATUS:** Approved Authoritative Blueprint (Supersedes the previous menu-by-menu PR 1A–6C plan)  
> **COMPANION GUIDES:**
> - [ERP_REFACTORING_PHASED_ROADMAP.md](./ERP_REFACTORING_PHASED_ROADMAP.md) — **37 bite-sized, architecture-wise phases across 8 tracks (Developer API check + SQA handoff per phase).**
> - [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md) — Core `@/core` standards established during HRM refactoring.
> - [ERP_MODULE_REFACTORING_PLAYBOOK.md](./ERP_MODULE_REFACTORING_PLAYBOOK.md) — Backend lookup protocols (`MetadataBuilder` & System B `/lookups/`) and ERP contract recipes.

---

## 1. Architectural Mandate: Single Source of Truth

Every HRM and ERP screen in this portal must belong to **one of 8 concrete `@/core` architectures (A–H)** — never an ad-hoc page shell or paper-only archetype label. When a layout, table, form, modal, workflow action, line-items editor, tab hub, config form, or tree behavior needs changing, it is changed **once in `@/core`** and every module inherits it automatically.

```mermaid
flowchart TD
    M["Any ERP or HRM Module"] --> Q1{"Analytics Report Catalogue\nor Drill-Down Explorer?"}
    Q1 -->|Yes| C["Arch C: Report Hub\nReportHubPage + ReportExplorerFrame\n(Existing, Hardened)"]
    Q1 -->|No| Q2{"1-Record-Per-Company\nSettings / GL Mapping?"}
    Q2 -->|Yes| F["Arch F: Singleton Config\nCrudConfigPage (RHF + Zod + Query)\n(NEW @/core Engine)"]
    Q2 -->|No| Q3{"Top-Level Multi-Tab or\nNested Workspace Hub?"}
    Q3 -->|Yes| E["Arch E: Workspace Hub\nCrudWorkspaceHub + useWorkspaceScope\n(NEW @/core Engine)"]
    Q3 -->|No| Q4{"Irreducible Visual Canvas?\n(Gantt, Kanban, Allocator,\nSummarizer, Calibrator)"}
    Q4 -->|Yes| H["Arch H: Interactive Workbench\nCrudWorkbenchPage Shell +\nStrict RHF/Query Interior\n(NEW @/core Engine)"]
    Q4 -->|No| Q5{"Lazy Tree Hierarchy or\nGrouped Subtotal List?"}
    Q5 -->|Yes| G["Arch G: Tree / Grouped List\nCrudTreeListPage + useLazyTree\n(NEW @/core Engine)"]
    Q5 -->|No| Q6{"Header + Line-Items Grid,\nFinancial Math, or Voucher?"}
    Q6 -->|Yes| D["Arch D: Multi-Line Document\nRHFLineItemsGrid + DocumentTotalsCard +\nCrudDocumentLinesSection + WorkflowActionModal\n(NEW @/core Engine)"]
    Q6 -->|No| Q7{"Needs Dedicated Detail Route\nor Lifecycle / Child Tabs?"}
    Q7 -->|Yes| A["Arch A: Full Lifecycle CRUD\nCrudListPage + CrudDetailsPage +\nCrudTabTable + 3-Config\n(Existing, Hardened)"]
    Q7 -->|No| B["Arch B: Master Data / Lookup\nCrudListPage (isNavigation=false) +\nCrudFormModal + CrudDetailModal\n(Existing, Fixed)"]
```

---

## 2. The 8 Concrete `@/core` Architectures (A–H)

| Arch | Name | Concrete `@/core` Engine | ERP Footprint | Single Source of Truth Guarantee |
|---|---|---|---|---|
| **A** | **Full Lifecycle CRUD** | `CrudListPage` + `CrudDetailsPage` + `CrudTabTable` + `CrudSubTable` + `CrudFormModal`/`CrudModal` | ~30 modules | Change listing, details, signatory, workflow actions, or audit once → all Arch A modules inherit |
| **B** | **Master Data / Quick-View CRUD** | `CrudListPage (isNavigation=false)` + **`CrudFormModal`** + **`CrudDetailModal`** | ~13 standalone + ~20 hub leaf tabs | Zero custom modal JSX for simple masters; 3 declarative configs (`module`, `form`, `detail`) drive list, create, edit & view |
| **C** | **Report Hub & Interactive Explorer** | `ReportHubPage` + **`ReportExplorerFrame`** + `createReportApi` | 9 hubs | Unified catalogue, filters, preview, PDF/Excel & interactive drill-down shell |
| **D** | **Multi-Line Commercial / Financial Document** | **`RHFLineItemsGrid`** + **`DocumentTotalsCard`** + **`CrudDocumentLinesSection`** (`modal` + `inline`) + **`WorkflowActionModal`** + **`AccountingTraceCard`** + **`DocumentAttachmentsSection`** | ~39 document modules | One line-item editor, one inline detail grid, one fixed-point waterfall (`erpMoney`), one reason/date workflow modal, one unified `VoucherLink` & PDF action across P2P, O2C, Inventory, BOQ/Budget, Production, Accounting & Construction |
| **E** | **Multi-Tab & Hierarchical Workspace Hub** | **`CrudWorkspaceHub`** + **`useWorkspaceScope()`** + 1/2-level `CrudTabs` | 14 hubs (~60 leaf tabs) | One hub shell for multi-feature RBAC, shared company/project scope bar, and `?tab=&sub_tab=` URL sync — zero prop drilling, zero React tab remount bugs |
| **F** | **Company-Singleton Configuration** | **`CrudConfigPage`** (RHF + Zod + TanStack Query + `useCompanySolver`) | 5 ERP modules | One declarative View/Edit settings engine with 404 init state, `-1` sentinel warning, audit history & optional mapping tabs |
| **G** | **Hierarchical Tree & Grouped List** | **`CrudTreeListPage`** / `CrudListPage (viewMode='tree'\|'grouped')` + **`useLazyTree`** | 4 hierarchy modules | Reuses 100% of `CrudListPage` chrome (guards, filters, actions, bulk, modals) while swapping only the body for lazy Tree or Grouped subtotals |
| **H** | **Specialized Interactive Workbench** | **`CrudWorkbenchPage`** (strict perimeter + `useQuery` + `CrudModal`/RHF/Zod interior) | ~8 visual canvases | Standardized perimeter, RBAC, company scope, filters, KPIs, and modals; only the irreducible domain visual canvas (`GanttChart`, `KanbanBoard`, `DependencyNetwork`, `ChequePreview`, `CollectionsAllocator`, `SummaryForge`, `MrpShortageGrid`, `PortfolioCard`) is custom |

---

## 3. Core Engine Design Specifications

### 3.1 Hardening Existing `@/core` Primitives (Track 1 / Phase 1.1)
- **`FormFieldRenderer` & `CrudFormModal`:** Support `formConfig.sections`, fix `RHFDatePicker` `min`/`max` bug, forward ERP dropdown overrides (`protocol`, `lookupFn`, `dependencies`, `apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey`, `companyParamKey`, `extraParams`, `initialOption`, `onOptionResolved`, `quickCreate`), emit `subAnchor(guideId, 'field.<name>')`, pass `(val, form)` to `onChange`, add `initializedKeyRef` reset guard, add `RHFSearchableCheckboxList` & `FormSection`.
- **`CrudDetailModal`:** Declarative quick-view modal built on `AppModal` + `DetailsGrid` + `detail.config.js`.
- **`WorkflowActionModal` + `DetailsHeader` + `useCrudDetails`:** Honor `requiresReason: true` and declarative `promptFields` (textarea/date/select/text) natively in `DetailsHeader`; auto-wire `export`/`excel_export`/`openDocumentPdf`; add `visible`/`disabled`/`feature`/`makerChecker` support in `resolveAction.js`; fix `headerExtra` context (`editModal`, `openEdit`, `handlers`, `id`).
- **`CrudListPage` & `CrudTabTable`:** Add `createOptions`, `bulkSubmit`, `reportExport`, `statsStrip`; fix `bulkDisabled` on `requireCompany: false` & mobile filter clear; pass `form` to `applyServerErrors` in `CrudTabTable` and support `formConfig`/`detailConfig`/`selectable`/`bulkActions`.
- **Shared Core Utilities & UI:** Unified **`VoucherLink`** (retiring all 3 forks), **`KpiStrip` / `AnalyticsDrawerStrip`**, **`handleFormError(err, form, fallback)`**, **`erpMoney`** (BigInt fixed-point decimal math), **`todayDhaka()`**, **`ReportExplorerFrame`**, normalized `UniversalSearchableDropdown` `onChange`.

### 3.2 New ERP `@/core` Engines (Tracks 3–7)
- **Arch F (`src/core/components/config/CrudConfigPage.jsx`):** Declarative company-singleton settings on RHF + Zod + TanStack Query + `useCompanySolver` (supersedes legacy `CompanyConfigPage.jsx`).
- **Arch G (`src/core/components/tree/`):** `useLazyTree` + `CrudTreeListPage` / `CrudListPage` `viewMode='tree' | 'grouped'`.
- **Arch D (`src/core/components/document/`):** `RHFLineItemsGrid` (editable + pick-lines mode + row-indexed errors), `DocumentTotalsCard` (waterfall + Dr/Cr check), `CrudDocumentLinesSection` (`modal` + `inline`), `AccountingTraceCard` (`VoucherLink` + `GLPreviewPanel`), `DocumentAttachmentsSection`.
- **Arch E (`src/core/components/workspace/`):** `CrudWorkspaceHub` + `useWorkspaceScope()` + 1- & 2-level URL-synced `CrudTabs` with combined multi-feature RBAC.
- **Arch H (`src/core/components/workbench/CrudWorkbenchPage.jsx`):** Standardized workbench shell enforcing `erpHttp` + TanStack Query + `CrudModal`/RHF/Zod interior.

---

## 4. Complete Module-to-Architecture Classification Matrix (All 11 ERP Menus)

| Architecture | Assigned ERP Modules |
|---|---|
| **Arch A — Full Lifecycle CRUD (~30)** | `erp-signatory`: `erp-signatory-engine` • `vendor-management`: `vendors` • `asset-management`: all 13 modules (`asset-category`, `asset-sub-category`, `asset-subcategory-signatory`, `asset`, `asset-assignment`, `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan`, `all-asset-requests`, `my-asset-requests`, `all-asset-return-requests`, `my-asset-return-requests`) • `project-management`: `project-types`, `work-type`, `project` • `inventory-management`: `unit-of-measurement`, `uom-conversion`, `item-category`, `item-sub-category`, `item`, `warehouse-management` • `procurement-management`: `terms-and-conditions`, `raised-requisitions-for-purchase` • `sales-management`: `customers`, `intercompany` • `production-management`: `work-centers`, `routings`, `production-costing` • `planning-forecasting`: `calendars`, `projects` (list), `resources/[id]` |
| **Arch B — Master Data / Quick View (~13 + ~20 hub tabs)** | `erp-signatory`: `erp-signatory-layers` • `vendor-management`: `vendor-types` • `project-management`: `project-works`, `project-signatory` • `inventory-management`: `batch`, `serial`, `adjustment-reason-accounts` • `sales-management`: `customer-groups`, `payment-terms`, `write-offs` • `accounting`: `voucher-type-management`, `cash-management`, `electronic-banking` • *(Plus ~20 master leaf tabs inside Arch E hubs)* |
| **Arch C — Report Hubs (9)** | `project-reports`, `project-financial-reports`, `requisition-reports`, `procurement-reports`, `sales-reports`, `production-reports`, `accounting-reports` (+ explorer/GL), `inventory-reports` (+ 3 explorers), `planning-forecasting/analytics` (`ReportsView` + `AiView`) |
| **Arch D — Multi-Line Documents (~39)** | **Inventory (8):** `opening-stock`, `manage-meterials-received`, `qc-inspection`, `debit-note`, `material-issue`, `stock-adjustment`, `physical-count`, `stock-transfer` • **Requisition (2):** `requisition-list`/`approved-requisitions` + `requisition-details/[id]` • **Accounting (3):** `voucher-management`/`voucher-details/[entryId]`, `payment-management/[paymentId]`, `receipt-management/[receiptId]` • **Procurement (6):** `request-for-quotation`, `supplier-quotation`, `comparative-statement`, `purchase-order`, `vendor-bill/[billId]`, `vendor-adjustment/[adjustmentId]` • **Project (2 suites):** `boq-management`/`boq-items`, `budget-management`/`budget-items` • **Sales (8):** `price-lists`, `quotations`, `sales-orders`, `deliveries`, `sales-invoices`, `sales-returns`, `credit-notes`, `debit-notes` • **Production (4):** `bom`, `production-orders`, `production-execution` (`receipts/[id]`), `overhead-true-up` • **Planning Construction (8 `[id]` docs):** `contracts`, `measurements`, `ipc`, `ra`, `revrec`, `vo`, `packages`/`work_orders`/`material`, `daily-progress`, `wip-relief` |
| **Arch E — Workspace Hubs (14)** | **Accounting (4):** `bank-management`, `bank-reconciliation`, `cheque-management`, `accounting-configuration` • **Inventory (4):** `stock-management`, `gl-reconciliation`, `qc-inspection` hub, `stock-adjustment` hub • **Sales (2):** `receivables`, `revenue` • **Production (1):** `production-execution` hub • **Planning (4):** `structure`, `resources`, `construction` (2-level), `projects/[code]` (11-tab workspace) |
| **Arch F — Singleton Configs (5)** | `sales-configuration`, `production-configuration`, `procurement-accounting-config`, `payroll-accounting-config`, `accounting-configuration` (`AccountingConfig` & `ModuleGL` steps) |
| **Arch G — Tree / Grouped Lists (4)** | `chart-of-accounts`, `work-breakdown`, `budget-items` grouped list, `planning-forecasting/structure` (`HierarchyTab`) |
| **Arch H — Visual Workbenches (~8)** | `collections` (AR Allocator), `requisition-summarizer` + `daily-site-requisitions` (`SummaryForge`), `mrp/[id]`, `cheque-management/PrintTemplatesTab` (`ChequePreview`), `planning-forecasting/cockpit`, `projects/[code]` visual tabs (`GanttChart`, `KanbanBoard`, `DependencyNetwork`, `PowerInterestGrid`, `ai-insights`), `resources` Optimiser/Allocation, `gl-reconciliation` `VarianceWaterfall` |

---

## 5. Automated Anti-Shortcut Compliance Gate (`src/__tests__/erpArchitectureGuard.test.js`)

Every completed phase adds its modules to `VERIFIED_MODULES` in `erpArchitectureGuard.test.js`, enforcing:
1. Zero `companyId={crud.company}` / `company={crud.company}` / `defaultCompany={crud.company}` leaks and zero `BoundEditModal` inside `useMemo`.
2. Zero raw `<Modal>` (`react-bootstrap`) or raw `<AppModal>` form wrappers in verified modules.
3. Zero test-only/uncalled Zod schemas (`config/form.config.js` schemas must be referenced by runtime forms/modals).
4. Zero bypassed core engines (`CrudDetailsPage` + `detail.config.js` on Arch A/D `[id]` routes, `CrudWorkspaceHub` on Arch E hubs, `CrudConfigPage` on Arch F, zero inline `component: () =>` tab factories).
5. Zero raw `fetch(` in ERP APIs, zero raw `@hookform/resolvers/zod` imports, zero swapped `applyServerErrors(form, err)`, zero UTC `new Date().toISOString().slice(0, 10)`, zero `<SignatoryApprovalButton />`, and zero `// TEMP` RBAC bypasses.

---

## Appendix A: Authoritative Backend Contract Specs (`TCL-NEXORA-ERP-API`, branch `sifat_erp`)

Always verify exact `MetadataBuilder` flags, parent params, row keys, and intentional spellings before refactoring any module:

| ERP Menu(s) | Ground-Truth Backend Contract File | Intentional Spellings / Quirks to Preserve |
|---|---|---|
| Core Builder Reference | `system_manager/utils/metadata_builder.py`, `pagination_utils.py` | 0-flag `/utils/` returns `200 {}`; missing required scope returns `400` |
| Inventory Management | `tests/inventory_management_test/test_utils_metadata.py` (+ `grn/lookup_views.py`, `material_issue/lookup_views.py`) | Route `manage-meterials-received`; `po_lines` (`add_value`); `requisitions_general`; `batch` `item_search` |
| Asset Management | `tests/asset_management_test/test_utils_metadata.py` | `asset-maintainance-plan`; path-scoped `/asset/${companyId}/list/`; `approval-level` returns `pk` |
| Procurement Management | `tests/procurement_management/test_utils_metadata.py` (+ `vendor_bill/views/lookup_views.py`, `vendor_advance/views/vendor_advance_views.py`) | `comparision-cs`; `procurement-accounting-config` `id: "-1"` sentinel; `requisition_lines` (`add_value`) |
| Accounting | `tests/accounting_tests_cases/test_utils_metadata.py` (+ `payment_management/views/lookup_views.py`, `intercompany/views.py`) | `accouting_configuration_info`; `accounting_condigurations`; `cheque_leafs`; `coa_entity_type` required; `statistics` `403` guard; `payroll-accounting-config` `id: "-1"` sentinel |
| Project & Planning | `tests/project_management/planning_and_forecasting/test_utils_metadata.py` (+ `construction_contract/lookup_views.py`) | `?project=<code>` scoping; `contract_typer_choice`; `capacity/utils/?project=CODE` returns `{ company_id }`; `boq_budget_latest_version_pk` |
| Requisition Management | `tests/requisition_management/test_utils_metadata.py`, `requisition_management/pagination.py` | Nested `pagination` envelope; `cost_center` & `requisitions` require `project_code` |
| ERP Signatory | `system_manager/signatory_layer/{erp_signatory_engine,erp_signatory_layer}/utils.py` | Composite `ct:<id>` / `tt:<id>:<taskTypeId>` keys |
| Sales, Production, Customers, Vendors | `sales/*/views.py`, `production/*/views.py`, `customer_management/views/customer_views.py`, `supplier_management/views/*.py` | System B bundled `/lookups/?company=<uuid>` (`{ data }`) & `/dropdown/` |
