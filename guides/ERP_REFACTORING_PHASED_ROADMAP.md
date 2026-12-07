# ERP Refactoring Phased Execution Roadmap (Phases 0–8)

> **STATUS:** Living Execution Plan — **Phase 0 ✅ • Phase 1 ✅ • Phase 2 ✅ (PR 2A–2D ✅) • Phase 3 ✅ (PR 3A–3C ✅) • Phase 4 ✅ (PR 4A–4C ✅)** | **Phase 5–Phase 8 Ready for Execution**  
> **COMPANION GUIDES:**
> - [ERP_REFACTORING_MASTER_PLAN.md](./ERP_REFACTORING_MASTER_PLAN.md) — Architecture, verified `sifat_erp` backend `MetadataBuilder` / `/lookups/` diagnosis, and complete module-by-module inventory.
> - [ERP_MODULE_REFACTORING_PLAYBOOK.md](./ERP_MODULE_REFACTORING_PLAYBOOK.md) — Hands-on code recipes, backend quirk workarounds, Vitest templates, and PR sign-off checklist.
> - [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md) — Core `@/core` standards and Living Catalog (synced with Phase 0).
>
> **TOTAL SCOPE:** **11 ERP Menus** (1,211 files / ~235,439 LOC / 201 route pages) + **2 Platform Admin Menus** (29 files / 6,649 LOC) + **Full Legacy Hook/Component Retirement**, structured into **9 Phases / 28 Focused PRs**.

---

## Master Phase Dependency Map

```mermaid
flowchart TB
    P0["Phase 0: @/core ERP Foundation ✅ DONE\n(erpHttp, normalizers, dual-protocol dropdowns,\nERP workflow verbs, bulk routing, testKit)"]

    P1["Phase 1: Pilots & Quick Wins ✅ DONE (4 PRs • ~17.8k LOC)\n1A erp-signatory • 1B 8 Report Hubs\n1C requisition-mgmt • 1D vendor-mgmt"]

    P2["Phase 2: Assets & Projects ✅ DONE (4 PRs • ~42.5k LOC)\n2A Asset Core/Logs • 2B Asset Requests/Self-Service\n2C Project Masters • 2D BOQ & Budgeting"]

    P3["Phase 3: Inventory Management (3 PRs • ~40.9k LOC)\n3A Masters & Warehouses • 3B GRN/QC/Issue\n3C Adjustments/Transfers/Stock Hub/GL Recon"]

    P4["Phase 4: Procurement & AP (3 PRs • ~22.9k LOC)\n4A Setup & RFQ/CS • 4B Purchase Order (8.7k)\n4C Vendor Bill & Vendor Adjustment"]

    P5["Phase 5: Sales & Production (3 PRs • ~11.6k LOC)\n5A Sales Masters • 5B O2C Docs & AR/Revenue\n5C Production/BOM/MRP • Retires SalesDocumentList"]

    P6["Phase 6: Accounting Core (4 PRs • ~34.6k LOC)\n6A Masters & COA Tree • 6B Bank/Recon/Cheque\n6C Vouchers/Payments/Receipts • 6D Config Wizard"]

    P7["Phase 7: Planning & Forecasting (5 PRs • ~61.4k LOC)\n7A Calendars/Analytics/Cockpit • 7B Structure\n7C Resources • 7D Construction • 7E Projects Workspace"]

    P8["Phase 8: Admin & Retirement (2 PRs • ~6.6k LOC)\n8A Permissions & Settings\n8B Retire Legacy Hooks + Full ERP E2E Sign-Off"]

    P0 --> P1
    P1 --> P2
    P1 --> P3
    P2 --> P4
    P3 --> P4
    P3 --> P5
    P4 --> P6
    P5 --> P6
    P2 --> P7
    P6 --> P8
    P7 --> P8
```

> [!TIP]
> **Parallelization Opportunities:** Once **Phase 1** validates all 4 ERP patterns (`MetadataBuilder`, nested pagination, System B `/lookups/`, and Report Hubs), **Phase 2 (Assets & Projects)** and **Phase 3 (Inventory)** can run in parallel across separate developers/branches, as can **Phase 5 (Sales & Production)** alongside **Phase 4 (Procurement)**, and **Phase 7 (Planning)** alongside **Phase 6 (Accounting)**!

---

## Executive Phase Overview & Progress Tracker

| Phase | Scope | PRs | Modules / Hubs | Footprint (LOC) | Backend Contract Focus | Status |
|---|---|---:|---:|---:|---|---|
| **Phase 0** | `@/core` ERP Foundation (`erpHttp`, normalizers, dropdowns, verbs, bulk, testKit) | 1 | Core Engine | ~1.4k diff | Unlocks System A (`MB`) & System B (`LKP`) | **✅ DONE** |
| **Phase 1** | `erp-signatory`, All 8 Report Hubs, `requisition-management`, `vendor-management` | 4 | 16 modules | ~17,800 | Validates `MB`, `MB*` + nested pagination, `LKP`, `RH` | **✅ DONE (PR 1A–1D ✅)** |
| **Phase 2** | `asset-management` (13) + `project-management` (9) | 4 | 22 modules | ~42,500 | Repairs 13 Asset `MB*` + BOQ/Budget `MB*` + 9 Bulk APIs | **✅ DONE (PR 2A–2D ✅)** |
| **Phase 3** | `inventory-management` (19 remaining modules) | 3 | 19 modules | ~40,900 | Repairs 21 `MB*` endpoints + GRN/Issue `LKP` + 7 Bulk APIs | ✅ **Done** |
| **Phase 4** | `procurement-management` (9 remaining modules) | 3 | 9 modules | ~22,900 | Repairs 9 `MB*` P2P endpoints + Bill/Adj `LKP` | **✅ DONE (PR 4A–4C ✅)** |
| **Phase 5** | `sales-management` (17) + `production-management` (9) | 3 | 26 modules | ~11,600 | System B bundled `/lookups/` + **Retires `SalesDocumentList` & `erpHttp.js`** | ⬜ Pending |
| **Phase 6** | `accounting` (13 remaining modules) | 4 | 13 modules | ~34,600 | Repairs 18 `MB*` endpoints + Payment/Receipt `LKP` + COA Tree | ⬜ Pending |
| **Phase 7** | `planning-forecasting` (7 workspaces) | 5 | 7 hubs | ~61,400 | 50+ `MB`/`MB*` (`?project=<code>`) + Construction `LKP` + Gantt/Kanban | ⬜ Pending |
| **Phase 8** | Platform Admin (`permissions`, `settings`) + Legacy Retirement & E2E Sign-Off | 2 | 2 menus + cleanup | ~6,650 | **Retires `useModuleUtils` & all legacy hooks** | ⬜ Pending |
| **TOTAL** | **11 ERP Menus + 2 Admin Menus + Core & Cleanup** | **29** | **114 units** | **~242,000** | **100% Unified on `@/core`** | **4 / 9 Phases Done** |

---

## Detailed Phase-by-Phase Execution Plan

---

### Phase 0 — `@/core` ERP Foundation ✅ COMPLETED

**Goal:** Eliminate every `@/core` HRM assumption that would block ERP modules without breaking any of the 88 HRM modules.

* **Completed Deliverables:**
  - `httpClient.js` (`createHttpClient`, `erpHttp`), `BaseURL.jsx` (`followPageHost(ERP_BASE_URL)`), `createCrudApi` (`client`, `service`, `companyParamKey`, `_scopeKey`).
  - `normalizeErpData.js` (`normalizeCompanies`, `normalizePaginatedResponse`) wired into `useCompanySolver`, `useCrudList`, `useCrudTab`.
  - `dropdownRegistry.js` (`company_name` label fix, `{ data }` unwrap, 2D defensive unwrap), `CrudFilterPanel` (removed hardcoded `labelKey="name"`), `RHFCompanyField`, `useDropdownSource` + `GlobalDropdown` (`MetadataBuilder` per-field overrides + System B `protocol: 'lookup'`).
  - `useCrudDetails` (`idParam` + ERP workflow verbs), `useRecordActions` & `CrudListPage` (`rowKey` + `companyParamKey`).
  - `actions.js` & `canonicalActions.js` (`POST`, `RELEASE`, `RESUBMIT`, `REOPEN`, `REVISE`, `ARCHIVE`), `DetailsHeader` (`boq_budget_latest_version_pk`, `task_type_id`), `erpSignatoryApi` migrated onto `erpHttp`/`http`.
  - `bulkUploadApi.js` (+6 missing ERP prefixes), `testCrudApi` ERP client + `testReportHubConfig`, `MODULE_REFACTORING_GUIDE.md` synced.
* **Verified Exit Gate:** `npx vitest run` (**158/158 test files, 2,785/2,785 tests passed**), `npx tsc --noEmit` (**0 errors**).

---

### Phase 1 — Pilots, ERP Signatory & All 8 Report Hubs ✅ COMPLETED (4 PRs • ~17.8k LOC)

**Strategic Purpose:** Validate all 4 ERP patterns end-to-end on small, low-risk menus before scaling to 40k-LOC menus, while immediately standardizing all 8 ERP Report Hubs and fixing the first live `MetadataBuilder` contract drift (`requisition-management`).

| Sub-Phase / PR | Modules Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 1A** *(Pilot A)* ✅ **DONE** | `erp-signatory/erp-signatory-engine`, `erp-signatory/erp-signatory-layers` | 3,269 → ~1,150 | `MB` (`signatory-utils/*`) | First `ERP_FEATURES` entries (`erp-signatory-engine`, hidden `erp-signatory-layers`); added `utilsUrl` (`createCrudApi`), `utilsBasePath` (`testCrudApi`), `defineModuleConfig` (`@/core`), and `erp_signatory_content_type`; folded layers into `CrudTabTable` inside `[id]/page.jsx`; fixed standalone layers route; added 51 contract tests + 2 guidance chapters. |
| **PR 1B** *(Quick Win)* ✅ **DONE** | All **8 ERP Report Hubs**: `project-reports`, `project-financial-reports`, `requisition-reports`, `procurement-reports`, `sales-reports`, `production-reports`, `accounting-reports`, `inventory-reports` | ~3,030 → ~1,100 | `RH` (`catalogue/utils/` + `lookups/`) | Converted all 8 hubs to Archetype C `ReportHubPage` + `defineReportConfig` (`isHrm: false`, `companyNameKey: 'company_name'`); retired 4 full-page legacy clones + 5 `inventory-reports` shim files; fixed `ReportHub` `can?.view` deep-link effect, `inventoryReportApi.getCompanies`, and `accounting-reports/utils/reportApi.js` (`erpHttp` + `?static=true`); added 8 `testReportHubConfig` suites + 8 guidance chapters. |
| **PR 1C** *(Pilot B)* ✅ **DONE** | `requisition-management`: `requisition-list`, `approved-requisitions`, `requisition-details/[id]`, `daily-site-requisitions`, `requisition-summarizer` | 11,162 | `MB*` (`tests/requisition_management/test_utils_metadata.py`) + **Nested `CustomPageNumberPagination`** | **Fixed all live `sifat_erp` `MetadataBuilder` drifts** across all 4 APIs & modals (`static`, `unit`, `projects`, `employees`, `company_warehouse`, `warehouse`, `cost_center`, `project_works`, `requisitions`, `requisition_lines`, `header_type`, `requisition-item-types`); zero raw `fetch` or legacy hooks remaining; migrated `requisition-list` & `approved-requisitions` onto `CrudListPage` + RHF/Zod (`CreateRequisitionModal`, `EditRequisitionModal`); standardized `requisition-details`, `daily-site-requisitions`, & `requisition-summarizer` perimeters; added 4 Vitest contract suites + 5 guidance chapters. |
| **PR 1D** *(Pilot C)* ✅ **DONE** | `vendor-management`: `vendor-types`, `vendors`, `vendors/[id]` | 3,164 | `LKP` (`/dropdown/`, `items-dropdown`, `categories-dropdown`) | Validated System B `protocol: 'lookup'` via `config.filterLookups.erp_vendor_type` (`erp_vendor_type`, `erp_vendor_origin`, `erp_vendor_local_shop`); fixed live broken/cross-RBAC company lookup (moved from unflagged `/accounting-utils/journal-entries/utils/` to authenticated `/system-manager/signatory-utils/engine/?static=true`); fixed stale `'supplier'` permission key → `'vendors'` (`ERP_FEATURES` `'vendor-type'` & `'vendors'`); refactored `vendor-types`, `vendors`, `vendors/[id]`, tabs (`CrudSubTable` + `CrudTabs`), and all 4 modals onto `CrudListPage`, `CrudDetailsPage`, `CrudModal`, RHF + Zod; retired 5 dead legacy files (`VendorTypeFilters`, `VendorTypeManagement`, `VendorFilters`, `VendorManagement`, `usePageSetup`); added 53 Vitest tests + 3 guidance chapters (`vendor-types`, `vendors`, `vendors/detail`). |

* **Verified Phase 1 Exit Gate:** All 4 ERP patterns (`MB`, `MB*` + nested pagination, `LKP`, `RH`) proven end-to-end across 16 modules; 0 legacy report hub clones remain; `npx vitest run` (**174 / 174 test files, 3,039 / 3,039 tests passed**), `npx tsc --noEmit` (**0 errors**); 18 new ERP guidance chapters registered and validated.

---

### Phase 2 — Asset Management & Project Management ✅ COMPLETED (4 PRs • ~42.5k LOC)

**Strategic Purpose:** Both menus are **100% `MetadataBuilder`** on `sifat_erp`. Phase 2 repairs all **13 stale `asset-management` `useModuleUtils` callers** plus BOQ/Budgeting stale utils, and establishes the ERP Bulk Upload standard across **9 `createBulkApi` integrations**.

| Sub-Phase / PR | Modules Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 2A** ✅ **DONE** | `asset-management` Masters, Asset & Logs (9 modules): `asset-category`, `asset-sub-category`, `asset-subcategory-signatory`, `asset`, `asset-assignment`, `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan` | ~17,340 | `MB*` (`tests/asset_management_test/test_utils_metadata.py`) | Migrated all 9 modules off raw `fetch`/`useModuleUtils`/`DetailsPageHeader` onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudModal` + RHF/Zod, `CrudTabs`, `CrudSubTable`); registered 10 Asset `ERP_FEATURES` & 27 `DROPDOWN_REGISTRY` entries; preserved `asset/${companyId}/list/`, `PATCH .../remove/`, `asset-maintainance-plan` spelling, `valueKey: 'pk'` signatory dropdowns, dynamic category/sub-category field requirements, self-contained inline meter/fuel creation inside `AssetWorkLogModal`, and collapsible stats banners; retired 12 dead legacy files; added 9 Vitest suites (+150 tests) + 18 guidance chapters (`183/183` test files, `3,243/3,243` tests, `tsc` 0 errors). |
| **PR 2B** ✅ **DONE** | `asset-management` Requests & Self-Service (4 modules): `all-asset-requests`, `all-asset-return-requests`, `my-asset-requests`, `my-asset-return-requests` | ~4,824 | `MB*` | Migrated all 4 modules onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudModal` + RHF/Zod, `RHFCompanyField`, `useCurrentEmployee()`, ERP Signatory `isHrm: false`); aligned `ALL_ASSET_RETURN_REQUESTS` RBAC key (`'asset-return-request'`) with `idParam: 'pk'`/`rowKey: 'pk'`; fixed `my-asset-requests` `project_code` filter & immutable edit exclusion of `sub_category`/`company`, fixed `my-asset-return-requests` history paths & `PENDING` delete gating, and wired `AssetAssignModal` to serializer fields (`asset`, `location`, `assigned_to`, `condition`, `notes`); registered 4 `ERP_FEATURES` + 7 Asset Request/Return `DROPDOWN_REGISTRY` keys; deleted 6 legacy component files; added 4 Vitest suites + 8 guidance chapters (`guidance.test.js` & `tsc` 0 errors). |
| **PR 2C** ✅ **DONE** | `project-management` Masters & Core Project (6 modules): `project-types`, `work-type`, `work-breakdown`, `project-works`, `project-signatory`, `project` | ~8,931 | `MB` (`project_management/*/utils.py`) | Migrated all 6 modules onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudModal` + RHF/Zod, `RHFCompanyField`/`RHFDropdown`, `createBulkApi`); retired `useDependencyDropdowns`, `useFetchList`, `DetailsPageHeader`, `PageAccessGuard`, raw `fetch`, and 20 dead legacy files; registered 6 Project `ERP_FEATURES` + 10 `erp_pm_*` dropdowns (fixing `projects_page`, `work_breakdown_search`/`work_breakdown_page`, `project_work_search`/`project_works_page`, `employees_page`, and `location`/`manager` query keys); fixed `work-breakdown` PATCH edit bug that detached child nodes (`parent: null`) and aligned `project/[projectId]` RBAC guard (`'project'`); preserved `TreeTableView` lazy expansion, `WorkTypeStatsStrip`/`WorkBreakdownStatsStrip`, inline quick-create Project Type & `CustomerPicker`, BOQ auto-create/view/PDF receipt actions, `ExportButtons`, and all 6 ERP bulk APIs (`projectTypeBulkApi`, `workTypeBulkApi`, `workBreakdownBulkApi`, `projectWorkBulkApi`, `projectBulkApi`, `projectMasterBulkApi`); added 6 Vitest suites (+101 tests) + 10 guidance chapters (`193/193` test files, `3,460/3,460` tests, `tsc` 0 errors). |
| **PR 2D** ✅ **DONE** | `project-management` BOQ & Budgeting (2 multi-route modules / 4 menu keys): `boq-management` (`boq-items`, `boq-items/[boqHeaderId]`), `budget-management` (`budget-items`, `budget-items/[budgetHeaderId]`) | ~11,408 | `MB*` (`tests/project_management/planning_and_forecasting/test_utils_metadata.py`) | Migrated all 4 routes + 2 detail workspaces onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudModal` + RHF/Zod, `RHFDropdown`/`useDropdownSource`, `useQuery`, `createBulkApi`); registered 4 `ERP_FEATURES` (`boq-management`, `boq-items`, `budget-management`, `budget-items`) + 19 BOQ/Budget `DROPDOWN_REGISTRY` keys (repaired all 4 unflagged `getUtils()` callers); retired 13 dead legacy files (`BoqFilters`, `BoqModal`, `BoqItemFilters`, `CreateBoqItemModal`/`EditBoqItemModal` → unified `BoqItemModal`, `BoqInfoSection`, `boqDetailApi`, `useBoqDetailTableConfig`, `BudgetFilters`, `BudgetingModal`, `BudgetItemFilters`, `BudgetingSignatoryCard`, `BudgetInfoSection`); fixed backend `can-update-boq-budgeting-line` (`"Can Edit"` guard), BOQ/Budget header RBAC guards, and nested `work_breakdown.pk` edit bug; preserved WBS hierarchy tree explorer + inline Work Type/UOM/Category/Sub-Category/Item creation, "Save and Add Another", over-budget confirmation, manual consumption, Budget Versions + ApexCharts Analysis + PNG/PDF downloads, ERP Signatory approvals (`boq_budget_latest_version_pk` + `Budget` → `boqbudgetversion`, `isHrm: false`), `Revise Budget` (`resubmit-after-approved`), Nexora AI `useBulkJobFocus` deep-links, `ExportButtons`, and all 3 ERP bulk APIs (`boqHeaderBulkApi`, `boqLineItemBulkApi`, `boqBudgetingLineBulkApi`); added 4 Vitest suites (+95 tests) + 6 guidance chapters. |

* **Verified Phase 2 Exit Gate:** **0** `useModuleUtils` / `useDependencyDropdowns` / legacy hook / raw `fetch` hits across ALL 22 modules in `asset-management/` and `project-management/`; all 9 Project bulk uploads verified on `ERP_BASE_URL`; `npx tsc --noEmit` (**0 errors**); full `npx vitest run` (**197/197 test files, 3,573/3,573 tests passed**).

---

### Phase 3 — Inventory Management (3 PRs • ~40.9k LOC)

**Strategic Purpose:** Repairs the highest-traffic `sifat_erp` `MetadataBuilder` contract-drift surface (**21 backend endpoints migrated in `570c60ca`**), standardizes 7 bulk APIs (including 2-spec GRN bulk & `bulkSubmit`), and cleanly handles GRN/Material Issue hybrid `MB*` + `/lookups/`.

| Sub-Phase / PR | Modules Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 3A** ✅ **DONE** | Inventory Master Data & Warehouses (9 modules): `unit-of-measurement`, `uom-conversion`, `item-category`, `item-sub-category`, `adjustment-reason-accounts`, `batch`, `serial`, `item`, `warehouse-management` | ~15,041 | `MB*` (`tests/inventory_management_test/test_utils_metadata.py`) | Registered 10 `ERP_FEATURES` (`unit-of-measurement`, `uom-conversion`, `item-category`, `item-sub-category`, `adjustment-reason-accounts`, hidden `batch`, hidden `serial`, `item`, `warehouse-management`, hidden `bin-location`) & 23 `erp_inv_*` `DROPDOWN_REGISTRY` entries; migrated all 9 modules + `BudgetItemModal` inline create callers onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudModal` + RHF/Zod, `useQuery`, `createBulkApi`); extracted & fixed safe whole-word `formulaEvaluator.js` for `uom-conversion`; fixed `item-subcategory` model-history URL typo; retired 8 dead legacy filter/modal files; preserved all `warehouse-management/components/dashboard/*` exports, `item` row-selection bulk activate/deactivate, clone, `ItemStockPanel`, 5 detail tabs, `warehouse-management` KPI dashboards & bin locations, `ExportButtons`, and all 4 ERP bulk APIs (`uomBulkApi`, `itemCategoryBulkApi`, `itemSubcategoryBulkApi`, `itemBulkApi`); added 9 Vitest suites (+156 tests) + 13 inventory guidance chapters. |
| **PR 3B** ✅ **DONE** | Receiving, QC & Issue Chain (4 document modules + `debit-note`): `opening-stock`, `manage-meterials-received` (GRN), `qc-inspection` + `debit-note/[id]`, `material-issue` | ~12,879 | `MB*` + `LKP` (`grn/lookups/*`, `material-issue/lookups/*`) | Registered 5 `ERP_FEATURES` (`opening-stock`, `manage-meterials-received`, `qc-inspection`, hidden `debit-note`, `material-issue`) & 30 `erp_inv_*` `DROPDOWN_REGISTRY` entries (`MB*` + System B `protocol: 'lookup'`); migrated all 5 modules onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudTabs`, `CrudModal` + RHF/Zod, `useQuery`, ERP Signatory, `BulkSubmitModal`); preserved exact `manage-meterials-received` route & external `GoodsReceiptAction`/`InventoryActionModals` dynamic imports; wired `grnBulkApi` (2-spec), `qcBulkApi`, `materialIssueBulkApi` (3-spec) + `bulkSubmit`, PDF previews (`openPdfPreview`), `GrnLineCostBreakdown`/`TransportRateField`, and inline QC inspection lines (`QcLineItemsSection` + `validateQcResultLines`); retired 6 dead legacy filter/table/modal files (`OpeningStockFilters`, `GrnFilters`, `QcFilters`, `DebitNoteFilters`, `DebitNoteTable`, `DebitNoteDetailModal`, `MaterialIssueFilters` — 7 files); added 5 Vitest suites (+104 tests) + 10 inventory guidance chapters (`211` files / `3,902` tests green). |
| **PR 3C** ✅ **DONE** | Adjustments, Transfers & Stock Workbenches (4 modules + `physical-count`): `stock-adjustment` + `physical-count/[id]`, `stock-transfer`, `stock-management` (3-tab hub), `gl-reconciliation` | ~11,955 | `MB*` | Registered 8 `ERP_FEATURES` (`stock-adjustment`, hidden `physical-count`, `stock-transfer`, `stock-management`, hidden `warehouse-stock-balance`, hidden `inventory-stock-ledger`, hidden `stock-analytics`, `inventory-gl-reconciliation`) & 23 `erp_inv_*` `DROPDOWN_REGISTRY` entries; migrated all 5 modules onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudTabs`, `CrudModal` + RHF/Zod, `useQuery`, ERP Signatory); preserved `reasonVariant` cross-module export (`adjustment-reason-accounts`), polymorphic 2-arg/4-arg `stockManagementApi.fetchValuation` (`inventoryReportApi.js`), `glReconciliationApi.preview` (`GLReconciliationReport.jsx`), `StockAnalyticsTab` ApexCharts, `ThreeWayBridge`, `VarianceWaterfall`, `openPdfPreview` (`stock-adjustment`, `stock-transfer`), requisition-backed transfers & ATP checks, and `InventoryActionModals` (`show = true`) compatibility; retired 5 legacy `*Filters.jsx` files; added 5 Vitest suites (+112 tests) + 12 inventory guidance chapters (`216` files / `4,050` tests green). |

* **Verified Phase 3 Exit Gate:** All 21 Inventory `MetadataBuilder` endpoints aligned with `test_utils_metadata.py`; **0** `useModuleUtils` / legacy hits across `inventory-management/`; `npx tsc --noEmit` (**0 errors**); full `npx vitest run` (**216/216 test files, 4,050/4,050 tests passed**); read-only backend clean.

---

### Phase 4 — Procurement & Accounts Payable Bridge (3 PRs • ~22.9k LOC)

**Strategic Purpose:** Completes the Procure-to-Pay chain, repairing all 9 `a44ba838` `MetadataBuilder` endpoints, decomposing the 8.7k-LOC Purchase Order monolith, and migrating AP Vendor Bill & Vendor Adjustment onto System B `protocol: 'lookup'`.

| Sub-Phase / PR | Modules Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 4A** ✅ **DONE** | Procurement Setup & Sourcing (6 modules): `terms-and-conditions`, `procurement-accounting-config`, `raised-requisitions-for-purchase`, `request-for-quotation`, `supplier-quotation`, `comparative-statement` | ~10,832 | `MB*` (`tests/procurement_management/test_utils_metadata.py`) | Registered 6 `ERP_FEATURES` & 18 `erp_proc_*` `DROPDOWN_REGISTRY` entries; migrated all 6 modules onto `@/core` (`erpHttp`, `CrudListPage`, `CrudDetailsPage`, `CrudModal` + RHF/Zod, `useCompanySolver`, `useQuery`); preserved `ProcurementConfigPanel`, `PurchaseOrderTermsCard`, `requisition-management` `raisedRequisitionApi.create`, `purchase-order/[id]` `CreateRfqModal`, and `ProcurementActionModals` (`CreateRfqModal` & `CreateComparativeStatementModal`); handled `id: "-1"` sentinel + 3-decimal `ceilTo3Decimals` rounding on `procurement-accounting-config`; normalized `quotation_status` & `can_cancel` inversion on `supplier-quotation` + `rfq_lines=true`; preserved `capable-vendors` matching on `request-for-quotation` and `comparision-cs/utils/` + `ComparisonGridTable` + `Award All` / `Award Line` modals + `reDraft` / `cancel` + ERP Signatory (`isHrm: false`) + `openPdfPreview` on `comparative-statement`; retired 6 legacy files (`TermsAndConditionsFilters`, `CompanyFilter`, `RaisedRequisitionFilters`, `RfqFilters`, `SupplierQuotationFilters`, `ComparativeStatementFilters`, `useComparisonGridTableConfig` — 7 files); added 6 Vitest suites (+87 tests) + 11 procurement guidance chapters; verified `0` legacy hits, `npx tsc --noEmit` (`0` errors), full `npx vitest run` (**222/222 test files, 4,170/4,170 tests passed**), and read-only backend clean. |
| **PR 4B** ✅ **DONE** | `purchase-order` Decomposition (1 flagship module) | 8,762 | `MB*` (`utils/po/utils/` + `requisition_lines` `add_value`) | Registered `FEATURE_KEYS.PURCHASE_ORDER` + hidden `PURCHASE_ORDER_LINE_ITEMS` and 12 `erp_proc_po_*` `DROPDOWN_REGISTRY` entries; migrated `purchaseOrderApi` onto `erpHttp`/`createCrudApi` with `fetchAllPoUtilsBlock` paginated `MetadataBuilder` loader + automatic `requisition_lines=true` injection; extracted `PURCHASE_ORDER_CONFIG`, `form.config.js` (`CREATE_PO_SCHEMA`/`EDIT_PO_SCHEMA`/`ASSIGN_SUPPLIER_SCHEMA`), `detail.config.js`, `detailRenderers.jsx`, `PoDetailTabs.jsx` (`CrudTabs`), and `poOptionMappers.js`; decomposed `CreatePurchaseOrderModal` + `PoLineArrayEditor` (RHF `useFieldArray` + `ShopBillsEditor` + `PoAdjustmentsEditor` + `ItemPriceHistoryModal`), `EditPurchaseOrderModal` (with optional `apply_vat_to_lines`/`apply_ait_to_lines` propagation), and `AssignSupplierModal`; migrated `PurchaseOrderTermsCard` & `usePurchaseOrderLineItems` onto `@/core`; refactored `page.jsx` (`CrudListPage` + `?create=true` deep-link handling) & `[id]/page.jsx` (`CrudDetailsPage` + ERP Signatory `isHrm: false` + Raise RFQ / Assign Supplier / Status Log / `openPdfPreview` / Excel `saveBlob`); retired 3 legacy files (`PurchaseOrderFilters.jsx`, `usePurchaseOrderOverviewForm.js`, `PurchaseOrderAnalyticsSection.jsx`); added `poCalculations.test.js` (4 tests) + `purchaseOrder.test.js` (21 tests) + `purchase-order` / `purchase-order/detail` guidance chapters; verified `0` legacy hits, `npx tsc --noEmit` (`0` errors), full `npx vitest run` (**224/224 test files, 4,201/4,201 tests passed**), and read-only backend clean. |
| **PR 4C** ✅ **DONE** | AP Bridge (2 modules): `vendor-bill/[billId]`, `vendor-adjustment/[adjustmentId]` | ~3,300 | `LKP` (`/vendor-bill/lookups/*`, `/vendor-adjustment/lookups/*`) | Added `PERMISSIONS.HOLD`, `FEATURE_KEYS.VENDOR_BILL` / `VENDOR_ADJUSTMENT` (`isHrm: false`), and System B `protocol: 'lookup'` + static `DROPDOWN_REGISTRY` keys (`erp_proc_vb_*`, `erp_proc_va_*`); migrated `vendorBillApi` (`updateMethod: 'put'`, `/lookups/*`, `getMatch`, `billableGrns`, `submitApproval`, `paymentHold`, `.bills` compat alias) & `vendorAdjustmentApi` (`updateMethod: 'post'`, `update` permission mapped to backend `'create'`, `/lookups/*`, `suggest`, `submit`/`approve`/`reject`/`cancel`/`post`/`reverse`) onto `@/core`; preserved `getVendorBillLifecycleModalProps` (`pass2Modals.test.jsx`) & `ProcurementActionModals.jsx` (`VendorBillModal` + `vendorBillApi.lookups.suppliers`); migrated `VendorBillModal`, `VendorBillEditModal` (dirty-diff payload), `AdjustmentModal` (`useFieldArray` + `suggest` + aggregate credit checks), `AdjustmentReasonModal`, and `BillSettlementCard` onto `CrudModal`/RHF/Zod/`@/core`; refactored list & `[billId]` / `[adjustmentId]` detail pages onto `CrudListPage` & `CrudDetailsPage` (ERP Signatory `isHrm: false`, maker-checker fallback, 3-way match, PPV breakdown, payment hold, GL vouchers); retired 4 legacy files (`VendorBillFilters.jsx`, `usePageSetup.js`, `VendorBillDetail.jsx`, `AdjustmentDetail.jsx`); added `vendorBill.test.js` (23 tests) + `vendorAdjustment.test.js` (20 tests) + 4 guidance chapters; verified `0` legacy hits across all of `procurement-management/`, `npx tsc --noEmit` (`0` errors), full `npx vitest run` (**226/226 test files, 4,256/4,256 tests passed**), and read-only backend clean. |

* **Phase 4 Exit Gate:** ✅ **MET** — Full P2P cross-links verified; **0 legacy hits** (including `useModuleUtils`) across all of `src/app/(admin)/procurement-management/`.

---

### Phase 5 — Sales Management & Production Management (3 PRs • ~11.6k LOC)

**Strategic Purpose:** Both menus share the **exact same System B bundled `/lookups/?company=<uuid>` (`{ data }`)** backend contract AND the same legacy frontend mini-framework (`SalesDocumentList.jsx`, `src/utils/erpHttp.js`, `src/hooks/useServerList.js`). Refactoring them together retires all 3 legacy files cleanly in one milestone!

| Sub-Phase / PR | Modules Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 5A** ✅ **DONE** | Sales Setup, Customers & Pricing (5 modules): `sales-configuration`, `customer-groups`, `payment-terms`, `customers`, `price-lists` | ~1,729 | `LKP` (`/lookups/?company=X` & `/dropdown/`) | Added `PERMISSIONS.CREDIT_HOLD`, 5 `FEATURE_KEYS`/`ERP_FEATURES` (`SALES_CONFIGURATION`, `CUSTOMER_GROUPS`, `PAYMENT_TERMS`, `CUSTOMERS`, `PRICE_LISTS`, `isHrm: false`), and 6 `DROPDOWN_REGISTRY` entries (`erp_sales_customer_type`, `erp_sales_customer_group` [`protocol: 'lookup'`], `erp_sales_credit_hold`, `erp_sales_is_active`, `erp_sales_price_list_kind`, `erp_sales_price_list_status`); migrated `CompanyConfigPage.jsx` onto `@/core` (`ModuleGuard`, `PageTitle`, `GlobalDropdown`, `useFeaturePermissions`, `useCompanySolver`, `useModal`, `guideAnchor`) and refactored `sales-configuration` onto `erpHttp`/`SALES_CONFIGURATION_CONFIG` (preserving `production-configuration` props); rebuilt `customerApi.js` onto `createCrudApi(..., { client: erpHttp, companyParamKey: 'company', utilsUrl: '/api/accounting/accounting-utils/journal-entries/utils/' })` exporting `customersCrudApi`, `customerGroupsCrudApi`, `paymentTermsCrudApi`, and `customerBulkApi`; migrated `customer-groups` (`CustomerGroupModal`), `payment-terms` (`PaymentTermModal` + `useFieldArray` 100% instalment validation), and `customers` (`CustomerModal` + two `useFieldArray` tables + `CreditHoldModal` + Customer 360 dynamic `CrudTabs` + `customerBulkApi` wired on `CrudListPage`) onto `CrudListPage`/`CrudDetailsPage`/`CrudModal`/RHF/Zod; refactored `price-lists` (`priceListApi`, `PriceListModal`, KPI/version/line renderers, `CrudListPage`, `CrudDetailsPage` with ERP Signatory `isHrm: false` + `submit-approval`/`new-version`/`archive` lifecycle, v2+ scope field locking, and `company` body pass-through); retired `CustomerFilters.jsx`, `usePageSetup.js`, and `src/components/sales/PriceListModal.jsx` (preserving shared PR 5B/5C `SalesDocumentList.jsx`, `salesApi.js`, `erpHttp.js`, and `useServerList.js` until Phase 5 Exit Gate); added 5 Vitest suites (+75 tests) and 7 sales guidance chapters in `src/guidance/content/sales/`, `registry.js`, and `book.js` (`sales-production`); verified `0` legacy hits across all 5 PR 5A folders + `CompanyConfigPage.jsx`, `npx tsc --noEmit` (`0` errors), full `npx vitest run` (**231/231 test files, 4,352/4,352 tests passed**), and read-only backend clean. |
| **PR 5B ✅ DONE** | Sales O2C Documents & AR/Revenue Hubs (12 modules + `src/components/sales/`): `quotations`, `sales-orders`, `deliveries`, `sales-invoices`, `sales-returns`, `credit-notes`, `debit-notes`, `write-offs`, `intercompany`, `receivables`, `revenue`, `collections` | ~5,985 | `LKP` (`/lookups/?company=X`, `intercompany/lookups/?seller=X&buyer=Y`) | Migrated all 12 modules, `CustomerPicker`, and PR 5B `src/components/sales/` components (`SalesLinesEditor` RHF `useFieldArray`, `SalesDocumentModal`, `QuotationModal`, `SalesOrderModal`, `DirectInvoiceModal`, `NewInvoiceModal`, `NewReturnModal`, `NoteModals`, `NoteDetail`, `InvoiceRevenueParts`, `receivables/*`, `revenue/*`) onto `@/core` (`CrudListPage`, `CrudDetailsPage`, `CrudModal`, `CrudTabs`, `useCompanySolver`, `useErpTableQuery`) + `_shared/salesO2cApi`; fixed PR 5A `PriceListModal` (`UniversalSearchableDropdown` + `RHFDatePicker`); multipart POD upload via `erpHttp.post(FormData)` & download via `erpHttp.blob`; preserved `collections` interactive AR allocator (Arch F) & shared PR 5C/test files until Phase 5 Exit Gate; added 20 sales guides + `salesO2cContracts` (116) & `salesSchemasAndDetails` (11) tests; verified `0` legacy hits, `npx tsc --noEmit` `0` errors, full solo `npx vitest run` `233/233` files / `4,539/4,539` tests (`guidance` 781). |
| **PR 5C ✅ DONE** | Production & Manufacturing (9 modules + `src/components/production/`): `production-configuration`, `work-centers`, `routings`, `bom`, `production-orders`, `production-execution`, `overhead-true-up`, `production-costing`, `mrp` | ~3,933 | `LKP` (`/lookups/?company=X`) | Added `PERMISSIONS.COMPLETE` & `PERMISSIONS.QC`, 9 `FEATURE_KEYS`/`ERP_FEATURES` (`isHrm: false`), and 13 `erp_prod_*` static `DROPDOWN_REGISTRY` filters; migrated `src/components/production/productionApi.js` onto `createCrudApi` + `erpHttp`, extracted `ProductionFormParts.jsx`, and migrated all 16 `src/components/production/*` modals/panels (`WorkCenterModal`, `RateModal`, `RoutingModal`, `BomModal`, `OrderModal`, `LogModal`, `TrueUpModal`, `MrpRunModal`, `MrpRequisitionModal` on `CrudModal`/RHF/Zod/`RHFDatePicker`, plus `IssueModal`, `ReceiptModal`, `BomCostPanel`, `OrderCostPanel`, `TrueUpLinesTable`) onto `@/core`; refactored `production-configuration` (`CompanyConfigPage`), `work-centers` (+ `[id]` rates/routings `CrudTabs`), `routings` (+ `[id]` copy flow), `bom` (+ `[id]` ERP Signatory `billofmaterial` + `BomCostPanel`), `production-orders` (+ `[id]` ERP Signatory `productionorder`, 7-tab `CrudTabs`, execution actions, Job Card PDF), `production-execution` (3-tab `issues`/`logs`/`receipts` `CrudListPage` + `receipts/[id]` ERP Signatory `productionreceipt` & `qc-release`/`qc-reject`), `production-costing`, `overhead-true-up` (+ `[id]` ERP Signatory `overheadtrueuprun`), and `mrp` (+ `[id]` interactive shortage planner); added 16 production guides in `src/guidance/content/production/`, `registry.js`, & `book.js`, plus `productionContracts` (98) & `productionSchemasAndDetails` (25) tests; verified `0` legacy hits across all Sales & Production routes + components, `npx tsc --noEmit` `0` errors, full solo `npx vitest run` (**235/235 test files, 4,710/4,710 tests passed**), and read-only backend clean. |

* **Phase 5 Exit Gate & Retirement Milestone:** ✅ **MET**
  - **DELETED** `src/components/sales/SalesDocumentList.jsx` (0 callers remaining across the entire repo).
  - All Sales (`sales-management/*`) & Production (`production-management/*`) routes and `src/components/production/*` are powered 100% by `@/core` + `erpHttp` (`0` legacy hits across both menus; **Note:** `src/hooks/useServerList.js` stays temporarily for 4 `payroll/` consumers [`payroll-disbursement`, `payroll-record-management`], and `src/utils/erpHttp.js` + `src/components/sales/salesApi.js` stay test-only for `salesFoundation.test.js` & `approvalsAndHistory.test.js` with 0 runtime callers outside `salesApi.js`).

---

### Phase 6 — Accounting & Financial Core (4 PRs • ~34.6k LOC)

**Strategic Purpose:** Migrates all **18 newly refactored `077c8bcb` Accounting `MetadataBuilder` endpoints** plus Payment/Receipt System B workflows while preserving COA Tree performance and double-entry financial invariants.

| Sub-Phase / PR | Modules Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 6A** | Accounting Masters, Payroll Bridge & COA Tree (5 modules): `payroll-accounting-config`, `voucher-type-management`, `cash-management`, `electronic-banking`, `chart-of-accounts` | ~6,045 | `MB*` (`tests/accounting_tests_cases/test_utils_metadata.py`) | Feature key `payroll-accounting` + `id: "-1"` sentinel + HRM/ERP bridge; preserve `chart-of-accounts` lazy expandable tree canvas (Arch F) while standardizing `erpHttp`, `company_uuid`, RHF create/edit modals, and `accouting_configuration_info` `add_value` flag. |
| **PR 6B** | Banking, Reconciliation & Cheque Hubs (3 multi-tab hubs): `bank-management`, `bank-reconciliation`, `cheque-management` | ~9,264 | `MB*` | Register all 8 hidden banking/cheque permission keys (`bank-accounts`, `bank-statements`, `reconciliations`, `reconcile-entry`, `cheque-book`, `pdc-register`, `deposit-slip`, `print-templates`); handle dependent `cheque_books` (`bank_account_pk`) & `cheque_leafs` (`cheque_book_id`); preserve live cheque print calibration preview. |
| **PR 6C** | Financial Transactions (3 document modules): `voucher-management` + `voucher-details/[entryId]`, `payment-management/[paymentId]`, `receipt-management/[receiptId]` | ~7,755 | `MB*` (`journal-entries/utils/`, `journal-lines/utils/`) + `LKP` (`/payment/lookups/*`) | `idParam`: `'entryId'`, `'paymentId'`, `'receiptId'`; double-entry Zod `.superRefine` (`debit === credit`) on vouchers + `accounting_condigurations` `add_value` + line bulk upload + `post`/`revise`/`reverse`/`archive` ERP verbs; Payment oldest-first waterfall + `submit`→`release`→`post`; Receipt maker-checker + AR allocation. |
| **PR 6D** | Accounting Configuration 5-Step Hub (1 mega-hub): `accounting-configuration` | 9,267 | `MB*` (`accounting-configuration/utils/`, `cost-center/utils/`, `coa-entity/utils/`) | Decompose 9.2k-LOC 5-step wizard (Cost Centers, Module GL, Sub-Ledger, Subsidiary Entities [`coa_entity_instances` req `coa_entity_type`], Tax Codes) into symmetrical `CrudTabs` sub-modules + `statistics` `add_value` (`403` guard). |

* **Phase 6 Exit Gate:** All 18 Accounting `MetadataBuilder` endpoints & Payment/Receipt flows green; double-entry voucher & cheque tests passing; 0 `useModuleUtils` in `accounting/`.

---

### Phase 7 — Planning & Forecasting Workspaces (5 PRs • ~61.4k LOC)

**Strategic Purpose:** Migrates the largest ERP menu in **5 strictly scoped, independent PRs**, aligning 50+ `?project=<code>` `MetadataBuilder` endpoints, deduplicating `_features/`, and preserving high-value visual canvases (Gantt, Kanban, DependencyNetwork, RAG Cockpit).

| Sub-Phase / PR | Modules / Sub-Hubs Included | LOC | Backend Contract | Key Technical Deliverables |
|---|---|---:|---|---|
| **PR 7A** | Standalone Workbenches: `calendars`, `analytics`, `cockpit` | ~3,590 | `MB*` + `MB` | Migrate shared `planningApi` foundation onto `erpHttp`; standardize `ModuleGuard`, `useCompanySolver`, RHF calendar modals, and `ERP_FEATURES` (`planning-calendar`, `pf-reports`, `pf-dashboard`). |
| **PR 7B** | Portfolio Governance Hub: `structure` (6 tabs: Portfolios, Programs, Goals, BUs, Categories, Templates) | 4,159 | `MB*` (`planning/projects/utils/`) | Convert 6-tab governance hub into clean `CrudTabs` + embedded `CrudListPage` with hidden feature keys (`portfolio-*`). |
| **PR 7C** | Resource Planning Hub: `resources` (4 tabs: Pool, Teams, Skills, Allocation/Optimiser + `[id]`) | 4,431 | `MB*` (`resource-planning/*/utils/`) | Convert 4-tab hub to `CrudTabs`; handle `capacity/utils/?project=CODE` (`{ company_id }`); preserve optimizer UI. |
| **PR 7D** | Construction & WIP Hub: `construction` (7 tabs + nested sub-tabs + 8 `[id]` detail pages) | 18,644 | `MB` + `LKP` (`/construction/lookups/`) | Hierarchical `CrudTabs` (`?tab=...&sub_tab=...`) with all 19 visible/hidden feature keys; preserve `contract_typer_choice` flag; standardize all 8 `[id]` detail pages (Contracts, Measurements, IPC, RA Bill, RevRec, VO, Subcontracts, WIP Relief) on `CrudDetailsPage` + ERP Signatory. |
| **PR 7E** | 12-Tab Project Workspace & `_features` Deduplication: `projects` + `projects/[code]` (12 tabs + 14 nested `[id]` pages) | ~28,121 | `MB*` (`?project=<code>` across schedules, scope, budgets, forecast, risk, stakeholders, quality, AI) | `idParam: 'code'`; consolidate duplicate `planning-forecasting/_features/*` vs `projects/[code]/_features/*`; register all 13 hidden tab feature keys; standardize CRUD tabs on `CrudTabTable` while **preserving `GanttChart`, `KanbanBoard`, and `DependencyNetwork` canvases** (Arch F). |

* **Phase 7 Exit Gate:** All 11 ERP menus 100% migrated onto `@/core` & `ERP_FEATURES`; zero duplicate `_features/` folders; zero legacy `useDependencyDropdowns` or `useModuleUtils` in `planning-forecasting/`.

---

### Phase 8 — Platform Admin Cleanup, Legacy Retirement & Final Sign-Off (2 PRs • ~6.6k LOC)

**Strategic Purpose:** Finish the remaining non-ERP platform admin routes, delete all retired legacy hooks/wrappers once zero consumers remain, and execute the full platform-wide verification sweep.

| Sub-Phase / PR | Scope | Key Technical Deliverables |
|---|---|---|
| **PR 8A** | Platform Admin Menus: `permissions` (`role-management`, `employee-permissions`, `default-permissions` • 28 files / 6,638 LOC) & `settings` (11 LOC) | Standardize perimeter onto `http` (HRM port 8000), `ModuleGuard`, `useCompanySolver`, RHF role modals; **preserve redirect stubs** for `employee-role-assign` & `role-permissions` so Feature rows survive! |
| **PR 8B** | **Final Legacy Code Retirement & Platform Sign-Off** | Verify 0 remaining imports via codebase grep, then **delete**: `src/hooks/useModuleUtils.js`, `src/legacy/hooks/useDependencyDropdowns.js`, `src/legacy/hooks/useCompanyFilter.js`, `src/legacy/hooks/useFetchList.js`, `src/legacy/hooks/useModuleFilters.js`, `src/components/details/DetailsPageHeader.jsx`. Run full Vitest suite, full Playwright ERP + HRM smoke suite, production `npm run build`, and final `guides/MODULE_REFACTORING_GUIDE.md` sync. |

---

## Standard Per-PR Definition of Done (Applies to Every Sub-Phase PR 1A–8B)

Every PR in Phases 1–8 must satisfy all 6 gates before merge:
1. **Backend Contract Verified:** Exact flags, search/page params, parent IDs, `add_value` keys, and intentional spellings checked against `TCL-NEXORA-ERP-API` (`test_utils_metadata.py` or `lookup_views.py`).
2. **RBAC Complete:** Every visible AND hidden `key` in `src/assets/data/menu-items.js` registered in `FEATURE_KEYS` & `ERP_FEATURES` (`isHrm: false` inherited automatically).
3. **Zero Legacy HTTP / Dropdown Boilerplate:** 100% `erpHttp` / `createCrudApi` / `createBulkApi` / `createReportApi` + `useDropdownSource` (`'flag'` or `'lookup'`) + `@/core` RHF forms.
4. **Automated Tests Green:** Module Vitest contract suite (`__tests__/<module>.test.js` using `testModuleConfig`, `testCrudApi(..., { client: erpHttp })`, `testZodSchema`, or `testReportHubConfig`) + existing suite 100% green + `npx tsc --noEmit` clean.
5. **Guidance & Smoke E2E:** In-app guidance entry wired via `guideId` + Playwright smoke spec covering list load, company selection, filters, and details navigation.
6. **Global Docs Synced:** If `@/core`, `dropdownRegistry.js`, `featuresRegistry.js`, or `bulkUploadApi.js` was extended, update `guides/MODULE_REFACTORING_GUIDE.md` in the same PR and check off the sub-phase in this roadmap.
