# Enterprise Module Refactoring Master Guide (Single Source of Truth)

> **MANDATE:** This document is the **sole authoritative reference** for refactoring any ERP / HRM module into the modern declarative architecture. 
> Every developer and AI coding agent must follow only this file when modernizing modules.
> **RULE ON GLOBAL SETUP:** If any refactoring task alters, extends, or updates any global setup (e.g. `@/core`, `featuresRegistry.js`, `dropdownRegistry.js`, `httpClient.js`, shared constants, or testing kits), **this document MUST be updated in the exact same changeset**.

---

## Table of Contents
1. [Architectural Vision & The "Lego-Brick" Standard](#1-architectural-vision--the-lego-brick-standard)
2. [Module Archetypes & Directory Conventions](#2-module-archetypes--directory-conventions)
3. [Global Setup Architecture & Living Catalog](#3-global-setup-architecture--living-catalog)
4. [Global Setup Synchronization & Evolution Protocol](#4-global-setup-synchronization--evolution-protocol)
5. [The `@/core` React Hook Form (RHF) Input Suite](#5-the-core-react-hook-form-rhf-input-suite)
6. [The 3-Config Standard Specification](#6-the-3-config-standard-specification)
7. [The 8-Step Refactoring Implementation Playbook](#7-the-8-step-refactoring-implementation-playbook)
8. [Universal Engines (Listing, Details, Sub-Tables, Tabs, Tab Sub-Modules, Enterprise Bulk Upload)](#8-universal-engines-listing-details-sub-tables-tabs)
9. [Strict Safety & Contract Integrity Rules](#9-strict-safety--contract-integrity-rules)
10. [Automated Contract Testing Suite (`__tests__/`)](#10-automated-contract-testing-suite-__tests__)
11. [Pre-Commit Sign-Off Checklist](#11-pre-commit-sign-off-checklist)

---

## 1. Architectural Vision & The "Lego-Brick" Standard

### The Problem
Legacy modules in this ERP application suffered from severe boilerplate creep:
* **1,500 – 2,500 lines per module** of manual `useState`, inline modals, ad-hoc tables, and repetitive filter markup.
* **Fragile fallbacks:** Guessing ladders (`record?.name || record?.title || record?.label || '—'`) masking backend bugs.
* **Redundant API files:** Disjointed endpoint definitions lacking consistent query param resolution.

### The Modern Target State
* **Under 60–120 lines total** across standard module files.
* **Single Master Source of Truth (`@/core`):** All containers, UI primitives, hooks, formatters, and form inputs are imported directly from `@/core`.
* **Zero Boilerplate Forms:** Standard forms are powered 100% declaratively by `config/form.config.js` via `CrudFormModal` (zero modal JSX files needed).
* **Strict Safety Contracts:** Strict validation using Zod, zero arbitrary fallbacks, dynamic backend toast messaging, and exact backend permission flag respect.

---

## 2. Module Archetypes & Directory Conventions

Every ERP and HRM module falls into one of **8 standardized architectural archetypes (A–H)**, each backed by a first-class engine in `@/core` and locked in `src/__tests__/erpArchitectureGuard.test.js`:

| Arch | Archetype Name | Primary `@/core` Engine(s) | When to Use |
|---|---|---|---|
| **A** | **Full Lifecycle CRUD** | `CrudListPage`, `useCrudList`, `CrudDetailsPage`, `useCrudDetails` | Entities with dedicated `[id]` detail pages, state machines, signatory chains, or sub-tables |
| **B** | **Master Data / Quick-Modal CRUD** | `CrudListPage` (`isNavigation={false}`), `CrudFormModal`, `CrudDetailModal` | Compact lookup/master tables & workflow queues managed via declarative `formConfig` / `detailConfig` modals |
| **C** | **Report Hub & Explorer** | `ReportHubPage`, `ReportExplorerFrame`, `defineReportConfig`, `createReportApi` | Backend section-spec report hubs and interactive drill-down explorers |
| **D** | **Multi-Line Commercial & Financial Document** | `RHFLineItemsGrid`, `CrudDocumentLinesSection`, `DocumentTotalsCard`, `AccountingTraceCard`, `GLPreviewPanel`, `DocumentAttachmentsSection` | Vouchers, POs, Bills, GRNs, Invoices, Quotations, BOQ/Budgets, BOMs, Production Orders, Construction Contracts/IPCs/RAs |
| **E** | **Multi-Tab & Hierarchical Workspace Hub** | `CrudWorkspaceHub`, `useWorkspaceScope`, `CrudTabs`, `CrudTabTable` | Multi-feature tabbed hubs (`?tab=` and 2-level `?tab=&sub_tab=`) sharing company/project scope & combined RBAC |
| **F** | **Company-Singleton Configuration** | `CrudConfigPage`, `useCrudConfig` | Per-company singleton settings/GL-mapping pages (with automatic `-1` unconfigured sentinel handling) |
| **G** | **Hierarchical Tree & Grouped List** | `CrudTreeListPage`, `CrudTreeTable`, `CrudGroupedTable`, `useLazyTree`, `CrudListPage` (`viewMode="tree"\|"grouped"`) | Parent-child lazy-loaded hierarchies (COA, WBS, Portfolio Hierarchy) and grouped section listings |
| **H** | **Specialized Interactive Workbench** | `CrudWorkbenchPage`, `useWorkbenchScope`, `WorkflowActionModal`, `KpiStrip` | Domain-specialized interactive canvases, allocation workbenches, cockpits, summarizers, and visual editors |

### Archetype A: Full Workflow / Lifecycle Module (with Dedicated Details Page)
Used for business entities with state machines, approval cycles, sub-tables, and multi-tab layouts (e.g., *Resignations, Terminations, Salary Increment Management, Company Appraisal Settings, Salary Advances*).
* **Row Click Behavior:** Navigates to `/category/module-name/[id]`
* **Directory Structure:**
```text
src/app/(admin)/<category>/<module-name>/
├── config/
│   ├── module.config.js                 # Endpoints, permissions, filterKeys, actions
│   ├── detail.config.js                 # Details header, summary stats, grid sections
│   └── form.config.js                   # Zod schema & sections (or Lean schema-only for Mode B)
├── modals/                              # (Optional) Only if custom layout/live calculations needed (Mode B)
│   ├── Create<Name>Modal.jsx            # Built with CrudModal + @/core RHF suite
│   └── Edit<Name>Modal.jsx
├── utils/
│   └── <name>Api.js                     # REST API client via httpClient
├── hooks/
│   ├── use<Name>TableConfig.js          # Listing table columns, badges, row action dropdown
│   └── use<SubTable>TableConfig.js      # (Optional) Sub-table columns for child grids
├── tabs/                                # (Optional) Self-contained multi-tab folder convention
│   ├── [tabKey1]/                       # Symmetrical sub-module unit
│   │   ├── config/
│   │   │   ├── tab.config.js            # Declarative tab descriptor (defineTabConfig)
│   │   │   └── table.config.js          # Dedicated table columns returning { columns } only
│   │   ├── modals/                      # Dedicated modals for this tab (if Mode B)
│   │   └── [TabKey1]Tab.jsx             # Symmetrical view container (~25 lines via CrudTabTable)
│   └── [tabKey2]/
│       └── [TabKey2]Tab.jsx
├── page.jsx                             # Listing page container (~25 lines via CrudListPage)
├── [id]/page.jsx                        # Details page container (~30 lines via CrudDetailsPage)
└── __tests__/
    └── <name>.test.js                   # Contract and unit test suite
```

### Archetype B: Configuration & Master Data Module (Modal-Based Quick View)
Used for compact master records, configuration tiers, settings, and lookups that do not require a standalone URL route (e.g., *Salary Grades, Bonus Types, Allowance Types, Deduction Types*).
* **Row Click Behavior:** Opens detail modal or quick view in place (`isNavigation={false}`).
* **Directory Structure (No `[id]` folder):**
```text
src/app/(admin)/<category>/<module-name>/
├── config/
│   ├── module.config.js                 # Endpoints, permissions, filterKeys
│   ├── detail.config.js                 # Sections for detail modal
│   └── form.config.js                   # Zod schema, sections, options resolvers
├── utils/
│   └── <name>Api.js                     # REST API client via httpClient
├── hooks/
│   └── use<Name>TableConfig.js          # Table columns, badges, row actions
├── page.jsx                             # Listing page container (isNavigation={false})
└── __tests__/
    └── <name>.test.js                   # Contract and unit test suite
```

### Archetype C: Report Hub Module (Section-Spec Report Engine)
Used for analytical registers, summaries, and balance hubs whose cards, filters, interactive previews, and exports are rendered dynamically from the backend report registry (`/catalogue/list/`, `/catalogue/utils/`, and `/[slug]/preview/`).
* **Behavior:** Catalogue view with dynamic report cards → Filter panel with cross-field reactivity → On-screen section-spec preview → Direct PDF viewing (`reportPdfPath`) and Excel downloading (`downloadExcel`).
* **Core Container:** `<ReportHubPage config={CONFIG} reportApi={reportApi} />` (and `<ReportExplorerFrame />` for interactive drill-down explorers).
* **Directory Structure (Ultra-Lean 3-File Standard):**
```text
src/app/(admin)/<category>/<module-reports>/
├── config/
│   └── module.config.js                 # Declarative report descriptor (defineReportConfig)
├── utils/
│   └── <name>ReportApi.js               # Report API client (createReportApi)
├── page.jsx                             # ~8-line container via <ReportHubPage />
└── __tests__/
    └── <name>Reports.test.js            # Automated contract and RBAC test suite
```

### Archetype D: Multi-Line Commercial & Financial Document
Used for line-item transactional documents with live decimal math, tax/discount/debit-credit totals, attachments, and accounting/GL traceability (e.g., *GRN, Material Issue, Stock Adjustment/Transfer, Vouchers, Payments, Receipts, RFQ/SQ/CS/PO, Vendor Bills, Quotations, Sales Orders, Invoices, BOM, Production Orders, Construction Contracts/VOs/IPCs/RAs*).
* **Core Primitives:** `RHFLineItemsGrid` (editable line grid inside `CrudModal` + `useFieldArray`), `CrudDocumentLinesSection` (detail-page line table with totals), `DocumentTotalsCard`, `AccountingTraceCard`, `GLPreviewPanel`, `DocumentAttachmentsSection`, `erpMoney`, `todayDhaka()`, and `WorkflowActionModal` / `CrudDetailsPage` (`requiresReason: true`).

### Archetype E: Multi-Tab & Hierarchical Workspace Hub
Used for multi-feature operational hubs and project workspaces with 1-level (`?tab=`) or 2-level (`?tab=&sub_tab=`) URL-synced navigation, shared company/project scope, and combined multi-feature RBAC (e.g., *Bank Management, Bank Reconciliation, Cheque Management, Accounting Configuration, Stock Management, GL Reconciliation, Receivables, Revenue, Production Execution, Planning Structure/Resources/Construction, Project Workspace `[code]`*).
* **Core Primitives:** `CrudWorkspaceHub`, `WorkspaceProvider`, `useWorkspaceScope()` (always pass stable `component: MyTab` references or `render: (ctx) => ...` — never inline `component: () => ...`).

### Archetype F: Company-Singleton Configuration
Used for per-company configuration singletons and GL mapping screens where each company owns a single configuration record (e.g., *Sales Configuration, Production Configuration, Procurement Accounting Config, Payroll Accounting Config*).
* **Core Primitives:** `CrudConfigPage` and `useCrudConfig` (handles automatic `-1` sentinel unconfigured placeholder detection, lookup hydration, read/edit mode toggling, and embedded panel mode).

### Archetype G: Hierarchical Tree & Grouped List
Used for parent-child hierarchies with lazy-loaded branches or grouped table sections (e.g., *Chart of Accounts, Work Breakdown Structure, Budget Items, Portfolio Hierarchy*).
* **Core Primitives:** `CrudTreeListPage`, `CrudTreeTable`, `CrudGroupedTable`, `useLazyTree`, and `CrudListPage` with `viewMode="tree" | "grouped"`.

### Archetype H: Specialized Interactive Workbench
Used for high-interaction analytical/operational workspaces that are not plain tabular CRUD (e.g., *Collections & Allocation Workbench, Requisition Summarizer, Daily Site Requisitions, Portfolio Cockpit, AI Insights Workbenches*).
* **Core Primitives:** `CrudWorkbenchPage`, `WorkbenchProvider`, `useWorkbenchScope()`, `WorkflowActionModal`, `KpiStrip`, `AppModal`, and TanStack Query (`useQuery` / `useMutation`).

---

## 3. Global Setup Architecture & Living Catalog

This section indexes all foundational assets in the codebase. **Always check here before writing new utilities or components.**

### 3.1 Features Registry (`src/config/featuresRegistry.js`)
The central registry defining RBAC feature keys, routes, titles, and HRM/ERP domain groupings:
* `FEATURE_KEYS`: Master dictionary of module identifiers (e.g. `FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS`, `FEATURE_KEYS.MY_LEAVE_REQUESTS`, `FEATURE_KEYS.ERP_SIGNATORY_ENGINE`, `FEATURE_KEYS.PF_DASHBOARD`, `FEATURE_KEYS.PF_REPORTS`).
* `defineModuleConfig(featureKey, overrides)`, `defineTabConfig(...)`, `defineReportConfig(...)`: Factories generating unified configurations with inherited feature metadata (re-exported from `@/core`).
* `HRM_FEATURES` / `ERP_FEATURES`: Group definitions automatically tagging modules with `isHrm: true` or `isHrm: false`. `ERP_FEATURES` covers **100% of all 11 ERP domains**: Signatory (`erp-signatory-engine`, `erp-signatory-layers`), all 9 ERP Report Hubs & Analytics (`project-reports`, `project-financial-reports`, `requisition-reports`, `procurement-reports`, `sales-reports`, `production-reports`, `accounting-reports`, `inventory-reports`, `pf-reports`), Requisition Management, Vendor Management, Asset Management, Project Management, Inventory Management, Procurement Management, Sales Management, Production Management, Accounting (including `accounting-configuration`, `subledger_policy`, `subsidiary_entity`), and Planning & Forecasting (`planning-calendar`, `planning-portfolio`, `planning-program`, `planning-scope`, `planning-schedule`, `budget-planning`, `schedule-forecast`, `risk-management`, `stakeholder-management`, `quality-planning`, `pf-ai`, `pf-dashboard`, `pf-reports`, `resource-planning`, `resource-skill`, `construction-contract`, `construction-vo`, `construction-billing`, `construction-site`, `wip`).

### 3.2 Master Barrel Exports (`@/core`)
All refactored code must import core elements exclusively from `@/core`:

| Category | Primary Exports from `@/core` |
|---|---|
| **Arch A & B (CRUD Engines)** | `useCrudList`, `CrudListPage`, `CrudDetailsPage`, `CrudDetailModal`, `WorkflowActionModal`, `CrudModal`, `CrudForm`, `CrudFormModal`, `CrudFormCard`, `CrudRedirectOverlay`, `FormFieldRenderer`, `FormSection`, `ModuleGuard`, `ModuleActionModals` |
| **Arch C (Report Hub)** | `ReportHubPage`, `ReportHub`, `ReportExplorerFrame`, `createReportApi`, `buildReportQuery`, `defineReportConfig` |
| **Arch D (Documents)** | `RHFLineItemsGrid`, `CrudDocumentLinesSection`, `DocumentTotalsCard`, `AccountingTraceCard`, `GLPreviewPanel`, `DocumentAttachmentsSection`, `computeCommercialTotals`, `computeJournalTotals`, `normalizeDocumentAttachments`, `normalizeAccountingVouchers` |
| **Arch E (Workspace Hubs)** | `CrudWorkspaceHub`, `WorkspaceContext`, `WorkspaceProvider`, `useWorkspaceScope`, `CrudTabs`, `useTabNavigation`, `CrudTabTable`, `useCrudTab`, `defineTabConfig`, `CrudSubTable`, `useSubTableState` |
| **Arch F (Singleton Config)** | `CrudConfigPage`, `useCrudConfig`, `SENTINEL_UNCONFIGURED_ID`, `CONFIG_LOOKUP_BUILDERS`, `stripSentinelRecords`, `detectSentinelPlaceholder`, `unwrapConfigRecord`, `buildConfigLookupOptions` |
| **Arch G (Tree & Grouped)** | `CrudTreeListPage`, `CrudTreeTable`, `CrudGroupedTable`, `useLazyTree`, `buildTreeFromFlat`, `flattenVisibleTree`, `groupRootsBy`, `groupRecordsBy`, `normalizeGroupedSections` |
| **Arch H (Workbenches)** | `CrudWorkbenchPage`, `WorkbenchContext`, `WorkbenchProvider`, `useWorkbenchScope` |
| **Bulk Operations** | `BulkUploadModal`, `BulkJobHistoryModal`, `BulkSubmitModal`, `BulkActionsDropdown`, `createBulkApi`, `BULK_FORMATS` |
| **Form Inputs (RHF)** | `RHFTextInput`, `RHFNumberInput`, `RHFCurrencyInput`, `RHFPercentInput`, `RHFDatePicker`, `RHFTimePicker`, `RHFDropdown`, `RHFMultiSelectDropdown`, `RHFSearchableDropdown`, `RHFSearchableCheckboxList`, `RHFCompanyField`, `RHFSwitch`, `RHFCheckbox`, `RHFCheckboxGroup`, `RHFRadioGroup`, `RHFTextarea`, `RHFFileInput`, `GlobalDropdown`, `UniversalMultiSelectDropdown` |
| **Core Hooks** | `useModal`, `useModalView`, `useRecordActions`, `useCrudDetails`, `useCompanySolver`, `useDropdownSource`, `useUrlFilter`, `useRowSelection`, `useLastWorkingDay` |
| **UI Primitives** | `PageTitle`, `BackButton`, `CardTabs`, `StatusBadge`, `DateBadge`, `TableLink`, `TableSearch`, `TableView`, `EmployeeCell`, `AppButton`, `AppBadge`, `AppModal`, `ActionConfirmModal`, `RecordHistoryModal`, `HistoryViewModal`, `RichActionDropdown`, `ModelHistoryButton`, `VoucherLink`, `VoucherStatusBadge`, `voucherHref`, `KpiStrip`, `KpiTile`, `AnalyticsDrawerStrip`, `IconifyIcon`, `PaginationBar`, `DocumentDownloadButton`, `UniversalDatePicker`, `UniversalSearchableDropdown`, `SmoothCollapse`, `AnalyticsButton`, `makeSelectionColumn`, `defineColumn` + column builders, `guideAnchor` |
| **Utilities & Toast** | `http`, `erpHttp`, `createHttpClient`, `createCrudApi`, `normalizeParams`, `normalizeCompanies`, `normalizePaginatedResponse`, `showToast`, `applyServerErrors`, `handleFormError`, `extractErrorMessage`, `readEventValue`, `erpMoney`, `addMoney`, `subMoney`, `mulMoney`, `divMoney`, `roundMoney`, `percentOf`, `sumMoney`, `computeLineTotal`, `computeDocumentTotals`, `isBalanced`, `todayDhaka`, `shiftDate`, `inclusiveDayCount`, `formatDate`, `formatDateText`, `formatCurrency`, `formatMoney`, `formatAmount`, `formatNumber`, `formatTime`, `downloadBlob`, `openPdfPreview`, `zodResolver`, `zRequiredId`, `zOptionalId`, `zRequiredNumber`, `zOptionalNumber`, `zNonNegativeNumber`, `calculateLastWorkingDay`, `resolvePropertyPath` |
| **Registry & Constants**| `DROPDOWN_REGISTRY`, `PERMISSIONS`, `HEADER_ACTIONS`, `LIST_ACTIONS`, `DETAILS_ACTIONS`, `ACTIONS`, `FEATURE_KEYS`, `FEATURES`, `defineModuleConfig` |

### 3.3 Global Filter & Dropdown Registry (`src/core/config/dropdownRegistry.js`)
Configures all standard filter controls (dropdowns and date pickers) across the ERP:
* **Static lookups:** `status`, `year`, `fiscal_year`, `is_active`, `industry_type`, `resignation_reason`, `termination_type`, etc.
* **Dynamic endpoints:** `company` (resolves `company_name || name || label` for both ERP and HRM), `employee` (supports both HRM and ERP `EmployeeModelSnapshot`), `erp_signatory_content_type` (folds ERP Django ContentTypes and HRM workflows via composite `ct:<id>` / `tt:<id>:<taskTypeId>` keys), `erp_requisition_project`, `erp_requisition_status`, `erp_requisition_priority`, `erp_requisition_creator`, `erp_raised_for_po`, `erp_vendor_type` (System B `protocol: 'lookup'` via `/vendor-types/dropdown/` + `config.filterLookups`), `erp_vendor_origin`, `erp_vendor_local_shop`, Asset Management lookups (`erp_asset_category`, `erp_asset_sig_category`, `erp_asset_sig_sub_category` [`valueKey: 'pk'`], `erp_asset_list_category`, `erp_asset_list_sub_category`, `erp_asset_status`, `erp_asset_location`, `erp_asset_project`, `erp_asset_custodian`, `erp_asset_land_area_unit`, `erp_asset_item`, `erp_asset_assignment_location`, `erp_asset_assignment_operator`, `erp_asset_assignment_status`, `erp_asset_meter_type`, `erp_asset_fuel_type`, `erp_asset_fuel_unit`, `erp_asset_supplier`, `erp_asset_work_project`, `erp_asset_work_operator`, `erp_asset_cost_center`, `erp_asset_maintenance_status` [`asset_maintainance_plan_status`], `erp_asset_maintenance_active`, `erp_asset_request_status`, `erp_asset_request_type`, `erp_asset_duration_type`, `erp_asset_request_sub_category` [`sub_category_name`], `erp_asset_return_status`, `erp_asset_return_sub_category`, `erp_asset_return_assignment` [`pk`, requires `category_id` & `sub_category_id`]), Project Management lookups (`erp_pm_project` [`projects_page`, `project_code`], `erp_pm_projects_paged` [`projects`/`projects_search`/`projects_page`], `erp_pm_signatory_project` [`project_pk`], `erp_pm_project_type`, `erp_pm_location`, `erp_pm_manager` [requires `location_id`, emits `manager`], `erp_pm_signatory_employee` [`employees_page`, `employee_id`], `erp_pm_work_type`, `erp_pm_work_breakdown` [`work_breakdown_search`/`work_breakdown_page`], `erp_pm_project_work` [`project_work_search`/`project_works_page`, `project_work_id`], `erp_pm_project_work_status`, BOQ & Budgeting lookups: `erp_boq_header_status`, `erp_boq_project_work`, `erp_boq_item_header` [`valueKey: 'code'`], `erp_boq_item_header_pk` [`valueKey: 'pk'`], `erp_boq_work_breakdown` [`work_breakdown_id`], `erp_boq_uom`, `erp_budget_status`, `erp_budget_boq_header`, `erp_budget_boq_header_item`, `erp_budget_line_boq_header`, `erp_budget_line_boq_item`, `erp_budget_line_header`, `erp_budget_line_version` [maps `boq_budgeting_header_id` → `boq_budgeting_header_pk`], `erp_budget_item_type`, `erp_budget_item_category`, `erp_budget_item_sub_category`, `erp_budget_inventory_item`, `erp_budget_unit`), Inventory Masters & Warehouses lookups (`erp_inv_uom`, `erp_inv_from_uom`, `erp_inv_to_uom`, `erp_inv_conversion_type`, `erp_inv_valuation_method`, `erp_inv_account` [`account_search`], `erp_inv_reason_account` [`accounts_search`], `erp_inv_parent_category`, `erp_inv_subcat_category`, `erp_inv_item_category`, `erp_inv_item_sub_category` [requires `category_id`], `erp_inv_tax_code`, `erp_inv_warehouse`, `erp_inv_supplier`, `erp_inv_item` [`item_search`], `erp_inv_serial_status`, `erp_inv_warehouse_type`, `erp_inv_warehouse_project` [`project_search`, `project_code`], `erp_inv_warehouse_cost_center` [`cost_center_search`], `erp_inv_is_stock_item`, `erp_inv_is_service`, `erp_inv_is_producible`, `erp_inv_is_tool`), Inventory Receiving, QC & Issue lookups (`erp_inv_currency`, `erp_inv_batch`, `erp_inv_date_from`, `erp_inv_date_to`, `erp_inv_reversed`, `erp_inv_opening_status`, `erp_inv_opening_project`, `erp_inv_opening_warehouse` [requires `project`], `erp_inv_opening_account`, `erp_inv_opening_item` [`item_page`], `erp_inv_opening_bin`, `erp_inv_grn_status`, `erp_inv_grn_warehouse` [`warehouse_page`], `erp_inv_grn_req_general`, `erp_inv_grn_po_lookup`/`erp_inv_grn_req_lookup`/`erp_inv_grn_supplier_lookup` [`protocol: 'lookup'`], `erp_inv_qc_status`, `erp_inv_qc_grn` [`grn_page`], `erp_inv_dn_status`, `erp_inv_dn_reason`, `erp_inv_dn_supplier`, `erp_inv_mi_status`, and System B `protocol: 'lookup'` keys `erp_inv_mi_project`, `erp_inv_mi_warehouse`, `erp_inv_mi_cost_center`, `erp_inv_mi_requisition`, `erp_inv_mi_po`, `erp_inv_mi_grn`, `erp_inv_mi_item`, `erp_inv_mi_bin`, `erp_inv_mi_batch`), Inventory Adjustments, Transfers & Stock Workbenches lookups (`erp_inv_adj_status`, `erp_inv_adj_reason`, `erp_inv_adj_direction`, `erp_inv_adj_warehouse`, `erp_inv_adj_available_item`, `erp_inv_adj_bin` [`bin_location`], `erp_inv_pc_status`, `erp_inv_pc_cost_center` [`cost_center`/`cost_center_page`], `erp_inv_transfer_status`, `erp_inv_transfer_src_wh`, `erp_inv_transfer_dest_wh`, `erp_inv_transfer_req`, `erp_inv_transfer_item`, `erp_inv_stock_status`, `erp_inv_movement_type`, `erp_inv_stock_warehouse`, `erp_inv_stock_item`, `erp_inv_stock_grn`, `erp_inv_has_stock`, `erp_inv_is_reversal`, `erp_inv_gl_status`, `erp_inv_gl_period`, `erp_inv_gl_cost_center`), and Procurement Setup, Sourcing, PO & AP lookups (`erp_proc_tc_supplier`, `erp_proc_acc_account`, `erp_proc_acc_journal`, `erp_proc_raised_status`, `erp_proc_raised_requisition`, `erp_proc_rfq_status`, `erp_proc_rfq_supplier`, `erp_proc_rfq_raised_req`, `erp_proc_rfq_po`, `erp_proc_rfq_terms`, `erp_proc_sq_status`, `erp_proc_sq_rfq`, `erp_proc_sq_supplier`, `erp_proc_sq_terms`, `erp_proc_sq_currency`, `erp_proc_cs_status`, `erp_proc_cs_rfq`, `erp_proc_cs_sq`, `erp_proc_po_status`, `erp_proc_po_supplier`, `erp_proc_po_rfq`, `erp_proc_po_raised`, `erp_proc_po_creation_type`, `erp_proc_po_settlement_mode`, `erp_proc_po_employee`, `erp_proc_po_currency`, `erp_proc_po_terms`, `erp_proc_po_item`, `erp_proc_po_uom`, `erp_proc_po_requisition`, `erp_proc_vb_status`, `erp_proc_vb_match_status`, `erp_proc_vb_supplier` [`protocol: 'lookup'`], `erp_proc_va_status`, `erp_proc_va_supplier` [`protocol: 'lookup'`]), Sales Setup, Customers & Pricing lookups (`erp_sales_customer_type`, `erp_sales_customer_group` [`protocol: 'lookup'`], `erp_sales_credit_hold`, `erp_sales_is_active`, `erp_sales_price_list_kind`, `erp_sales_price_list_status`), Sales O2C & AR lookups (`erp_sales_customer` [`protocol: 'lookup'`], `erp_sales_quotation_status`, `erp_sales_order_type`, `erp_sales_order_status`, `erp_sales_delivery_status`, `erp_sales_invoice_source`, `erp_sales_invoice_status`, `erp_sales_payment_status`, `erp_sales_return_status`, `erp_sales_credit_note_reason`, `erp_sales_debit_note_reason`, `erp_sales_note_status`, `erp_sales_write_off_reason`, `erp_sales_write_off_status`), and Production Management lookups (`erp_prod_wc_kind`, `erp_prod_is_active`, `erp_prod_bom_status`, `erp_prod_bom_latest`, `erp_prod_order_status`, `erp_prod_order_source`, `erp_prod_issue_kind`, `erp_prod_issue_status`, `erp_prod_log_status`, `erp_prod_receipt_status`, `erp_prod_costing_status`, `erp_prod_true_up_status`, `erp_prod_mrp_status`), and Accounting Masters, Banking, Reconciliation, Cheque & Financial Transaction lookups (`erp_acc_eft_status`, `erp_acc_eft_channel`, `erp_acc_eft_format`, `erp_acc_coa_type`, `erp_acc_bank_status`, `erp_acc_bank_account_status`, `erp_acc_statement_status`, `erp_acc_recon_status`, `erp_acc_statement_format`, `erp_acc_cheque_book_status`, `erp_acc_cheque_direction`, `erp_acc_cheque_status`, `erp_acc_voucher_journal`, `erp_acc_voucher_status`, `erp_acc_voucher_origin`, `erp_acc_payment_status`, `erp_acc_payment_type`, `erp_acc_payment_method`, `erp_acc_receipt_status`, `erp_acc_receipt_type`, `erp_acc_receipt_method`), `department`, `designation`, `mess_fooding`, `leave_policy`, plus per-call `MetadataBuilder` overrides (`apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey`, `companyParamKey`, `extraParams`) and System B `protocol: 'lookup'` + `lookupFn` support in `useDropdownSource` / `GlobalDropdown` / `RHFDropdown`.
* **Standard Date Filters (Globalized):** `start_date`, `end_date`, `date_from`, `date_to`, `from_date`, `to_date`, `bonus_date_from`, `bonus_date_to`, `purchase_start_date`, `purchase_end_date`, `assigned_from`, `assigned_to`. Declaratively adding these keys into `filterKeys` automatically renders `UniversalDatePicker` in `CrudFilterPanel` with cross-date constraints (`min`/`max`), company gating, and active filter badges without requiring manual `extraFilters` in `page.jsx`.
* **Utility helpers:** `parseDropdownOptions(data)` (supports paginated `{ results }`, System B `{ data }`, and defensive 2D object-array unwrapping), `smartHumanizeLabel(str)`, `getDropdownConfig(type)`.

### 3.4 Dual-Backend HTTP Client & Bulk Routing (`src/utils/httpClient.js`, `src/components/bulk/bulkUploadApi.js`)
* `createHttpClient(baseUrl)`: Factory exporting **`http`** (HRM `BaseURL` port 8000) and **`erpHttp`** (ERP `ERP_BASE_URL` port 4000) — both re-exported from `@/core` with `.get`, `.post`, `.put`, `.patch`, `.delete`, `.blob`, automatic silent JWT refresh (`authenticatedFetch`), and centralized error bubbling.
* `createCrudApi(basePath, { client, service, companyParamKey, utilsUrl, ... })`: Supports `{ client: erpHttp }` or `{ service: 'erp' }`, `companyParamKey` (`'company_id'`, `'company'`, `'company_uuid'`), and `utilsUrl` for ERP modules whose `MetadataBuilder` utils endpoint lives on a sibling route (e.g. `/api/system-manager/signatory-utils/engine/`).
* `ERP_PATH_PREFIXES` in `bulkUploadApi.js` routes all 17 ERP prefixes (including `/api/customer-management`, `/api/sales`, `/api/production`, `/api/asset-management`, `/api/system-manager`, `/api/supplier-management`) to `ERP_BASE_URL`.
* `normalizeCompanies(res)` and `normalizePaginatedResponse(data)` in `src/core/utils/normalizeErpData.js` normalize HRM flat DRF and ERP nested `pagination` / System B `/lookups/companies/` envelopes across `useCrudList`, `useCrudTab`, and `useCompanySolver`.

### 3.5 Action & Permission Constants (`src/core/constants/index.js`)
* `PERMISSIONS`: `VIEW`, `CREATE`, `UPDATE`, `DELETE`, `AUDIT_VIEW`, `AUDIT_VIEW_MODEL`, `SUBMIT`, `APPROVE`, `REJECT`, `CANCEL`, `REVERSE`, `EXPORT`, `EXCEL_EXPORT`, `IMPORT`, `OVERRIDE`, `DISBURSE`, `PUBLISH`, `MARK_AS_PAID`, `FINALIZE`, `POST`, `RELEASE`, `RESUBMIT`, `REOPEN`, `REVISE`, `ARCHIVE`, `HOLD`, `CREDIT_HOLD`, `MARK_LOST`, `OVERRIDE_CREDIT`, `CLOSE`, `DISPATCH`, `COMPLETE`, `QC`, `ALLOCATE`, `GENERATE`, `ACCOUNT_CODE_EDIT`, `CERTIFICATE`, `POST_CERTIFICATE`, `REVERSE_CERTIFICATE`, `CANCEL_CERTIFICATE`, `BULK_UPLOAD`, `BULK_UPLOAD_EXCEL`, `BULK_UPLOAD_CSV`, `BULK_UPLOAD_JSON`, `BULK_SUBMIT`.
* `HEADER_ACTIONS`: `CREATE`, `BULK_UPLOAD`, `BULK_SUBMIT`, `EXPORT`, `EXCEL_EXPORT`, `MODEL_HISTORY`.
* `LIST_ACTIONS`: `VIEW`, `EDIT`, `DELETE`, `HISTORY`, `CLONE`.
* `DETAILS_ACTIONS`: `EDIT`, `DELETE`, `SUBMIT`, `FINALIZE`, `POST`, `RELEASE`, `RESUBMIT`, `CANCEL`, `APPROVE`, `REJECT`, `REVERSE`, `REOPEN`, `REVISE`, `ARCHIVE`, `HISTORY`.
* **ERP Testing Kit (`src/__tests__/testKit/`):** `testCrudApi(api, { basePath, utilsBasePath, client, updateMethod, methods })` and `testReportHubConfig(config, reportApi, { isHrm, sampleSlug })`.

---

## 4. Global Setup Synchronization & Evolution Protocol

> **CRITICAL ARCHITECTURAL RULE:**
> If any module refactor requires updating, expanding, or altering the global setup, **this markdown file MUST be updated in the exact same commit/PR**.

### What Qualifies as a Global Setup Update?
1. Adding a new key to `FEATURE_KEYS` in `src/config/featuresRegistry.js`.
2. Registering a new lookup or endpoint in `src/core/config/dropdownRegistry.js`.
3. Exporting a new component, hook, or utility through `src/core/index.js`.
4. Adding or modifying an RHF input component in `src/core/components/form/`.
5. Enhancing universal engine behavior (`CrudListPage`, `CrudDetailsPage`, `CrudSubTable`, `CrudTabs`).
6. Adding or updating helper utilities in `src/utils/` or `src/core/utils/`.

### The 4-Step Global Update Workflow
Whenever a global setup change is made:
1. **Implement & Test:** Create or modify the file under `src/core/`, `src/config/`, or `src/utils/`. Ensure unit tests exist in `src/__tests__/`.
2. **Re-Export in Master Barrel:** If it is a reusable UI component, hook, or utility, export it in `src/core/index.js`.
3. **Update This Guide (`guides/MODULE_REFACTORING_GUIDE.md`):**
   * Add the new export to the table in **Section 3.2**.
   * If a new RHF input was added, document its props and schema in **Section 5**.
   * If a new registry entry was added, record it in **Section 3.1** or **Section 3.3**.
4. **Verify No Regressions:** Run the test suite:
   ```bash
   npm run test
   # or
   npx vitest run src/__tests__/coreIndexExports.test.js
   ```

---

## 5. The `@/core` React Hook Form (RHF) Input Suite

All form inputs are controlled, accessible, and automatically wired to React Hook Form via `useFormContext()`.

### Key Characteristics of All `@/core` RHF Inputs
* **Automatic Error Handling:** Detects `error` for `name` and renders `<Form.Control.Feedback type="invalid">` with exact message from Zod or backend server errors.
* **Standard Label & Asterisk:** `label="Name"` with `required={true}` renders `<span className="text-danger ms-1">*</span>`.
* **Zero Boilerplate:** Works seamlessly with `FormProvider`—no manual `value`, `onChange`, or `<Controller>` required.

### 5.1 Complete RHF Input Specifications

#### 1. `RHFTextInput`
Standard text, email, password, or URL input.
```jsx
<RHFTextInput
  name="title"
  label="Title"
  placeholder="Enter title..."
  required
  prefixIcon="solar:tag-broken"
  helperText="Short descriptive title"
/>
```

#### 2. `RHFNumberInput`
Strict numeric input handling parsing and min/max/step bounds.
```jsx
<RHFNumberInput
  name="quantity"
  label="Quantity"
  min={1}
  max={100}
  step={1}
  required
/>
```

#### 3. `RHFCurrencyInput`
Financial input enforcing currency symbol formatting while writing clean numbers to the form state.
```jsx
<RHFCurrencyInput
  name="amount"
  label="Basic Salary"
  currencySymbol="৳"
  required
/>
```

#### 4. `RHFPercentInput`
Percentage input with automatic `%` badge and 0–100 bounds.
```jsx
<RHFPercentInput
  name="increment_percentage"
  label="Increment Percentage"
  min={0}
  max={100}
  step={0.1}
/>
```

#### 5. `RHFDatePicker`
Date picker wrapping Flatpickr; strictly outputs `YYYY-MM-DD`.
```jsx
<RHFDatePicker
  name="effective_date"
  label="Effective Date"
  required
  minDate="today"
/>
```

#### 6. `RHFTimePicker`
Time picker formatted as `HH:mm:ss`.
```jsx
<RHFTimePicker
  name="start_time"
  label="Start Time"
  required
/>
```

#### 7. `RHFDropdown`
The master dropdown component connected to `DROPDOWN_REGISTRY`. Automatically resolves static lookups or dynamic backend `/utils/` datasets.
* **Props:**
  * `type`: Registry key (e.g. `'company'`, `'employee'`, `'status'`, `'resignation_reason'`).
  * `companyId`: Current company ID for tenant-filtered dropdowns.
  * `resetFieldsOnChange`: Array of field names to clear when this value changes (e.g. `['employee']`).
  * `utilsApi`: Module API function returning `/utils/` payload (`MetadataBuilder` / HRM `?static=true` + `?<flag>=true`).
  * `protocol` & `lookupFn`: Set `protocol="lookup"` with a dedicated `lookupFn` for ERP System B `/lookups/<entity>/` or `/dropdown/` endpoints.
  * `companyParamKey`, `extraParams`, `apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey`: Optional per-field overrides for ERP `MetadataBuilder` endpoints with plural keys, `pk` primary keys, or `?project=<code>` scoping.
  * `onValueChange`: Optional callback `(val, opt) => ...`.
* **Dynamic Pagination:** Automatically computes total items and remaining count on the infinite pagination button: `Load More (X remaining)...`.

```jsx
<RHFDropdown
  name="company"
  type="company"
  label="Company"
  required
  resetFieldsOnChange={['employee']}
/>
<RHFDropdown
  name="employee"
  type="employee"
  label="Employee"
  companyId={watchedCompanyId}
  utilsApi={myModuleApi.getUtils}
  required
/>
```

#### 8. `RHFMultiSelectDropdown`
Multi-select pills/badges component for selecting multiple records (e.g. exempt employees, departments).
```jsx
<RHFMultiSelectDropdown
  name="exempted_employees"
  label="Exempted Employees"
  type="employee"
  companyId={watchedCompanyId}
  initialSelectedItems={record?.exempted_employees}
  searchPlaceholder="Search employees by name or ID..."
/>
```

#### 9. `RHFSwitch`
Toggle switch for boolean configuration flags.
```jsx
<RHFSwitch
  name="is_active"
  label="Active Status"
/>
```

#### 10. `RHFTextarea`
Multi-line text input with rows and character counters.
```jsx
<RHFTextarea
  name="remarks"
  label="Remarks / Justification"
  rows={3}
  maxLength={500}
/>
```

#### 11. `RHFFileInput`
File upload component with MIME type filtering and size validation.
```jsx
<RHFFileInput
  name="attachment"
  label="Supporting Document"
  accept=".pdf,.png,.jpg"
  maxSizeMB={5}
/>
```

#### 12. `RHFCheckbox` & `RHFCheckboxGroup`
Single boolean checkbox or multi-item option list.
```jsx
<RHFCheckbox name="agree_terms" label="I confirm the accuracy of this data" required />
<RHFCheckboxGroup name="applicable_grades" label="Applicable Grades" options={gradeOptions} />
```

#### 13. `RHFCompanyField`
Universal component that encapsulates company selection in Create mode and immutable banner display in Edit mode:
* **Create Mode (`isEdit=false`):** Renders company dropdown via `GlobalDropdown` with automatic single-company auto-selection and zero-gap auto-collapse (internally eliminates the column container and row gutter margin so no empty space is left in the modal).
* **Edit Mode (`isEdit=true`):** Renders the clean immutable company banner (`Company cannot be changed after creation`) **only if the user has multiple companies**. For single-company users, it automatically collapses without leaving layout gaps.
* **Guidance Anchors (`guideId` / `data-guide`):** Forward `{...guideAnchor('...')}` or `guideId="..."` directly to `<RHFCompanyField />` rather than wrapping it in an outer `<Col>` (which would nest columns and break zero-gap collapse).

```jsx
// Create Mode:
<RHFCompanyField
  name="company"
  utilsApi={myModuleApi.getUtils}
  onValueChange={handleCompanyChange}
  required
/>

// Edit Mode:
<RHFCompanyField
  name="company"
  record={record}
  isEdit={true}
  utilsApi={myModuleApi.getUtils}
/>
```

> [!CAUTION]
> **MANDATORY AUTONOMOUS COMPANY PROTOCOL:**
> - **NEVER pass `companyId={crud.company}` as a prop from listing pages (`page.jsx`) into modals!**
> - The listing page filter (`crud.company`) represents the active filter state for browsing records, **NOT** the creation context for new records.
> - Modals must always use `<RHFCompanyField name="company" utilsApi={myModuleApi.getUtils} required />`.
> - `RHFCompanyField` autonomously detects single vs. multi-company tenants via `useCompanySolver`. For single-company users, it automatically selects the company into the form state and completely hides the input container without leaving empty layout space. For multi-company users, it displays the company selection dropdown. In Edit mode (`isEdit=true`), it renders the immutable context banner only when multiple companies exist.
> - Modals must NEVER declare `companyId` props or manually synchronize with `crud.company`.

---

### 5.2 The Two Form Implementation Modes

#### Mode A: 100% Declarative via `form.config.js` (Recommended)
Used for 90% of modules. **No custom modal JSX files are required.** The form layout is driven by `config/form.config.js` and rendered by `CrudFormModal`:

```javascript
// config/form.config.js
import { z } from 'zod';

export const salaryGradeSchema = z.object({
  name: z.string().min(1, 'Grade name is required.'),
  min_salary: z.coerce.number().min(0, 'Minimum salary must be 0 or more.'),
  max_salary: z.coerce.number().min(1, 'Maximum salary must be greater than 0.'),
  is_active: z.boolean().default(true),
});

export const salaryGradeFormConfig = {
  schema: salaryGradeSchema,
  sections: [
    {
      title: 'Grade Details',
      columns: 2,
      fields: [
        { name: 'name', label: 'Grade Name', type: 'text', required: true, col: 12 },
        { name: 'min_salary', label: 'Minimum Salary', type: 'currency', required: true, col: 6 },
        { name: 'max_salary', label: 'Maximum Salary', type: 'currency', required: true, col: 6 },
        { name: 'is_active', label: 'Is Active', type: 'switch', col: 12 },
      ],
    },
  ],
};
```

#### Mode B: Dedicated Modals via `<CrudModal />` + `@/core` Inputs
Used when a module requires custom layouts, multi-step wizards, or dynamic field calculations (e.g. loan amortization schedules, headroom calculators, or percentage vs. fixed toggles).

```jsx
// modals/CreateSalaryGradeModal.jsx
'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFCurrencyInput,
  RHFSwitch,
  zodResolver,
} from '@/core';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { salaryGradeSchema } from '../config/form.config';

export default function CreateSalaryGradeModal({ show, onHide, onSubmit, submitting = false }) {
  const form = useForm({
    resolver: zodResolver(salaryGradeSchema),
    defaultValues: { company: '', name: '', min_salary: '', max_salary: '', is_active: true },
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset({ company: '', name: '', min_salary: '', max_salary: '', is_active: true });
    }
  }, [show, reset]);

  const handleSubmit = (values) => {
    onSubmit(values); // Delegate execution to CrudListPage handler
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Grade"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Salary Grade"
    >
      <Row className="g-3">
        {/* Company Field (autonomously handled via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={salaryGradeApi.getUtils}
          required
        />
        <Col md={12}>
          <RHFTextInput name="name" label="Grade Name" required />
        </Col>
        <Col md={6}>
          <RHFCurrencyInput name="min_salary" label="Minimum Salary" required />
        </Col>
        <Col md={6}>
          <RHFCurrencyInput name="max_salary" label="Maximum Salary" required />
        </Col>
        <Col md={12}>
          <RHFSwitch name="is_active" label="Is Active" />
        </Col>
      </Row>
    </CrudModal>
  );
}
```

> [!IMPORTANT]
> **Modal Submission & Lifecycle Delegation:**
> Custom modals must NOT create internal `useMutation` or call `queryClient.invalidateQueries` / `showToast`. Modals simply receive `show`, `onHide`, `onSubmit`, and `submitting` from `CrudListPage`, and call `onSubmit(values)` on valid form submission. `CrudListPage` automatically manages the API lifecycle, loading spinner, server error handling, toasts, closing, and cache refetching.

> [!IMPORTANT]
> **Lean `form.config.js` Rule for Mode B Modules:**
> Even when a module requires custom modals (Mode B), **always place the Zod validation schemas in `config/form.config.js`** instead of creating a separate `schemas/` folder. This preserves the universal **3-Config Standard** (`module.config.js`, `detail.config.js`, `form.config.js`) across every module in the application.
> However, because the custom modal JSX files own the UI layout, **do not write an unused `sections: [...]` layout array** in `form.config.js`. Keep it **Lean** containing only the Zod schemas and default-exporting the primary schema.

---

## 6. The 3-Config Standard Specification

Every refactored module is defined by 3 standard configuration files under `config/`:

### 6.1 `config/module.config.js`
The master descriptor governing permissions, endpoints, actions, and filter bars:

```javascript
import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY, EXPORT } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

export const SALARY_GRADE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_GRADE,
  {
    modelName: 'Salary Grade',
    recordLabel: 'name',
    apiBasePath: '/api/salary/salary-grades',
    filterKeys: ['status'], // Automatically generates cascading filter bar
    headerActions: [CREATE, EXPORT, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DELETE, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by grade name...',
    },
    emptyText: 'No salary grades found.',
  }
);

export default SALARY_GRADE_CONFIG;
```

> **Permission Derivation & Action Overrides:**
> - `listPermissions` is **automatically derived** by `defineModuleConfig` from `headerActions` + `listActions`.
> - If a module requires additional permissions not tied to standard header/list actions (e.g. `export` for a custom modal, or `bulk` for row selection), use `extraPermissions: [PERMISSIONS.EXPORT, 'bulk']`.
> - Custom actions can also be declared directly in `headerActions` as objects: `{ key: 'export_summary', permission: PERMISSIONS.EXPORT }`.
> - To override or customize default header button rendering in the UI:
>   - Suppress default export dropdown: `canExport={false}` on `<CrudListPage>`.
>   - Slot in direct custom action buttons: `preActions={<AppButton ... />}`.
>   - Place secondary drawer actions: `extraActions={<AppButton ... />}` or `secondaryActions={<AppButton ... />}`.


### 6.2 `config/detail.config.js`
Governs the header badges, stats cards, details actions, and field display grid for details views:

```javascript
import { formatDateText, formatCurrency, StatusBadge } from '@/core';
import { SALARY_GRADE_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const SALARY_GRADE_DETAILS_ACTIONS = SALARY_GRADE_CONFIG.detailsActions;

export const salaryGradeDetailConfig = {
  title: (record) => record?.name,
  subtitle: (record) => `Grade Code: ${record?.code}`,
  status: (record) => record?.status_display,
  actions: SALARY_GRADE_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Minimum Salary',
      icon: 'solar:dollar-broken',
      value: (record) => formatCurrency(record?.min_salary),
      variant: 'primary',
    },
    {
      label: 'Maximum Salary',
      icon: 'solar:dollar-broken',
      value: (record) => formatCurrency(record?.max_salary),
      variant: 'success',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status_display} />,
    },
  ],

  sections: [
    {
      title: 'General Information',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Grade Name', key: 'name' },
        { label: 'Grade Code', key: 'code' },
        { label: 'Minimum Salary', key: 'min_salary', render: (val) => formatCurrency(val) },
        { label: 'Maximum Salary', key: 'max_salary', render: (val) => formatCurrency(val) },
        { label: 'Created At', key: 'created_at', render: (val) => formatDateText(val) },
      ],
    },
  ],

  // ─── Declarative Tabs Registry (Optional Multi-Tab Layout) ───
  tabKey: 'tab', // Default URL query param: ?tab=employees
  tabs: [
    {
      key: 'employees',
      label: 'Assigned Employees',
      icon: 'solar:users-group-two-rounded-broken',
      badge: (record) => record?.assigned_count,
      // Inherits parent permission by default
      component: AssignedEmployeesTab,
    },
    {
      key: 'documents',
      label: 'Documents',
      icon: 'solar:document-text-broken',
      // Separate Feature Permission (Independent RBAC via permissionStore)
      feature: FEATURE_KEYS.EMPLOYEE_DOCUMENTS,
      permission: 'view',
      component: EmployeeDocumentsTab,
    },
  ],
};

export default salaryGradeDetailConfig;
```

> [!IMPORTANT]
> **DETAILS ACTIONS & TABS SINGLE SOURCE OF TRUTH PROTOCOL:**
> - **Actions Single Source:** Details actions must be defined **once** in `config/module.config.js` under `detailsActions: [...]`. `config/detail.config.js` references `actions: <MODULE>_CONFIG.detailsActions`. Re-export `export const <MODULE>_DETAILS_ACTIONS = <MODULE>_CONFIG.detailsActions;`.
> - **Declarative Tabs Registry:** Declare `tabs: [...]` directly in `detail.config.js`. `CrudDetailsPage` automatically mounts `CrudTabs` below sections (or as primary panes) and injects `{ record, can, tabCan, reload }` into each tab component. Zero custom tab plumbing in `[id]/page.jsx`.

### 6.3 `config/form.config.js`
Specifies the Zod validation schemas and (for Mode A) the form layout configuration.

#### Mode A: Full Declarative (Standard Modules)
Used when `CrudFormModal` renders the form without custom JSX files:

```javascript
import { z } from 'zod';

export const salaryGradeSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  min_salary: z.coerce.number().min(0, 'Min salary must be positive.'),
  max_salary: z.coerce.number().min(1, 'Max salary must be greater than zero.'),
});

export const editSalaryGradeSchema = salaryGradeSchema.extend({
  // Override or add edit-specific constraints if needed
});

export const salaryGradeFormConfig = {
  schema: salaryGradeSchema,
  editSchema: editSalaryGradeSchema,
  sections: [
    {
      title: 'Basic Information',
      columns: 2,
      fields: [
        { name: 'name', label: 'Name', type: 'text', required: true, col: 12 },
        { name: 'min_salary', label: 'Min Salary', type: 'currency', required: true, col: 6 },
        { name: 'max_salary', label: 'Max Salary', type: 'currency', required: true, col: 6 },
      ],
    },
  ],
};

export default salaryGradeFormConfig;
```

#### Mode B: Lean Schemas-Only (Modules with Custom Modals)
When a module requires dedicated modal components in `modals/` (due to live math, async context cards, or multi-item pickers), `config/form.config.js` serves as the single source of truth for Zod schemas. Omit the unused `sections: [...]` layout array:

```javascript
import { z } from 'zod';

export const salaryGradeSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  min_salary: z.coerce.number().min(0, 'Min salary must be positive.'),
  max_salary: z.coerce.number().min(1, 'Max salary must be greater than zero.'),
});

export const editSalaryGradeSchema = salaryGradeSchema.extend({
  // Override or add edit-specific constraints if needed
});

export default salaryGradeSchema;
```

---

## 7. The 8-Step Refactoring Implementation Playbook

Follow these steps sequentially to refactor any legacy module:

```
[Step 1: Audit & Feature Registration]
                 │
                 ▼
[Step 2: Module Configuration (module.config.js)]
                 │
                 ▼
[Step 3: API Client Standardization (utils/<name>Api.js)]
                 │
                 ▼
[Step 4: Table Configuration Hook (hooks/use<Name>TableConfig.js)]
                 │
                 ▼
[Step 5: Form Config & Zod Schema (config/form.config.js)]
                 │
                 ▼
[Step 6: Detail Configuration (config/detail.config.js)]
                 │
                 ▼
[Step 7: Page Containers Assembly (page.jsx & [id]/page.jsx)]
                 │
                 ▼
[Step 8: Automated Contract Testing (__tests__/<name>.test.js)]
```

### Step 1: Feature Registration in `src/config/featuresRegistry.js`
1. Ensure the module key exists in `FEATURE_KEYS`.
2. Ensure the feature is registered under `HRM_FEATURES` or `ERP_FEATURES`:
```javascript
export const FEATURE_KEYS = {
  // ...
  MY_MODULE: 'my-module-name',
};

export const HRM_FEATURES = defineFeatureGroup(true, {
  [FEATURE_KEYS.MY_MODULE]: {
    key: FEATURE_KEYS.MY_MODULE,
    label: 'My Module Title',
    url: '/salary/my-module-name',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:wallet-money-broken',
    keywords: ['salary', 'module'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'cancel', 'audit-view'],
  },
});
```

### Step 2: Create `config/module.config.js`
Create `src/app/(admin)/<category>/<module-name>/config/module.config.js` using `defineModuleConfig`.

### Step 3: Standardize the API Client (`utils/<name>Api.js`)
Use `http` from `@/utils/httpClient`. Normalize params and support standard CRUD endpoints:
```javascript
import { http } from '@/utils/httpClient';
import { MY_MODULE_CONFIG } from '../config/module.config';

const BASE = MY_MODULE_CONFIG.apiBasePath;

export const myModuleApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) {
      resolvedParams.company_id = params.companyId;
      delete resolvedParams.companyId;
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },
  get: (params = {}) => http.get(`${BASE}/`, { params }),
  getById: (id) => http.get(`${BASE}/${id}/`),
  create: (data) => http.post(`${BASE}/`, data),
  update: (id, data) => http.put(`${BASE}/${id}/`, data),
  delete: (id) => http.delete(`${BASE}/${id}/`),
  submit: (id) => http.post(`${BASE}/${id}/submit/`),
  cancel: (id, data) => http.post(`${BASE}/${id}/cancel/`, data),
  getHistory: (id) => http.get(`${BASE}/${id}/history/`),
};

export default myModuleApi;
```

### Step 4: Table Configuration Hook (`hooks/use<Name>TableConfig.js`)
Define columns and actions in a dedicated hook. **Never define 40+ lines of column objects inline inside `page.jsx`**.
```javascript
import { useMemo } from 'react';
import { StatusBadge, TableLink, formatDateText, formatCurrency } from '@/core';

export function useMyModuleTableConfig({ basePath } = {}) {
  const columns = useMemo(() => [
    {
      key: 'id',
      label: 'ID',
      render: (val) => <span className="font-monospace fw-semibold">#{val}</span>,
    },
    {
      key: 'title',
      label: 'Title',
      render: (val, row) => (
        <TableLink basePath={basePath} id={row?.id} subText={row?.code}>
          {val}
        </TableLink>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (val) => formatCurrency(val),
    },
    {
      key: 'status_display',
      label: 'Status',
      render: (val) => <StatusBadge value={val} />,
    },
    {
      key: 'created_at',
      label: 'Created At',
      render: (val) => formatDateText(val),
    },
  ], [basePath]);

  return { columns };
}

export default useMyModuleTableConfig;
```

> [!IMPORTANT]
> **ACTIONS INHERITANCE PROTOCOL:**
> - The table configuration hook (`use<Name>TableConfig.js`) is responsible **solely** for column definitions, cell formatters, badges, and renderers.
> - It must **return only `{ columns }`**.
> - **NEVER re-export `actions` from `useTableConfig`** (e.g. `const actions = MY_CONFIG.listActions; return { columns, actions };`).
> - Table actions belong exclusively in `config/module.config.js` under `listActions: [...]`.
> - `CrudListPage` automatically inherits `listActions` from `crud.config.listActions`. Passing `actions={actions}` in `page.jsx` is redundant boilerplate.

### Step 5: Form Configuration & Zod Validation
Create `config/form.config.js` (refer to Section 5.2 / Section 6.3).

### Step 6: Detail Configuration
Create `config/detail.config.js` (refer to Section 6.2).

### Step 7: Page Containers Assembly

#### Listing Page (`page.jsx`)

##### Mode A: Declarative Listing Page (Standard Modules)
```jsx
'use client';

import { useCrudList, CrudListPage } from '@/core';
import { MY_MODULE_CONFIG } from './config/module.config';
import { myModuleApi } from './utils/myModuleApi';
import { useMyModuleTableConfig } from './hooks/useMyModuleTableConfig';
import { myModuleFormConfig } from './config/form.config';

export default function MyModuleListPage() {
  const crud = useCrudList(MY_MODULE_CONFIG, myModuleApi);
  const { columns } = useMyModuleTableConfig({ basePath: MY_MODULE_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      formConfig={myModuleFormConfig}
    />
  );
}
```
*(Note: `config` and `actions` are automatically derived from `crud.config`, eliminating the need to pass them twice.)*

##### Mode B: Listing Page with Dedicated Modals (Custom Modals / In-Modal Master Data)
```jsx
'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';
import { MY_MODULE_CONFIG } from './config/module.config';
import { myModuleApi } from './utils/myModuleApi';
import { useMyModuleTableConfig } from './hooks/useMyModuleTableConfig';
import CreateMyModuleModal from './modals/CreateMyModuleModal';
import EditMyModuleModal from './modals/EditMyModuleModal';
import MyModuleDetailsModal from './modals/MyModuleDetailsModal';

export default function MyModuleListPage() {
  const crud = useCrudList(MY_MODULE_CONFIG, myModuleApi);
  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns } = useMyModuleTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      CreateModal={CreateMyModuleModal}
      EditModal={EditMyModuleModal}
    >
      <MyModuleDetailsModal
        show={detailsModal.open}
        onHide={() => {
          detailsModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />
    </CrudListPage>
  );
}
```

> [!CAUTION]
> **NEVER Wrap Modals in Inline Closures or Inject `crud.company`:**
> ```jsx
> // ❌ FORBIDDEN ANTI-PATTERN (DO NOT DO THIS):
> CreateModal={(modalProps) => (
>   <CreateMyModuleModal
>     {...modalProps}
>     companyId={crud.company}
>     onSuccess={crud.refetch}
>   />
> )}
>
> // ✅ CORRECT DECLARATIVE ARCHITECTURE:
> CreateModal={CreateMyModuleModal}
> EditModal={EditMyModuleModal}
> ```
> 1. **Do not inject `companyId={crud.company}`:** `crud.company` is the browse filter bar value, NOT the creation context. `RHFCompanyField` inside the modal autonomously handles company solving via `useCompanySolver`.
> 2. **Do not pass `onSuccess={crud.refetch}`:** `CrudListPage`'s internal `handleCreate` / `handleEdit` already handles API dispatch, loading states, toasts, modal closing, and query invalidation automatically.
> 3. **Pass component references directly:** Pass `CreateModal={CreateMyModuleModal}` and `EditModal={EditMyModuleModal}` as direct component identifiers.

#### Dedicated Details Page (`[id]/page.jsx` - Archetype A)
```jsx
'use client';

import { CrudDetailsPage } from '@/core';
import { MY_MODULE_CONFIG } from '../config/module.config';
import { myModuleDetailConfig } from '../config/detail.config';
import { myModuleFormConfig } from '../config/form.config';
import { myModuleApi } from '../utils/myModuleApi';

export default function MyModuleDetailsPage() {
  return (
    <CrudDetailsPage
      config={MY_MODULE_CONFIG}
      detailConfig={myModuleDetailConfig}
      formConfig={myModuleFormConfig}
      api={myModuleApi}
    />
  );
}
```

### Step 8: Automated Contract Testing
Create `__tests__/<name>.test.js` using the standardized test kit (refer to Section 10).

---

## 8. Universal Engines (Listing, Details, Sub-Tables, Tabs, Tab Sub-Modules, Enterprise Bulk Upload)

### 8.1 Universal Listing Engine (`CrudListPage` & `useCrudList`)
* **Features:** Automatic TanStack Query integration, caching, pagination, debounced search, cascading filters driven by `filterKeys`, modal management, and RBAC action permissions.
* **Filter Bar:** Declaring `filterKeys: ['location', 'department', 'status']` in `module.config.js` automatically renders the responsive filter panel, propagates `optionalDependencies` between dependent filters (e.g., `location` → `department`), and auto-resets downstream filters when a parent filter changes (including Attendance regularization static lookup `requested_status` -> `attendance_choices`, cascading `employee` and `designation_id` optional dependencies on `location_id`/`department_id`, and functional date filter bounds such as `attendance_date` with `max: () => todayDhaka()`).
* **Empty State:** Resolves declaratively from `config.emptyText` with automatic fallback to `"No <modelName> found."`, eliminating ad-hoc string props in `page.jsx`.
* **Automatic Config Inheritance:** `CrudListPage` automatically inherits `config` from `crud.config`, eliminating redundant `config={CONFIG}` props in `page.jsx`.
* **Embedded Tab Support:** Pass `title={false}` and `viewportLocked={false}` to `<CrudListPage />` when rendering a listing inside a `<CrudTabs />` hub to avoid duplicate page headings; declare `formGuideId` in `module.config.js` when a shared Create/Edit modal uses a single guidance prefix (e.g. `overtime.type.form`).
* **Automatic Icon Resolution:** `CrudListPage` automatically resolves the table header icon from `config.icon || config.titleIcon`, eliminating redundant `titleIcon="..."` props in `page.jsx`.
* **Creation Redirection Feedback (`CrudRedirectOverlay`):** Upon record creation, `CrudListPage` automatically triggers `NProgress.start()` and renders `CrudRedirectOverlay` with visual loading indicators and informative status while Next.js routes to the details page (only when hasDetailsPage is enabled; modal-only modules with hasDetailsPage: false stay in place and refetch), preventing UI lockup and broken redirects.
* **Declarative Guidance Propagation:** Setting `guideId` (and optional `guideFilterAliases`) in `module.config.js` or on `<CrudListPage>` automatically propagates `data-guide` anchors to `CrudFilterPanel` (`<id>.filters.company` & every `filterKey`), `CrudHeaderActions` (`.create`, `.reset`, `.more`), `SmartTableSection` (`<id>.list`, `.search`, `.pagination`), and Create/Edit modals (`<id>.create`, `<id>.edit`).
* **Server Validation Mapping:** Both `handleCreate` and `handleEdit` automatically map backend 400 validation errors via `applyServerErrors` when an RHF `form` instance is provided (e.g., `CrudFormModal`) and fall back to backend error toast messages.

### 8.2 Universal Details Engine (`CrudDetailsPage` & `useCrudDetails`)
* **Features:** Automatic permission checks, status resolution, summary stat cards, auto-wired edit and workflow action modals (`submit`, `cancel`, `reverse`, `delete`), and record history logs.
* **Declarative Guidance Propagation:** Setting `guideId` and `statsGuideAnchor` in `detail.config.js` (plus per-section `guideAnchor` on section descriptors and `guideAnchor` on `CrudTabs` descriptors) automatically propagates `data-guide` anchors to `DetailsHeader` (`<id>.header`), the KPI stats strip, each `DetailsCard`, tab links, and the Edit modal (`<id>.edit`, or a custom `editGuideId` declared on `detail.config.js` such as `attendance-regularization/detail.review`).
* **Custom Back Navigation for Tabbed Hubs:** Set `fallbackUrl` in `detail.config.js` (or `detailsFallbackUrl` in `module.config.js`) so details pages linked from a tabbed hub navigate back to the exact tab URL (e.g. `/attendance/overtime?tab=overtime-record`).
* **Safe Edit Submit Contract:** `handleEditSubmit` standardizes single-argument `onSubmit(payload)` (and `(payload, form)` from `CrudFormModal`), while guarding legacy 2-argument `(id, payload)` / `(payload, id)` callers so payload objects are never mistakenly passed as URL IDs.

### 8.3 Universal Sub-Table Engine (`CrudSubTable` & `useSubTableState`)
Used for child grids inside detail views (e.g. exempt employees, installment schedules, item breakdowns).
* **Automatic URL Namespacing:** Generates `${tableKey}_page`, `${tableKey}_page_size`, and `${tableKey}_search` query parameters to prevent collisions with the parent page.
* **Dedicated Hook Convention:** Store sub-table columns in `hooks/use[SubTable]TableConfig.js`.
* **Guidance Anchors:** Pass `guideId` to `<CrudSubTable guideId="..." />` to attach `data-guide` directly to the sub-table card.

```jsx
// Inside [id]/page.jsx or sub-tab
const tableConfig = useExemptEmployeesTableConfig({ onRemove: handleRemove });
const subTableState = useSubTableState('exempt_employees', { data: record?.exempted_employees });

<CrudSubTable
  tableKey="exempt_employees"
  data={subTableState.paginatedData}
  tableConfig={tableConfig}
  state={subTableState}
  handlers={subTableState.handlers}
/>
```

### 8.4 Universal Tab Engine (`CrudTabs` & `useTabNavigation`)
Used for tabbed screens in details views, management hubs, and multi-CRUD listings.

#### 1. Non-Destructive URL Preservation
* Switching tabs strictly retains all parent search queries, company filters (`company_id`), and sub-table page numbers (`${tableKey}_page`).
* Supports hierarchical nested tabs: primary tabs (`?tab=details`) and secondary child tabs (`?sub_tab=history`) without collision.

#### 2. Autonomous RBAC Validation & Security Fallback
* Every tab evaluates permissions before rendering. If a user deep-links into an unauthorized tab (e.g. `?tab=sensitive`) or an invalid tab name, `useTabNavigation` automatically replaces the URL with the first permitted tab instead of rendering a blank view.

#### 3. The 2 Permission Scopes (Inherited vs. Separate Feature)
* **Inherited Permission (Default):** If no `feature` is declared on the tab descriptor, it automatically inherits the parent module's `can`. If the parent page is accessible, the tab is accessible.
* **Separate Feature Permission (Independent RBAC):** If a tab accesses a restricted domain (e.g., *Compensation* inside Employee Details, or *Company Holidays* vs *Employee Holidays* in a Hub), declare `feature: FEATURE_KEYS.XYZ`. The tab engine automatically verifies rights via `permissionStore.canAccess(tab.feature)` and passes that feature's scoped `tabCan` directly to the tab component.

#### 4. Tab Actions & Permission Gating Protocol
Tab actions must never assume parent permissions. Every action must evaluate against that specific tab’s scoped permission context (`tabCan`):
* **Dual Permission Check:** An action is rendered only if: `RBAC_allowed (tabCan[action.permission]) && record_constraint_allowed (record[action.recordKey] !== false)`.
* **Declarative Actions (`tab.actions = [...]`):** Tabs can declare their own action list. Buttons render on the tab bar header with auto-wired permissions and confirmation modals.
* **Functional Action Slot (`tab.headerActions`):** For custom controls, provide a function receiving `{ record, can, tabCan, parentCan, reload }`.
* **Separation of Concerns:** Main lifecycle actions (Approve, Reject, Delete record) stay in `DetailsHeader`; tab-specific domain actions (Upload Document, Assign Employees, Export Schedule) stay on the tab bar.

#### 5. Strict Folder Convention for Tabs
* Complex tab contents belong in `tabs/[tabKey]/` with dedicated view components (`[TabKey]Tab.jsx`).
* Sub-tables embedded in tabs must have their own `config/table.config.js` and use namespaced `CrudSubTable`.

### 8.5 Universal Tab Sub-Module Engine (`CrudTabTable`, `useCrudTab`, and `defineTabConfig`)
Used for child collections, nested sub-modules, and embedded detail tabs (e.g. *Collection Records, Disbursements, Assigned Employees, Recovery Schedules*).
Brings full architectural symmetry with `CrudListPage` to tab-level views, eliminating 400+ lines of imperative boilerplate per tab down to ~25 lines.

#### 1. Symmetrical Sub-Module Directory Convention
```text
tabs/
└── [tabKey]/
    ├── config/
    │   ├── tab.config.js       # Declarative tab descriptor (defineTabConfig)
    │   └── table.config.js     # Columns only (useTableConfig returning { columns })
    ├── modals/                 # (Optional) Modals if Mode B custom layout needed
    │   ├── Create[Tab]Modal.jsx
    │   └── Edit[Tab]Modal.jsx
    └── [TabKey]Tab.jsx         # Symmetrical view container (~25 lines via CrudTabTable)
```

#### 2. Declarative Tab Descriptor (`config/tab.config.js`)
```javascript
import { defineTabConfig, HEADER_ACTIONS, LIST_ACTIONS } from '@/core';
import { FEATURE_KEYS } from '@/config/featuresRegistry';

export const MY_TAB_CONFIG = defineTabConfig({
  key: 'my-tab-key',
  featureName: FEATURE_KEYS.MY_TAB_FEATURE, // Scoped RBAC key
  modelName: 'Tab Item',
  recordLabel: 'name',
  parentKey: 'header_id',                   // Foreign key automatically passed to queries & payloads

  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.BULK_UPLOAD, HEADER_ACTIONS.EXPORT],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],

  requiresParentEdit: true,                 // Dual-gating: mutations auto-disabled if parentRecord.can_edit === false
  searchable: true,
  searchPlaceholder: 'Search items...',
  defaultPageSize: 20,
  emptyText: 'No items recorded.',
});

export default MY_TAB_CONFIG;
```

#### 3. Declarative Tab Component (`[TabKey]Tab.jsx`)
```jsx
'use client';

import React from 'react';
import { CrudTabTable } from '@/core';
import { MY_TAB_CONFIG } from './config/tab.config';
import { useMyTabTableConfig } from './config/table.config';
import { myTabApi, myTabBulkApi } from '../../utils/myTabApi';
import CreateMyTabModal from './modals/CreateMyTabModal';
import EditMyTabModal from './modals/EditMyTabModal';

export default function MyTab({ record, reload }) {
  const { columns } = useMyTabTableConfig();

  return (
    <CrudTabTable
      config={MY_TAB_CONFIG}
      api={myTabApi}
      parentRecord={record}
      columns={columns}
      CreateModal={CreateMyTabModal}
      EditModal={EditMyTabModal}
      bulkUpload={myTabBulkApi} // Standard Bulk API covering Excel, CSV, JSON
      onMutationSuccess={reload}
    />
  );
}
```

#### 4. Automatic Action & Permission Handling:
- **`CREATE`**: Auto-hidden if `!tabCan.create || (requiresParentEdit && !parentRecord.can_edit)`. Injects `{ [parentKey]: parentRecord.id }` into creation payload.
- **`EDIT`**: Evaluates `tabCan.update && (!requiresParentEdit || parentRecord.can_edit) && (row.can_edit !== false)`. Wires `editModal.show()` with selected row.
- **`DELETE`**: Evaluates `tabCan.delete && (!requiresParentEdit || parentRecord.can_edit) && (row.can_delete !== false)`. Triggers `ActionConfirmModal` -> calls `api.delete(row.id)` -> shows toast -> reloads.
- **`HISTORY`**: Auto-hidden if `!tabCan['audit-view']`. Triggers `RecordHistoryModal` for `row.id`.
- **`BULK_UPLOAD`**: Evaluates format permissions (`tabCan.bulkUploadExcel || tabCan.bulkUploadCsv || tabCan.bulkUploadJson`) and parent edit state (`!requiresParentEdit || parentRecord.can_edit`). Automatically renders the standard global `<BulkActionsDropdown>` and connects to the global multi-format `BulkUploadModal` covering **Excel (.xlsx)**, **CSV (.csv / .zip)**, and **JSON (.json)** with background validation and two-phase review.

### 8.6 Enterprise Multi-Format Bulk Upload Engine (`BulkUploadModal`, `BulkJobHistoryModal`, `BulkActionsDropdown`, `createBulkApi`, & `BULK_FORMATS`)
The ERP architecture standardizes all bulk uploads on a single, enterprise-grade multi-format engine located in `@/components/bulk` and exposed via `@/core`.
Ad-hoc, single-format file uploaders or raw string tokens (such as `'bulk-upload'`) are strictly prohibited.

#### 1. The 3 Supported Enterprise Formats (`BULK_FORMATS`)
Bulk operations natively support three formats declared via `BULK_FORMATS`:
1. **Excel (`.xlsx` / `BULK_FORMATS.xlsx`)**: Standard spreadsheet with embedded validation and dynamic dropdown lists generated from company metadata.
2. **CSV (`.csv` or `.zip` / `BULK_FORMATS.csv`)**: Packaged as a `.zip` archive containing the template `.csv` alongside reference lookup files for relational IDs.
3. **JSON (`.json` / `BULK_FORMATS.json`)**: Intended for automated or programmatic imports with embedded schema definitions and reference datasets.

#### 2. The 4-Stage Asynchronous Job Workflow (`useBulkUploadJob`)
The bulk upload lifecycle is driven entirely by backend job status polling to eliminate UI desynchronization:
1. **`choose`**: Format selection (`xlsx`, `csv`, `json`), spec selector (if the feature defines multiple schemas), live sample template download (`downloadTemplate`), and optional strict mode configuration.
2. **`working`**: Upload dispatch returning HTTP 202 Accepted. The background worker parses, validates, and stages records while the client displays animated progress.
3. **`review` (Two-Phase Safety Guarantee)**: **No records are written to the database until explicit user confirmation.** The modal renders an interactive review table detailing valid rows vs. rejected rows with inline column error explanations. The user can import valid rows, abort, or fix rejected rows.
4. **`done`**: Displays final success counts, error reports, and triggers automatic table refresh (`onCompleted` / `onMutationSuccess`).

#### 3. The API Factory (`createBulkApi`) & Dual-Backend Routing
Every module or sub-module with bulk upload capabilities defines its client using `createBulkApi(basePath, baseUrlOrOptions)`:
```javascript
import { createBulkApi } from '@/core';

// Automatically routes to HRM BaseURL (port 8000) based on domain/path
export const messFoodingBulkApi = createBulkApi('/api/mess-fooding/mess-fooding-debited/bulk');

// Automatically routes to ERP_BASE_URL (port 4000) based on ERP prefix
export const uomBulkApi = createBulkApi('/api/inventory-management/uom/bulk');
```

> [!IMPORTANT]
> **Dual-Backend Microservice Routing Protocol (HRM vs ERP):**
> * **HRM Backend (`BaseURL` - Port 8000):** Hosts workforce modules including `mess-fooding`, `employee`, `service_payroll`, `salary`, `attendance`, `loan`, `investment`, `offboarding`, and `business_company`.
> * **ERP Backend (`ERP_BASE_URL` - Port 4000):** Hosts supply chain & project modules including `inventory-management`, `procurement`, `requisition-management`, `project-management`, `accounting`, `vendor-management`, etc.
> * **Automatic Domain Resolution (`resolveBulkBaseUrl`):** `createBulkApi` does NOT blindly hardcode port 4000. It dynamically inspects `basePath` against `ERP_PATH_PREFIXES`. Non-ERP routes default to `BaseURL` (port 8000).
> * **Declarative Tab Propagation:** `defineTabConfig` automatically attaches `isHrm` based on the module's domain in `FEATURES_REGISTRY`. `CrudTabTable` uses `config.isHrm` to pass the correct `defaultBaseUrl` (`isHrm ? BaseURL : ERP_BASE_URL`) to all bulk operations.

This factory standardizes all bulk endpoints (`/options/`, `/template/{format}/`, `/upload/{format}/`, `/{jobId}/status/`, `/{jobId}/rows/`, `/{jobId}/commit/`, `/{jobId}/cancel/`, `/{jobId}/errors/`, `/history/`).

#### 4. Automatic Format-Level Permission Gating
Bulk upload integrates with the central RBAC system using format-level tokens from `PERMISSIONS`:
- **`PERMISSIONS.BULK_UPLOAD_EXCEL`** (`audit:bulk_upload_excel`): Format-level gate for Excel.
- **`PERMISSIONS.BULK_UPLOAD_CSV`** (`audit:bulk_upload_csv`): Format-level gate for CSV.
- **`PERMISSIONS.BULK_UPLOAD_JSON`** (`audit:bulk_upload_json`): Format-level gate for JSON.

> [!TIP]
> **Automatic Rendering Standard:**
> You do **NOT** need to manually declare `HEADER_ACTIONS.BULK_UPLOAD` in configs!
> Both `CrudListPage` and `CrudTabTable` evaluate format permissions:
> ```javascript
> const canBulkUpload = Boolean(can.bulkUploadExcel || can.bulkUploadCsv || can.bulkUploadJson);
> ```
> Whenever the user holds **ANY** of the format permissions, `<BulkActionsDropdown>`, `<BulkUploadModal>`, and `<BulkJobHistoryModal>` are **AUTOMATICALLY RENDERED**!
> Set `bulkUpload: false` in config only if you wish to explicitly disable bulk upload for that entity.

#### 5. Declarative Wiring in `CrudListPage` and `CrudTabTable`
Both listing pages and tab sub-modules auto-resolve the bulk API and manage all modal lifecycles with zero boilerplate:

**In Listing Pages (`CrudListPage`):**
```jsx
// src/app/(admin)/my-module/page.jsx
<CrudListPage
  config={MY_MODULE_CONFIG}
  crud={crud}
  columns={columns}
  // Auto-resolves bulk client from crud.api.bulk, crud.api.basePath, or config.apiBasePath
  // Auto-renders BulkActionsDropdown, BulkUploadModal, and BulkJobHistoryModal if permitted
/>
```

**In Tabs (`CrudTabTable`):**
```jsx
// src/app/(admin)/my-module/tabs/my-tab/MyTab.jsx
<CrudTabTable
  config={MY_TAB_CONFIG}
  api={myTabApi}
  parentRecord={record}
  columns={columns}
  // Auto-resolves bulk client from api.bulk, api.basePath, or bulkUpload prop
  // Auto-renders BulkActionsDropdown, BulkUploadModal, and BulkJobHistoryModal if permitted
  onMutationSuccess={reload}
/>
```

### 8.7 Universal Report Hub Engine (`ReportHubPage`, `defineReportConfig`, & `createReportApi`)
Used for Archetype C reporting modules (e.g. *Leave Reports, Loan Reports, Salary Advance Reports, Attendance Reports*). Eliminates all redundant props and boilerplate, tying the backend section-spec report engine directly to the central features registry.

#### 1. The Declarative Config (`defineReportConfig`)
Inherits metadata (`title`, `subName`, `isHrm`, `url`) from `FEATURES_REGISTRY`. Automatically resolves `companyNameKey` (`'name'` for HRM vs `'company_name'` for ERP) and standardizes permissions to `['view', 'export']`.
```javascript
// config/module.config.js
import { defineReportConfig, FEATURE_KEYS } from '@/core';

export const LEAVE_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.LEAVE_REPORTS, {
  apiBasePath: '/api/service_leave_management/reports',
  guideId: 'leave-reports',
  catalogueBlurb: 'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook.',
});

export default LEAVE_REPORTS_CONFIG;
```

#### 2. The Standardized API Client (`createReportApi`)
Defines the report endpoints using the shared factory:
```javascript
// utils/leaveReportApi.js
import BaseURL from '@/components/utils/BaseURL';
import { createReportApi } from '@/core';
import { LEAVE_REPORTS_CONFIG } from '../config/module.config';

export const REPORTS_BASE_PATH = LEAVE_REPORTS_CONFIG.apiBasePath;
export const leaveReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL });
export default leaveReportApi;
```

#### 3. The 8-Line Page Container (`ReportHubPage`)
`ReportHubPage` auto-wires the config, resolves `reportApi`, connects the guidance guide, and renders the section-spec catalogue, filters, preview tables, and PDF/Excel export bars:
```jsx
// page.jsx
'use client';

import { ReportHubPage } from '@/core';
import { LEAVE_REPORTS_CONFIG } from './config/module.config';
import { leaveReportApi } from './utils/leaveReportApi';

export default function LeaveReportsPage() {
  return <ReportHubPage config={LEAVE_REPORTS_CONFIG} reportApi={leaveReportApi} />;
}
```

### 8.8 Multi-Line Document Engine (Archetype D)
Standardizes transactional line-item documents (`GRN`, `Material Issue`, `Vouchers`, `PO`, `Vendor Bills`, `Quotations`, `Sales Orders`, `Invoices`, `BOM`, `Production Orders`, `Construction IPC/RA/VO/Contracts`):
* **Form Line Grid:** `RHFLineItemsGrid` binds `useFieldArray` columns (dropdowns, decimals, readonly calculated cells, add/remove rows) inside `CrudModal` with live `erpMoney` calculations (no floating-point drift).
* **Detail Line Table & Totals:** `CrudDocumentLinesSection` + `DocumentTotalsCard` (supports commercial subtotal/discount/tax/grand total and balanced Dr/Cr journal totals).
* **GL & Attachments:** `AccountingTraceCard` (clickable posted/reversed voucher trail), `GLPreviewPanel` (dry-run pre-posting GL impact preview), `DocumentAttachmentsSection` (standard upload/preview/delete attachments), and `WorkflowActionModal` (standardized reason/date modal for cancel/reverse/reject/void transitions).
* **Timezone-Safe Dates:** Always initialize form dates with `todayDhaka()` from `@/core` — never `new Date().toISOString().slice(0, 10)`.

### 8.9 Multi-Tab & Hierarchical Workspace Hub Engine (Archetype E)
`CrudWorkspaceHub` + `useWorkspaceScope()` standardizes every multi-tab module and project workspace:
* Runs a single combined `useBulkPagePermissions` check across parent + tab features.
* Owns autonomous company scope (`companyScope={{ utilsApi, urlKey, autoSelectFirst, syncUrl }}`), optional `projectCode` / `record`, KPI `stats`, and 1-level (`?tab=`) or 2-level (`?tab=&sub_tab=`) URL routing with auto-fallback.
* **Zero React Remount Guarantee:** Pass stable component references (`component: MyTab`) or `render: (ctx) => ...` — never inline `component: () => ...`.

### 8.10 Company-Singleton Configuration Engine (Archetype F)
`CrudConfigPage` + `useCrudConfig` handles per-company singleton configuration records (`Sales`, `Production`, `Procurement GL`, `Payroll GL`):
* Automatically detects backend `-1` sentinel placeholder rows (`SENTINEL_UNCONFIGURED_ID`), displays an unconfigured prompt, hydrates company-scoped dropdown lookups, toggles read/edit mode, and supports embedded panel mode inside hubs.

### 8.11 Hierarchical Tree & Grouped List Engine (Archetype G)
`CrudTreeListPage`, `CrudTreeTable`, `CrudGroupedTable`, and `useLazyTree` replace legacy `TreeTableView` and `GroupedSmartTableSection`:
* Supports lazy child branch expansion, flat-to-tree normalization (`buildTreeFromFlat`), search expansion, grouped section tables (`groupRootsBy` / `groupRecordsBy`), and unified `CrudListPage` `viewMode="tree" | "grouped"` rendering.

### 8.12 Specialized Interactive Workbench Engine (Archetype H)
`CrudWorkbenchPage` + `useWorkbenchScope()` provides the unified shell for domain-specialized canvases and workbenches (`Collections`, `Requisition Summarizer`, `Daily Site Requisitions`, `Portfolio Cockpit`, `AI Insights`):
* Handles RBAC via `ModuleGuard`, optional autonomous `companyScope` via `useCompanySolver` (with ref-stabilized `utilsApi`), `KpiStrip`, `filterBar`, header actions, and URL sync while giving full canvas freedom to the workbench body.

---

## 9. Strict Safety & Contract Integrity Rules

Every refactored module must strictly adhere to the following zero-compromise rules:

| Rule | Violation Example | Correct Modern Pattern |
|---|---|---|
| **1. Zero Guessing Ladders** | `record?.name \|\| record?.title \|\| record?.label \|\| '—'` | `record?.name` (Bind explicitly to contract schema) |
| **2. Zero Coercion Ladders** | `parseFloat(x) \|\| 0` or `record.id \|\| 1` | Strict coercion in Zod (`z.coerce.number()`) or backend contract |
| **3. Single Master Source** | `import AppButton from '@/components/ui/AppButton'` | `import { AppButton } from '@/core'` |
| **4. Strict Backend Flags** | `const canEdit = record.status === 'Draft'` | `const canEdit = row.can_edit` (Respect backend permission flags) |
| **5. Dynamic Backend Toasts** | `showToast('Failed to save', 'danger')` | `showToast(data?.detail \|\| data?.message \|\| data?.msg, 'danger')` |
| **6. No Raw Form Controllers**| Manual `<Controller render={...} />` in pages | Use `@/core` RHF inputs (`RHFTextInput`, `RHFDropdown`, etc.) |
| **7. Sub-Table Namespacing** | Plain `page=1` query param for child table | Namespaced `${tableKey}_page` via `useSubTableState` |
| **8. Autonomous Company & Direct Modal References** | `CreateModal={(props) => <Modal {...props} companyId={crud.company} onSuccess={crud.refetch} />}` | `CreateModal={MyModal}` (Direct component reference; modal autonomously uses `<RHFCompanyField utilsApi={api.getUtils} />`) |
| **9. Actions Single Source of Truth** | `useTableConfig` returning `{ columns, actions }` + `CrudListPage actions={actions}` | `useTableConfig` returns `{ columns }`; `CrudListPage` automatically derives `listActions` from `crud.config` |
| **10. Details Actions Single Source of Truth** | Independent duplicate action arrays declared across both `module.config.js` and `detail.config.js` | `module.config.js` defines `detailsActions`; `detail.config.js` references `<MODULE>_CONFIG.detailsActions` |
| **11. Tab Permission & Action Scoping** | Action or tab assuming parent permissions blindly | Declare `feature` for independent domains; tab actions evaluate against scoped `tabCan` |
| **12. Tab Sub-Module Architecture** | 400+ lines of ad-hoc `useState`, manual modals, and raw `api.delete` in tab components | Use `defineTabConfig` + `CrudTabTable`; declare actions in `tab.config.js` (~25 lines per tab) |
| **13. Enterprise Bulk Upload Protocol** | Raw `'bulk-upload'` string literals, single-format ad-hoc modals, or raw `<input type="file">` | Use `HEADER_ACTIONS.BULK_UPLOAD`, `createBulkApi(basePath)`, and the global `BulkUploadModal` supporting Excel, CSV, and JSON (pass `bulkUpload.extraItems` / `inDrawer` / `guideId` for module-specific bulk actions like Bulk Update inside `BulkActionsDropdown`) |

---

## 10. Automated Contract Testing Suite (`__tests__/`)

Every refactored module must include a contract test in `__tests__/<name>.test.js` using `@/__tests__/testKit`:

```javascript
import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { SALARY_GRADE_CONFIG } from '../config/module.config';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { salaryGradeSchema, editSalaryGradeSchema } from '../config/form.config';

describe('Salary Grade Module Contracts', () => {
  // 1. Validate Module Config
  testModuleConfig(SALARY_GRADE_CONFIG);

  // 2. Validate API Contract
  testCrudApi(salaryGradeApi, { basePath: SALARY_GRADE_CONFIG.apiBasePath });

  // 3. Validate Zod Schema
  testZodSchema(salaryGradeSchema, {
    validPayload: { name: 'Grade A', min_salary: 10000, max_salary: 20000 },
    invalidCases: [
      { description: 'missing name', payload: { name: '', min_salary: 10000, max_salary: 20000 }, expectedPath: 'name' },
      { description: 'negative min_salary', payload: { name: 'Grade A', min_salary: -10, max_salary: 20000 }, expectedPath: 'min_salary' },
    ],
  });

  // 4. Custom Unit Tests
  it('allows valid payload in edit schema', () => {
    const res = editSalaryGradeSchema.safeParse({ name: 'Updated Grade', min_salary: 12000, max_salary: 25000 });
    expect(res.success).toBe(true);
  });
});
```

### 10.1 Automated Full-App Architecture Compliance Guard (`src/__tests__/erpArchitectureGuard.test.js`)
Every ERP route module across all 11 ERP domains (`VERIFIED_MODULES`), all Platform/Auth domains, and **100% of all 13 HRM domains** are permanently locked inside `src/__tests__/erpArchitectureGuard.test.js`. The guard programmatically enforces:
* **100% ERP, Platform & HRM Domain Coverage:** Walks every route directory across all 11 ERP domains (failing CI if any new ERP module is added outside `VERIFIED_MODULES`), all Platform/Auth routes, and all 13 HRM domains (`attendance`, `business-company`, `core-hr`, `employees`, `erp-signatory`, `investment`, `leave-management`, `loan`, `mess-fooding`, `offboarding`, `payroll`, `salary`, `salary-appraisal`).
* **Architecture-Specific Contracts (A–H):** Verifies every locked module renders its declared `@/core` engine (`CrudListPage`, `ReportHubPage`, `RHFLineItemsGrid`/`CrudDocumentLinesSection`, `CrudWorkspaceHub`, `CrudConfigPage`, `CrudTreeListPage`/`useLazyTree`, `CrudWorkbenchPage`) and bans imperative shell leaks.
* **Permanent `src/legacy/` Purge & Zero Legacy Regressions:** Asserts that `src/legacy/` and all 8 retired shim/guard files (`CompanyFilter`, `SearchableCheckboxList`, `TextFormInput`, `TextAreaFormInput`, `RHFCompanyFilter`, `useCompanyFilter`, `PageAccessGuard`, `ModuleStateGuard`) do not exist anywhere on disk, bans their symbols across `src/app/`, `src/components/`, `src/core/`, and `src/hooks/`, restricts the 3 deprecated `planning-forecasting`-only hooks (`useFetchList`, `useDependencyDropdowns`, `useModuleFilters` in `src/hooks/`) strictly to `src/app/(admin)/planning-forecasting/`, and blocks `@hookform/resolvers/zod`, raw `fetch()`, HRM `http` in ERP files, raw `<Modal>`, raw `<Form.Select>`, `react-hot-toast`, `window.location.reload`, and UTC `toISOString().(slice|split)`.
* **Core Barrel Validation:** Verifies every named import from `@/core` across `src/app/(admin)` resolves to a real export and confirms retired `RHFCompanyFilter` is no longer exported from `@/core`.

---

## 11. Pre-Commit Sign-Off Checklist

Before considering any module refactor complete, verify every item in this checklist:

- [ ] **Feature Registration:** Feature key and permissions registered in `src/config/featuresRegistry.js`.
- [ ] **Master Imports:** 100% of core components, hooks, formatters, and RHF inputs imported from `@/core`.
- [ ] **The 3 Configs:** `config/module.config.js`, `config/detail.config.js`, and `config/form.config.js` properly configured.
- [ ] **Details Actions Single Source of Truth:** `detailsActions` declared once in `module.config.js`; `detail.config.js` references `<MODULE>_CONFIG.detailsActions` (zero duplicate action arrays).
- [ ] **Table Config Hook Simplicity:** `use<Name>TableConfig` returns only `{ columns }`. Does not re-export `actions` or import `module.config.js`. `CrudListPage` automatically inherits `listActions` from `crud.config`.
- [ ] **Form Inputs:** No manual `<Controller>` boilerplate; standard forms powered by `form.config.js` or `<CrudModal />` + `@/core` RHF inputs.
- [ ] **Modal Component References & Autonomous Company:** `CreateModal` and `EditModal` passed directly as component references to `CrudListPage` (zero inline closures). No manual `companyId={crud.company}` or `onSuccess` props passed; company selection is handled autonomously inside modals via `RHFCompanyField`.
- [ ] **Dropdown Integration:** Dropdowns hook into `DROPDOWN_REGISTRY` and properly handle company filtering and cascading resets.
- [ ] **Sub-Table Protocol:** Any child tables use `useSubTableState` and `CrudSubTable` with URL namespacing.
- [ ] **Tab Protocol & Namespacing:** Any tabbed layouts use `CrudTabs` with RBAC fallback and non-destructive URL preservation. Any child tables inside tabs use `useSubTableState` and `CrudSubTable` with namespaced URL query parameters.
- [ ] **Tab Registry & Permission Scoping:** Tabs declared in `detailConfig.tabs` or hub config; independent domains declare `feature: FEATURE_KEYS.XYZ`; tab actions evaluate against scoped `tabCan` rather than raw parent permissions.
- [ ] **Zero Arbitrary Fallbacks:** No `|| '—'`, `|| 0`, or `|| 1` defensive guessing ladders.
- [ ] **Backend Permission Flags:** Workflow actions strictly conditioned on backend flags (`can_edit`, `can_submit`, `can_cancel`).
- [ ] **Dynamic Toasts:** Toasts display real backend error/success messages.
- [ ] **Enterprise Bulk Upload Protocol:** If bulk upload is supported, use `HEADER_ACTIONS.BULK_UPLOAD`, `createBulkApi(basePath)`, and the global multi-format `BulkUploadModal` supporting Excel, CSV, and JSON (no raw string literals or ad-hoc file uploaders).
- [ ] **Green Tests & Architecture Guard:** Full Vitest suite (`npx vitest run`) including `src/__tests__/erpArchitectureGuard.test.js` passes with zero violations, and every new ERP module is registered in `VERIFIED_MODULES`.
- [ ] **Global Setup Synchronization:** If any global file (`@/core`, `featuresRegistry`, `dropdownRegistry`, `httpClient`, etc.) was modified, **this guide has been updated in the same commit**.

