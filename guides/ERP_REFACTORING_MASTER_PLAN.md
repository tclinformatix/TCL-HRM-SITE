# ERP Refactoring Master Plan & Architecture Roadmap

> **STATUS:** Authoritative Planning Blueprint (Verified Against Both Frontend `TCL-HRM-SITE` & Live ERP Backend `TCL-NEXORA-ERP-API` `sifat_erp`)  
> **COMPANION GUIDES:**
> - [ERP_REFACTORING_PHASED_ROADMAP.md](./ERP_REFACTORING_PHASED_ROADMAP.md) — **Phases 0–8 PR-by-PR execution plan & live progress tracker (Phase 0 ✅ Completed).**
> - [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md) — Core `@/core` standards established during HRM refactoring (88 refactored HRM modules).
> - [ERP_MODULE_REFACTORING_PLAYBOOK.md](./ERP_MODULE_REFACTORING_PLAYBOOK.md) — Hands-on menu/module-wise execution recipes, before/after code templates, backend flag cookbooks, and session sign-off checklist.
>
> **SCOPE:** All **11 ERP Menus** (`src/app/(admin)/*` under the `ERP` sidebar section) plus shared ERP component libraries (`src/components/{accounting,planning,production,sales,signatory}`), totaling **1,211 files / ~235,439 LOC / 201 route pages**.

---

## Table of Contents
1. [Executive Summary & Backend Discovery](#1-executive-summary--backend-discovery)
2. [Deep Diagnosis: Verified ERP Backend Lookup Contracts & Quirks](#2-deep-diagnosis-verified-erp-backend-lookup-contracts--quirks)
3. [Phase 0: Mandatory `@/core` Foundation Upgrades for ERP](#3-phase-0-mandatory-core-foundation-upgrades-for-erp)
4. [ERP Module Archetypes (Extending A–C to A–F)](#4-erp-module-archetypes-extending-ac-to-af)
5. [Phased Menu-Wise Execution Roadmap (Waves 0–6)](#5-phased-menu-wise-execution-roadmap-waves-06)
6. [Complete Menu-by-Menu & Module-by-Module Master Inventory](#6-complete-menu-by-menu--module-by-module-master-inventory)
7. [Governance, Backend Contract Specs & Retirement Milestones](#7-governance-backend-contract-specs--retirement-milestones)

---

## 1. Executive Summary & Backend Discovery

With the HRM refactoring complete (**88 HRM modules** standardized on `@/core`, `HRM_FEATURES`, `DROPDOWN_REGISTRY`, `httpClient`, Zod schemas, Vitest contract suites, and in-app guidance), the ERP side of the frontend remains unmigrated:

* **`ERP_FEATURES` in `src/config/featuresRegistry.js` is empty (`defineFeatureGroup(false, {})`).**
* **0 of 11 ERP menus** use `CrudListPage`, `CrudDetailsPage`, `CrudFormModal`, `ReportHubPage`, or `config/{module,detail,form}.config.js`.
* **0 of 11 ERP menus** have in-app guidance content in `src/guidance/content/`.
* **~117 ERP API files** duplicate `getHeaders()`, `handleApiError()`, and raw `fetch()` against `ERP_BASE_URL` (port 4000) instead of a unified HTTP client.
* **Three divergent frontend list/dropdown stacks** (`useModuleUtils`, `useCompanyFilter + useDependencyDropdowns + useFetchList`, and `SalesDocumentList + useServerList + erpHttp.js`) coexist across the 11 menus.

### Critical Discovery from Auditing the ERP Backend (`TCL-NEXORA-ERP-API`, branch `sifat_erp`)

> [!IMPORTANT]
> **The "Deprecated Monolithic `/utils/` System" Has ALREADY Been Completely Retired on the ERP Backend!**
>
> In four backend refactoring commits on `sifat_erp` (Nov 29 – Dec 1, 2026):
> - `570c60ca` (`refact: utils`) — Migrated all **21 Inventory Management** `/utils/` endpoints + extended `system_manager/utils/metadata_builder.py` + added `tests/inventory_management_test/test_utils_metadata.py`.
> - `c7101511` (`refact: utils`) — Migrated all **13 Asset Management** `/utils/` endpoints + added `tests/asset_management_test/test_utils_metadata.py`.
> - `a44ba838` (`refact: procurement`) — Migrated all **9 Procurement** `/utils/` endpoints + added `tests/procurement_management/test_utils_metadata.py`.
> - `077c8bcb` (`refact: utils completed`) — Migrated **Accounting (18 endpoints including Banking, Cheque, Cash, EFT, Reconciliation, Payroll Config, COA Entity)**, **Project Management BOQ & Budgeting (3)**, **Planning & Forecasting (36+)**, and **Requisition Management (4)** + added 3 `test_utils_metadata.py` contract suites!
> - `18f48e66` (`fix: pagination limit`) — Raised `system_manager/utils/pagination_utils.py` `Pagination.max_page_size` to `2000`.
>
> **Two Massive Consequences for Frontend Refactoring:**
> 1. **Phase 0 is dramatically simpler:** **ZERO** legacy monolithic `/utils/` endpoints remain anywhere in the ERP backend! We do **NOT** need a `protocol: 'monolithic'` compatibility adapter in `@/core`! Every ERP `/utils/` endpoint now speaks **`MetadataBuilder`** (`?static=true` + `?<key>=true` + `<key>_search` + `<key>_page`), which aligns natively with `@/core`'s `useDropdownSource`!
> 2. **Urgent Live Contract Drift on Unrefactored Frontend Pages:** Every migrated `MetadataBuilder` endpoint now returns **`200 {}` (empty object)** when called with no flags (and **HTTP `400`** when a list flag is passed without `company_id` or its required parent ID). That means legacy frontend pages in **Inventory, Asset, Requisition, Procurement, Accounting, BOQ/Budgeting, and Planning** that still call positional `getUtils(companyId)` via `useModuleUtils` are **already misaligned with `sifat_erp`** and are directly repaired as we refactor each menu onto `@/core`!

### Quantitative Audit Summary

| # | ERP Menu | App Files | App LOC | Route Pages | Verified Backend Lookup Contract (`sifat_erp`) | Current Frontend State | Complexity Tier |
|---|---|---:|---:|---:|---|---|---|
| 1 | `erp-signatory` | 14 | 3,269 | 3 | **System A (`MetadataBuilder`)** (2/2) | Legacy `useDependencyDropdowns` | Tier 1 (Pilot) |
| 2 | `vendor-management` | 22 | 3,164 | 3 | **System B (`/dropdown/`)** | Legacy `vendorApi` + `useModuleUtils` | Tier 1 |
| 3 | `requisition-management` | 52 | 11,407 | 6 | **System A (`MetadataBuilder`)** (4/4) + `RH` | **⚠️ Stale positional `getUtils`** | Tier 2 (Pilot 2) |
| 4 | `asset-management` | 91 | 22,164 | 26 | **System A (`MetadataBuilder`)** (13/13) | **⚠️ Stale positional `getUtils`** | Tier 2 |
| 5 | `project-management` | 92 | 20,418 | 18 | **System A (`MetadataBuilder`)** (10/10) + 2 `RH` | Mixed (`useDependencyDropdowns` + **⚠️ stale BOQ/Budget**) | Tier 2 |
| 6 | `inventory-management` | 191 | 41,891 | 34 | **System A (`MetadataBuilder`)** (21/21) + **System B** (GRN/Issue `/lookups/`) + `RH` | **⚠️ Stale positional `getUtils`** | Tier 3 |
| 7 | `procurement-management` | 91 | 23,147 | 18 | **System A (`MetadataBuilder`)** (9) + **System B** (Vendor Bill/Adj `/lookups/`) + `RH` | **⚠️ Stale positional `getUtils`** + Bill `/lookups/` | Tier 3 |
| 8 | `sales-management` | 38 (+24 shared) | 5,023 (+2,942) | 28 | **System B (Bundled `/lookups/` & `/dropdown/`)** + `RH` | Custom `SalesDocumentList` + `erpHttp.js` | Tier 2–3 |
| 9 | `production-management` | 18 (+16 shared) | 2,071 (+1,888) | 17 | **System B (Bundled `/lookups/`)** + `RH` | Custom `SalesDocumentList` + `erpHttp.js` | Tier 2 |
| 10 | `accounting` | 179 (+9 shared) | 33,505 (+2,310) | 17 | **System A (`MetadataBuilder`)** (19) + **System B** (Payment/Intercompany `/lookups/`) + `RH` | **⚠️ Stale positional `getUtils`** + Payment `/lookups/` | Tier 4 |
| 11 | `planning-forecasting` | 351 (+17 shared) | 59,063 (+2,366) | 31 | **System A (`MetadataBuilder`)** (50+) + **System B** (Construction `/lookups/`) | Mixed (`useDependencyDropdowns` + **⚠️ stale Calendars/Budgets/Risks/etc.**) | Tier 4 |
| — | *Shared Signatory UI* (`src/components/signatory`) | *(6 shared)* | *(811)* | — | Used across ERP & HRM | Shared Core | Shared Core |
| | **TOTAL ERP FOOTPRINT** | **1,211** | **235,439** | **201** | **~110+ `MetadataBuilder` • System B `/lookups/` • 8 Report Hubs • 17 Bulk APIs** | **0/11 on `@/core`** | **6 Waves** |

*(Note: Non-ERP platform admin menus — `permissions` [28 files / 6,638 LOC / 7 pages] and `settings` [1 file / 11 LOC] — are tracked separately in Appendix A.)*

---

## 2. Deep Diagnosis: Verified ERP Backend Lookup Contracts & Quirks

Across the entire ERP backend (`TCL-NEXORA-ERP-API` on `sifat_erp`), there are now **only two active lookup protocols** (plus the Report Hub `catalogue/utils/` pattern):

```mermaid
flowchart TB
    subgraph Backend["Verified ERP Backend Lookup Landscape (sifat_erp)"]
        SA["System A: Unified MetadataBuilder /utils/\n(~110+ endpoints across 8 menus — 100% of /utils/)\n• ?static=true -> choices + flat companies[]\n• ?<key>=true&company_id=X -> { count, next, results }\n• <key>_page=N (20/page) & <key>_search=Q\n• No flags -> 200 {} | Missing company_id -> 400\n• Non-paginated add_value flags (statistics, po_lines, etc.)"]
        SB["System B: Dedicated /lookups/ & /dropdown/\n(Sales, Production, Customers, Vendors,\nPayment, Vendor Bill/Adj, Intercompany, GRN/Issue/Const)\n• B1 Bundled: GET .../<res>/lookups/?company=X -> { data: {...} }\n• B2 Per-entity: GET .../lookups/<entity>/?company_id=X&search=Q -> { results: [...] }\n• B3 Master: GET .../<res>/dropdown/?company_id=X&search=Q"]
        RH["Report Hubs (8 Frontend Hubs / 7 Backend Apps)\n• GET .../reports/catalogue/list/ & catalogue/utils/\n• GET .../reports/lookups/ (all except Inventory)"]
    end

    subgraph Target["Unified @/core Engine (Post Phase 0)"]
        REG["DROPDOWN_REGISTRY + Per-Field Flag Overrides\nuseDropdownSource (protocol: 'flag' | 'lookup')"]
        VAL["useQuery Helper for MetadataBuilder add_value Flags\n(statistics, po_lines, requisition_lines, coa config)"]
        REP["ReportHubPage + defineReportConfig (isHrm: false)"]
        UI["CrudFilterPanel • GlobalDropdown • RHFDropdown • RHFCompanyField"]
    end

    SA -->|"Native 'flag' protocol\n(exact key/search/page/parent mapping)"| REG
    SA -->|"Whole-object / array flags"| VAL
    SB -->|"protocol: 'lookup' + lookupFn\n(or bundled company lookup query)"| REG
    RH -->|"3-file Archetype C"| REP
    REG --> UI
```

### 2.1 Side-by-Side Comparison of the 2 Active Backend Protocols

| Dimension | System A: Unified `MetadataBuilder` `/utils/` | System B: Dedicated `/lookups/` & `/dropdown/` |
|---|---|---|
| **Backend Implementation** | `system_manager/utils/metadata_builder.py` (100% of `/utils/` endpoints across 8 menus!) | Custom ViewSet `@action(url_path='lookups')` / `url_path='dropdown'` or dedicated `*LookupViewSet` |
| **ERP Menus Using It** | **Inventory (21)**, **Asset (13)**, **Procurement core (9)**, **Accounting core & Banking/Cheque/Cash/EFT/Payroll (19)**, **Project Mgmt core & BOQ/Budget (10)**, **Planning & Forecasting & Construction & WIP (50+)**, **Requisition (4)**, **ERP Signatory (2)** | **B1 Bundled (`?company=X`, `{ data: {...} }`):** Sales (all), Production (all), Customers (`lookups/`), Accounting Intercompany<br>**B2 Per-entity (`?company_id=X`, `{ results: [...] }`):** Payment Mgmt, Vendor Bill, Vendor Adjustment, GRN/Material Issue pickers, Construction lookups<br>**B3 `/dropdown/`:** Vendors, Suppliers, Vendor Types, Customer Groups, Payment Terms |
| **Static vs Dynamic Split** | Explicit: `?static=true` returns ONLY static choices + flat `companies` (`CompanyModelSnapshotListSerializer`). Each dynamic list requires `?<key>=true`. | **B1:** Single company-scoped bundle `{ data: { statuses, customers, items, ... } }`<br>**B2/B3:** Separate company endpoint (`lookups/companies/`) + per-entity searchable routes |
| **Server Pagination & Search** | **Yes:** 20 rows/page via `<key>_page=N`, searched via `<key>_search=Q` (plus legacy aliases via `search_for(key, legacy)`). Returns `{ count, next, results }`. | **B1:** Unpaginated company-scoped lists inside `{ data }`<br>**B2/B3:** Searchable (`?search=Q`), some paginated (`{ results, next }`) or capped (`[:200]`) |
| **Empty / Missing Scope Behavior** | No flags → **`200 {}`** (except `resource-planning/capacity/utils/?project=X` → `{ company_id }`).<br>List flag without `company_id` / `project` / required parent → **HTTP `400`** (or key omitted for a few optional-parent flags like `asset_sub_categories` & `requisition_lines`). | Missing/unauthorized company → HTTP `400` or `403`. |
| **Non-Paginated `add_value` Flags** | A few flags return a whole dict or plain array instead of `{ count, next, results }`: `statistics`, `accouting_configuration_info`, `accounting_condigurations`, `po_lines` (+ `po_header`), `requisition_lines`, `work_breakdown_hierarchy`. | N/A |
| **Target `@/core` Pattern** | **Native `useDropdownSource` (`protocol: 'flag'`, default)** with exact `<key>` flag/response/search/page mapping + `useQuery` for `add_value` blocks. | **`useDropdownSource` (`protocol: 'lookup'` + `lookupFn`)** for B2/B3, or shared `useQuery(['lookups', base, companyId])` for B1 bundled endpoints. |

### 2.2 `MetadataBuilder` Key Differences vs HRM & Exact Backend Quirks Reference

> [!WARNING]
> **Do NOT blindly copy HRM's `DROPDOWN_REGISTRY` conventions onto ERP!**
> While ERP `MetadataBuilder` uses the same `?static=true` + `?<flag>=true` architecture as HRM, our audit of `metadata_builder.py` and all 6 backend `test_utils_metadata.py` files uncovered **5 critical contract differences** that every developer/agent must respect:

1. **Plural Flag & Response Keys (Matching `<key>` Everywhere):**
   - HRM frequently used singular request flags with plural response keys (e.g., `?employee=true` → `res.employees`, `employees_page`, `employee_search`).
   - ERP `MetadataBuilder`'s `add_list()` / `add_rows()` defaults to the **EXACT SAME `<key>`** for the boolean flag, the response object key, `<key>_page`, AND `<key>_search`! Examples:
     - `?categories=true` → `res.categories` (`categories_page`, `categories_search`)
     - `?asset_categories=true` → `res.asset_categories` (`asset_categories_page`, `asset_categories_search`)
     - `?suppliers=true` → `res.suppliers` (`suppliers_page`, `suppliers_search`)
     - `?company_journals=true` → `res.company_journals` (`company_journals_page`, `company_journals_search`)
   - *However*, older `MetadataBuilder` methods (`add_uom`, `add_warehouse`, `add_project`, `add_employees`, `add_account`, etc.) and individual endpoints still mix singular and plural keys (e.g., `item/utils/` uses `categories`, `sub_categories`, `tax_codes`, `uom`, `warehouse`, `supplier`; `batch/utils/` uses `items` with `item_search`!). **Always verify exact keys in the domain's `test_utils_metadata.py`!**

2. **Exact Backend Typos & Non-Standard Keys to Preserve Verbatim (NEVER "Auto-Correct" on Frontend!):**

| Domain | Exact Backend URL / Flag / Field | Note / Quirk |
|---|---|---|
| Asset Mgmt | `/api/asset-management/utils/asset-maintainance-plan/utils/` | `maintainance` spelling (not `maintenance`) |
| Asset Mgmt | `asset-sub-category-approval-level/utils/?categories=true` | Row primary key is **`pk`** (not `id`!), whereas `my-asset-request/utils/?categories=true` returns **`id`** |
| Procurement | `/api/procurement/utils/comparision-cs/utils/` | `comparision` spelling |
| Procurement | `procurement-accounting-config/utils/?accounts=true` | When `CompanyAccountingConfig` is missing, returns placeholder row `[{ id: "-1", ... }]` |
| Accounting | `account/utils/?accouting_configuration_info=true` | `accouting` spelling (`add_value` whole object) |
| Accounting | `journal-entries/utils/?accounting_condigurations=true` | `condigurations` spelling (`add_value` whole object) |
| Accounting | `accounting-configuration/utils/?statistics=true` | Returns **`403`** if `company_id` is outside caller's companies |
| Accounting | `cheque/utils/?cheque_leafs=true&cheque_book_id=X` | `leafs` spelling (also `cheque_books` requires `bank_account_pk`) |
| Accounting | `payroll-accounting-config/utils/?accounts=true` | Same `[{ id: "-1", ... }]` placeholder when `CompanyAccountingConfig` is missing |
| Accounting | `coa-entity/utils/?coa_entity_instances=true&coa_entity_type=Project` | Returns `{ coa_entity_id, coa_entity_name }` rows; requires `coa_entity_type` (400 if omitted) |
| Inventory | `receiving/grn/utils/?po_lines=true&po_id=X` | Returns plain array `po_lines: [...]` + `po_header: {...}` (not paginated!) |
| Inventory | `receiving/grn/utils/?requisitions_general=true` | Exact key `requisitions_general` |
| Inventory | `batch/utils/?items=true&item_search=Q` | Search param is `item_search` (also supports `items_search` via `search_for`) |
| Requisition | `informations/utils/?projects=true` | Returns `{ project_id, project_code, project_name }` (not `id`) |
| Requisition | `informations/utils/?cost_center=true&project_code=X` | Project-scoped flags require `project_code` (400 if omitted) |
| Planning | `planning/schedules/utils/?calendars=true&project=PM-PRJ-01` | Resolves company from **`?project=<code>`** (or `company_id`); project outside user's locations returns **400** |
| Planning | `resource-planning/capacity/utils/?project=PM-PRJ-01` | Intentional 0-flag exception: returns `{ company_id: "..." }` |
| Construction | `construction/contracts/utils/?static=true` | Choice key is **`contract_typer_choice`** (`typer` spelling) |
| Multiple | Currency search | Legacy alias `currenct_search` is still accepted alongside `currency_search` |

3. **Zero 2D `companies: [[...]]` Remaining on `sifat_erp`:**
   - Verified across all Python files in `TCL-NEXORA-ERP-API`: `MetadataBuilder.add_companies()` and `CompanyModelSnapshotListSerializer` now return flat `companies: [{ id, company_name, company_short_name, ... }]`. (Phase 0's `normalizeCompanies` still defensively flattens 2D arrays just in case an unmigrated branch or edge endpoint returns one.)

### 2.3 Critical `@/core` & Frontend/Backend Gap Matrix (Q1–Q10)

Every one of these gaps exists in the frontend codebase today and **must be solved centrally in Phase 0**:

| # | Gap / Contract Quirk | Where It Occurs | Why Current `@/core` Fails | Required Phase 0 Fix |
|---|---|---|---|---|
| **Q1** | **Company label field is `company_name`, not `name`** | **Every ERP menu** (HRM uses `name`; ERP uses `company_name`, and System B `/lookups/companies/` uses `label`) | `DROPDOWN_REGISTRY.company` has `labelKey: 'name'`; `CrudFilterPanel.jsx:168` hardcodes `<CompanyFilter labelKey="name" />`; options fall back to raw UUID strings! | Change `DROPDOWN_REGISTRY.company.labelKey` to `(c) => c?.company_name \|\| c?.name \|\| c?.label \|\| ''`; remove hardcoded `labelKey="name"` from `CrudFilterPanel.jsx`. |
| **Q2** | **Heterogeneous company payload envelopes** | `MetadataBuilder` returns `{ companies: [...] }`; System B `/lookups/companies/` returns `{ results: [{ id, label }] }`; Intercompany returns `{ data: { companies: [...] } }`; older branches returned 2D `[[...]]` | `useCompanySolver` & `useCrudList` expect flat `res.companies`. | Create `normalizeCompanies(res)` helper in `@/core/utils` that unwraps `{ companies }`, `{ data: { companies } }`, `{ results }`, and defensively flattens 2D arrays. |
| **Q3** | **Alternate scope query parameters** | Most ERP uses `company_id`; **Sales, Production, Customers** use `company`; **COA & Bank/Cheque** use `company_uuid`; **Planning** uses `project=<code>` (or `company_id`); **BOQ/Requisition** use `project_code`; **Asset List** puts company in URL path `/asset/${companyId}/list/` | `useCrudList` hardcodes `{ company_id: company }`; `useDropdownSource` hardcodes `params.company_id = companyId`. | Support `companyParamKey` (default `'company_id'`) in `module.config.js` / `createCrudApi(..., { paramKeyMap })` and `useDropdownSource`; handle path-scoped endpoints cleanly in `<name>Api.js`. |
| **Q4** | **Two backend pagination envelopes** | Standard `system_manager/utils/pagination_utils.py` (`Pagination`) returns flat `{ count, total_pages, current_page, page_size, next, previous, results }`. **HOWEVER**, `requisition_management/pagination.py` (`CustomPageNumberPagination`), `bulk_operations/viewsets.py`, `accounting/subsidiary_ledger_management`, and Sales/Production views return **nested** `{ pagination: { current_page, total_pages, page_size, total_count, next_page, previous_page }, results: [...] }` | `useCrudList.js:121` only reads `listData?.count` & `listData?.total_pages`; `useCrudTab.js:184` only reads `rawData?.count`. Nested `pagination.total_count` is ignored! | Add `normalizePaginatedResponse(data, fallbackPage, fallbackPageSize)` in `@/core/utils` and wire it into `useCrudList`, `useCrudTab`, and `createCrudApi`. |
| **Q5** | **Dual-backend HTTP client missing `ERP_BASE_URL`** | ALL 11 ERP menus hit `ERP_BASE_URL` (port 4000); `src/utils/httpClient.js` only prepends `BaseURL` (HRM port 8000). Meanwhile `src/utils/erpHttp.js` uses raw `fetch` without `authenticatedFetch` error normalization. | Calling `http.get('/api/inventory-management/...')` hits port 8000 (404)! | Refactor `src/utils/httpClient.js` into `createHttpClient(baseUrl)` exporting `http` (HRM) and `erpHttp` (ERP), both powered by `authenticatedFetch` + `handleApiError`. Update `createCrudApi` to accept `client`. |
| **Q6** | **Broken/Incomplete `ERP_PATH_PREFIXES` in Bulk Upload** | `src/components/bulk/bulkUploadApi.js:70-82` omits `/api/customer-management`, `/api/sales`, `/api/production`, `/api/asset-management`, `/api/system-manager`. | `customerBulkApi` currently routes to **HRM port 8000** by mistake! | Add all missing ERP prefixes to `ERP_PATH_PREFIXES`, ensure `CrudListPage`/`CrudTabTable` pass `{ isHrm: config.isHrm }`, and upgrade `bulkUploadApi.js` to use `authenticatedFetch`. |
| **Q7** | **Non-`[id]` dynamic route params & non-`id` primary keys** | `[paymentId]`, `[receiptId]`, `[entryId]`, `[billId]`, `[adjustmentId]`, `[projectId]`, `[boqHeaderId]`, `[budgetHeaderId]`, `[accountId]`, `[pk]`, `[code]`; `project` rows identify by `project_code`. | `useCrudDetails.js:58` hardcodes `params?.id`; `useCrudList.js:287` hardcodes `record?.id \|\| record?.pk`. | Add `idParam` option in `module.config.js` / `useCrudDetails` and `rowKey` support in `useCrudList.getRowUrl` / `CrudListPage`. |
| **Q8** | **ERP workflow actions & signatory `isHrm` defaults** | ERP documents use `submit-approval`, `resubmit`, `reopen`, `revise`, `post`, `release`, `archive`, `payment_hold`, `credit_hold`. `DetailsHeader.jsx:98` defaults `isHrm` to `true` when undefined. | `CANONICAL_ACTIONS` lacks `post`, `release`, `resubmit`, `reopen`, `revise`, `archive`; `DetailsHeader` needs `boq_budget_latest_version_pk` & `task_type_id` resolution. | Extend `PERMISSIONS`, `DETAILS_ACTIONS`, `CANONICAL_ACTIONS`, and `useCrudDetails` auto-wiring with ERP verbs; ensure `ERP_FEATURES` sets `isHrm: false` so `DetailsHeader` routes signatory actions to `ERP_BASE_URL`. |
| **Q9** | **Per-endpoint `MetadataBuilder` key/param variance & `lookup` protocol** | ERP `MetadataBuilder` endpoints vary flag/response/search/page/value keys across endpoints (`categories` vs `asset_categories` vs `item_categories`, `pk` vs `id`, `project_code` vs `id`, `project` vs `company_id`), AND System B uses dedicated `/lookups/` & `/dropdown/` routes. | `useDropdownSource` currently reads `apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey` ONLY from static `DROPDOWN_REGISTRY[type]` and has no `lookupFn` adapter for System B. | Support optional per-call overrides (`apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey`, `companyParamKey`, `extraParams`) AND `protocol: 'lookup'` + `lookupFn` on `useDropdownSource` / `GlobalDropdown` / `RHFDropdown`! |
| **Q10** | **`BaseURL.jsx` `followPageHost` asymmetry** | `src/components/utils/BaseURL.jsx:35` wraps `BaseURL` in `followPageHost(...)` for LAN/localhost dev consistency, but leaves `ERP_BASE_URL` unwrapped. | Mixed-host CORS/cookie friction on LAN dev servers. | Wrap `ERP_BASE_URL` with `followPageHost(...)` consistently with `BaseURL`. |

---

## 3. Phase 0: Mandatory `@/core` Foundation Upgrades for ERP

**CRITICAL RULE:** Complete **Phase 0** in a single dedicated, fully tested PR **before** refactoring Wave 1 ERP modules. Zero breaking changes to any of the 88 existing HRM modules are permitted; all existing Vitest suites must remain 100% green.

> [!TIP]
> Because the backend developer already retired 100% of monolithic `/utils/` endpoints on `sifat_erp`, Phase 0 does **NOT** need a monolithic adapter or client-side fan-out deduplication layer — keeping `@/core` lean, clean, and strictly server-paginated!

### Phase 0 Work Breakdown

| Task ID | Target File(s) | Exact Engineering Deliverable | Verification Test |
|---|---|---|---|
| **P0.1** | `src/utils/httpClient.js`<br>`src/core/utils/createCrudApi.js`<br>`src/core/utils/index.js`<br>`src/components/utils/BaseURL.jsx` | Export `createHttpClient(baseUrl)` and singleton `erpHttp = createHttpClient(ERP_BASE_URL)` alongside `http` (HRM). Support `client` option in `createCrudApi` (defaulting to `http` for backward compatibility). Support `paramKeyMap` in `createCrudApi`. Wrap `ERP_BASE_URL` with `followPageHost`. Re-export `erpHttp` from `@/core`. | Update `src/__tests__/httpClient.test.js` covering `erpHttp` URL resolution, silent refresh via `authenticatedFetch`, 400 error JSON preservation, and blob downloads. |
| **P0.2** | `src/core/utils/normalizeErpData.js` *(new)*<br>`src/core/hooks/useCrudList.js`<br>`src/core/hooks/useCrudTab.js`<br>`src/core/hooks/useCompanySolver.js` | Create two pure helpers exported from `@/core`:<br>1. `normalizeCompanies(res)`: handles `{ companies: [...] }`, `{ data: { companies: [...] } }`, `{ results: [{ id, label }] }`, and defensively flattens 2D `[[...]]`, resolving `company_name \|\| name \|\| label`.<br>2. `normalizePaginatedResponse(data, fallbackPage, fallbackPageSize)`: normalizes both flat `system_manager.utils.pagination_utils.Pagination` (`{ count, total_pages, current_page, next, previous, results }`) AND nested `requisition_management.pagination.CustomPageNumberPagination` / Sales / Bulk (`{ pagination: { total_count, total_pages, current_page, next_page, previous_page }, results }`).<br>Wire both into `useCrudList`, `useCrudTab`, and `useCompanySolver`. | Unit tests in `src/__tests__/erpFoundation.test.js` covering all company shapes and both pagination envelopes; run existing `crudListPage.test.jsx` & `useCompanySolver.test.jsx`. |
| **P0.3** | `src/services/dropdown/useDropdownSource.js`<br>`src/core/config/dropdownRegistry.js`<br>`src/core/components/crud/CrudFilterPanel.jsx`<br>`src/core/components/form/RHFCompanyField.jsx`<br>`src/components/form/GlobalDropdown.jsx` | **Dual-Protocol ERP Lookup Support (`'flag'` [MetadataBuilder] & `'lookup'` [System B]):**<br>1. Fix `DROPDOWN_REGISTRY.company.labelKey` to `(c) => c?.company_name \|\| c?.name \|\| c?.label \|\| ''` and remove hardcoded `labelKey="name"` from `CrudFilterPanel.jsx`.<br>2. Support optional per-call overrides on `useDropdownSource` / `GlobalDropdown` / `RHFDropdown` (`apiKey`, `responseKey`, `searchParam`, `pageParam`, `valueKey`, `labelKey`, `companyParamKey`, `extraParams`) so `MetadataBuilder`'s exact `<key>` / `<key>_search` / `<key>_page` / `project` / `project_code` conventions work cleanly without exploding `DROPDOWN_REGISTRY` with near-duplicate keys.<br>3. Add `protocol: 'lookup'` + `lookupFn` support for System B `/lookups/<entity>/` and `/dropdown/` endpoints (sends `{ [companyParamKey]: companyId, ...deps, search, page }`, reads `res?.results ?? res?.data ?? res`).<br>4. Propagate `config.utilsMode` (`'flag' \| 'lookup'`) and `config.companyParamKey` (`'company_id' \| 'company' \| 'company_uuid'`) from `useCrudList` → `CrudFilterPanel` → `GlobalDropdown`.<br>5. Ensure `RHFCompanyField` reads `record?.company_details?.company_name \|\| record?.company_details?.name \|\| record?.company_name`. | New `src/__tests__/erpDropdownProtocols.test.jsx` verifying: (a) `MetadataBuilder` plural keys (`categories`, `categories_page`, `categories_search`); (b) per-field overrides (`pk`, `project_code`, `project`); (c) `protocol: 'lookup'` pagination & search; (d) `company_name` & `{ results: [{ id, label }] }` rendering. |
| **P0.4** | `src/core/hooks/useCrudDetails.js`<br>`src/core/hooks/useCrudList.js`<br>`src/core/components/crud/CrudListPage.jsx` | Add `idParam` option in `useCrudDetails` (`recordId ?? (config?.idParam ? params?.[config.idParam] : undefined) ?? params?.id ?? params?.pk ?? firstDynamicParam`) and `rowKey` support in `useCrudList.getRowUrl` & `CrudListPage` (`row?.[config.rowKey] ?? row?.id ?? row?.pk`). Support `companyParamKey` in `useCrudList`. | Add cases to `src/__tests__/crudDetailsPage.test.jsx` and `src/__tests__/crudListPage.test.jsx`. |
| **P0.5** | `src/components/bulk/bulkUploadApi.js` | Add missing ERP prefixes to `ERP_PATH_PREFIXES`: `/api/customer-management`, `/api/sales`, `/api/production`, `/api/asset-management`, `/api/system-manager`. Migrate internal `fetch(...)` calls in `bulkUploadApi.js` to `authenticatedFetch`. | Update `src/__tests__/bulkUploadRouting.test.js` covering all 16 ERP prefixes. |
| **P0.6** | `src/core/constants/actions.js`<br>`src/core/components/details/canonicalActions.js`<br>`src/core/hooks/useCrudDetails.js`<br>`src/core/components/details/DetailsHeader.jsx`<br>`src/utils/erpSignatoryApi.js` | Extend `PERMISSIONS`, `DETAILS_ACTIONS`, `CANONICAL_ACTIONS`, and `useCrudDetails` workflow auto-wiring with ERP verbs: `POST` (`post`), `RELEASE` (`release`), `RESUBMIT` (`resubmit`), `REOPEN` (`reopen`), `REVISE` (`revise`), `ARCHIVE` (`archive`). Fix `DetailsHeader` signatory resolvers to support ERP `boq_budget_latest_version_pk` and `resolvedSignatoryDetails?.task_type_id`, and respect `config?.isHrm === false`. Migrate `src/utils/erpSignatoryApi.js` onto `erpHttp` / `http`. | Update `src/__tests__/approvalsAndHistory.test.js` and `src/__tests__/crudDetailsPage.test.jsx`. |
| **P0.7** | `src/__tests__/testKit/testCrudApi.js`<br>`src/__tests__/testKit/index.js` | Extend `testCrudApi(apiObject, { basePath, client = http, methods })` so ERP modules pass `{ client: erpHttp }`. Add `testReportHubConfig(config, reportApi)` helper for the 8 ERP Report Hubs. | Verify all existing HRM tests + new ERP testKit tests pass via `npx vitest run`. |
| **P0.8** | `guides/MODULE_REFACTORING_GUIDE.md` | Per the mandatory **Global Setup Synchronization Protocol** (Section 4 of `MODULE_REFACTORING_GUIDE.md`), update Section 3 (Living Catalog) when Phase 0 lands to document `erpHttp`, `normalizeCompanies`, `normalizePaginatedResponse`, `protocol: 'lookup'`, per-field dropdown overrides, and ERP action constants. | Verify `coreIndexExports.test.js` passes. |

> [!WARNING]
> **PermissionsStore Performance Guardrail for `ERP_FEATURES`:**
> `src/context/PermissionsStore.jsx:15-23` pre-loads `view` permission for **every key in `FEATURES_REGISTRY`** at app startup.
> Register each ERP menu's `FEATURE_KEYS` and `ERP_FEATURES` entries **during that menu's refactoring wave** (never bulk-dump unverified placeholder keys upfront), matching the exact `key` values in `src/assets/data/menu-items.js` — including hidden permission keys!

---

## 4. ERP Module Archetypes (Extending A–C to A–F)

HRM modules fit cleanly into 3 archetypes (**A: Lifecycle CRUD**, **B: Master Data Modal**, **C: Report Hub**). ERP adds multi-line commercial/financial documents, multi-tab operational hubs, and specialized interactive canvases. We standardize **6 Archetypes (A–F)**:

```mermaid
flowchart TD
    M["Any ERP Module"] --> Q1{"Analytics / Section-Spec\nReport Catalogue?"}
    Q1 -->|Yes| C["Archetype C: Report Hub\n<ReportHubPage /> + defineReportConfig\n(~8-line page.jsx + optional interactiveGroup)"]
    Q1 -->|No| Q2{"Specialized Visual Canvas?\n(Tree, Gantt, Kanban, Cockpit,\nSummarizer, MRP, Allocator)"}
    Q2 -->|Yes| F["Archetype F: Specialized Workbench\nStandardize shell on @/core:\nModuleGuard, PageTitle, erpHttp,\nuseCompanySolver, RHF Modals, Tests.\nPRESERVE domain visual canvas."]
    Q2 -->|No| Q3{"Multi-Tab Workspace or\nMulti-Step Config Wizard?"}
    Q3 -->|Yes| E["Archetype E: Multi-Tab / Wizard Hub\nCrudTabs + per-tab RBAC feature keys +\nembedded CrudListPage / CrudTabTable"]
    Q3 -->|No| Q4{"Header + Dynamic Line-Items\nGrid & Live Financial Math?"}
    Q4 -->|Yes| D["Archetype D: Commercial / Financial Document\nCrudListPage + CrudDetailsPage +\nMode B RHF useFieldArray Line Editor +\nERP Signatory + PDF/Excel Preview"]
    Q4 -->|No| Q5{"Needs Dedicated [id]\nDetails / Lifecycle Page?"}
    Q5 -->|Yes| A["Archetype A: Full Lifecycle CRUD\nCrudListPage + CrudDetailsPage +\n3-Config Standard + Optional CrudTabTable"]
    Q5 -->|No| B["Archetype B: Master Data / Config\nCrudListPage (isNavigation=false) +\nMode A CrudFormModal (zero modal JSX)"]
```

### Summary of Archetypes A–F

| Archetype | Description | Canonical `@/core` Shell | Typical ERP Examples | Target Reduction |
|---|---|---|---|---|
| **A** | **Full Lifecycle CRUD** | `CrudListPage` + `CrudDetailsPage` + 3-Config + optional `CrudTabTable` & ERP Signatory | `erp-signatory-engine`, `vendors`, `customers`, `project`, `work-type`, `work-breakdown`, `project-types`, `item`, `item-category`, `item-sub-category`, `warehouse-management`, `unit-of-measurement`, `uom-conversion`, `asset*` (13 modules), `terms-and-conditions`, `work-centers`, `routings` | 70–85% LOC reduction |
| **B** | **Master Data / Config (Modal-Only)** | `CrudListPage` (`isNavigation={false}`) + `CrudFormModal` (Mode A) or `CrudModal` (Mode B) | `vendor-types`, `customer-groups`, `payment-terms`, `voucher-type-management`, `cash-management`, `electronic-banking`, `adjustment-reason-accounts`, `batch`, `serial`, `project-works`, `project-signatory`, `sales-configuration`, `production-configuration`, `payroll-accounting-config`, `procurement-accounting-config` | 75–90% LOC reduction |
| **C** | **Report Hub** | `ReportHubPage` + `defineReportConfig` + `createReportApi` (+ optional `interactiveGroup`) | All **8 ERP Report Hubs**: `accounting-reports`, `project-reports`, `project-financial-reports`, `requisition-reports`, `procurement-reports`, `sales-reports`, `production-reports`, `inventory-reports` | 60–90% LOC reduction (`inventory-reports` 262 → ~25 lines) |
| **D** | **Multi-Line Commercial / Financial Document** | `CrudListPage` + `CrudDetailsPage` + Mode B RHF `useFieldArray` Line Editor + `CrudSubTable`/`CrudTabTable` + ERP Signatory + PDF Preview Proxy | `voucher-management` + `voucher-details`, `payment-management`, `receipt-management`, `boq-management`, `budget-management`, `requisition-list` + `requisition-details`, `request-for-quotation`, `supplier-quotation`, `comparative-statement`, `purchase-order`, `vendor-bill`, `vendor-adjustment`, `quotations`, `sales-orders`, `deliveries`, `sales-invoices`, `sales-returns`, `credit-notes`, `debit-notes`, `write-offs`, `intercompany`, `price-lists`, `manage-meterials-received` (GRN), `qc-inspection`, `material-issue`, `opening-stock`, `stock-adjustment`, `stock-transfer`, `bom`, `production-orders`, `production-execution`, `overhead-true-up` | 50–70% LOC reduction (preserves financial calculation helpers & line math) |
| **E** | **Multi-Tab / Wizard Operational Hub** | `ModuleGuard` + `PageTitle` + `useCompanySolver` + `CrudTabs` (independent per-tab `feature: FEATURE_KEYS.XYZ`) + embedded `CrudListPage` / `CrudTabTable` | `accounting-configuration` (5-step wizard), `bank-management`, `cheque-management` (4 tabs), `bank-reconciliation`, `stock-management` (3 tabs), `receivables`, `revenue`, `planning-forecasting/structure` (6 tabs), `planning-forecasting/resources` (4 tabs), `planning-forecasting/construction` (7 tabs + nested sub-tabs), `planning-forecasting/projects/[code]` (12-tab workspace) | 45–65% LOC reduction |
| **F** | **Specialized Visual / Analytical Workbench** | Standardize **perimeter only** (`ModuleGuard`, `PageTitle`, `erpHttp`, `useCompanySolver`, RHF create/edit modals, `FEATURES_REGISTRY`, Vitest contract tests); **preserve specialized canvas** | `chart-of-accounts` (lazy expandable COA tree), `requisition-summarizer` + `daily-site-requisitions`, `collections` (AP/AR interactive waterfall allocator), `mrp` + `production-costing`, `gl-reconciliation`, `planning-forecasting/cockpit`, `planning-forecasting/calendars`, `planning-forecasting/analytics`, Gantt/Kanban/DependencyNetwork canvases | 30–50% LOC reduction (zero UX regressions) |

---

## 5. Phased Menu-Wise Execution Roadmap (Waves 0–6)

Because `sifat_erp` has **already migrated all `/utils/` endpoints onto `MetadataBuilder`**, our wave ordering prioritizes: **(1) Phase 0 foundation first**, **(2) Fast validation pilots covering BOTH System A (`MetadataBuilder` + nested pagination) and System B (`/lookups/` + `/dropdown/`)**, **(3) Rapidly fixing the menus with live `useModuleUtils` → `MetadataBuilder` contract drift** (Requisition → Asset & Project → Inventory → Procurement), **(4) Retiring the custom Sales/Production mini-framework**, and **(5) Completing the two largest workspaces (Accounting & Planning)**.

```mermaid
flowchart LR
    W0["Wave 0: Foundation\nPhase 0 @/core ERP\nUpgrades (P0.1–P0.8)"]
    W1["Wave 1: Pilots & Quick Wins\n• erp-signatory (Pilot A: MB)\n• All 8 ERP Report Hubs (Arch C)\n• requisition-mgmt (Pilot B: MB* + nested pagination)\n• vendor-mgmt (Pilot C: System B)"]
    W2["Wave 2: Assets & Projects\n• asset-management (13 MB*)\n• project-management (9 MB/MB*)\n• 9 Bulk APIs + Signatory"]
    W3["Wave 3: Inventory Mgmt\n• inventory-management (19 MB* + GRN/Issue LKP)\n• Fixes largest stale-utils surface"]
    W4["Wave 4: Procurement (P2P)\n• procurement-management (9 MB* + Bill/Adj LKP)\n• Full P2P Document Chain"]
    W5["Wave 5: Sales & Production\n• sales-management (17 LKP)\n• production-management (9 LKP)\n• Retires SalesDocumentList & erpHttp.js"]
    W6["Wave 6: Accounting & Planning\n• accounting (13 MB*/LKP)\n• planning-forecasting (7 MB/MB* hubs)\n• Retires all legacy ERP hooks"]

    W0 --> W1 --> W2 --> W3 --> W4 --> W5 --> W6
```

### Detailed Wave Schedule & Exit Gates

#### Wave 0 — ERP Core Foundation (1 Dedicated PR)
* **Goal:** Ship P0.1–P0.8 (`erpHttp`, `normalizeCompanies`, `normalizePaginatedResponse`, `useDropdownSource` dual-protocol `'flag'` [with per-field `MetadataBuilder` overrides] + `'lookup'`, `idParam`/`rowKey`, `ERP_PATH_PREFIXES` fix, ERP `CANONICAL_ACTIONS` & signatory parity, `testCrudApi` ERP client support).
* **Exit Gate:** 100% of existing HRM Vitest tests green + new `erpFoundation.test.js` & `erpDropdownProtocols.test.jsx` passing. Zero changes to existing ERP pages yet.

#### Wave 1 — Pilots & Quick Wins (~17 Modules — Validates Every Phase 0 Primitive!)
* **1A. Pilot A — `erp-signatory`** (2 modules, 3,269 LOC — **`MetadataBuilder`**):
  * Refactor `erp-signatory-engine` (`page.jsx` + `[id]/page.jsx`) and fold child `erp-signatory-layers` into `CrudTabTable` inside `[id]/page.jsx`.
  * **Validates:** `ERP_FEATURES`, `erpHttp`, `MetadataBuilder` `?static=true` + `?content_type=true` / `?employee=true`, `CrudDetailsPage` + `CrudTabTable` with independent hidden feature permission (`erp-signatory-layers`).
* **1B. All 8 ERP Report Hubs (Cross-Menu Quick Win — Archetype C):**
  * Convert all 8 hubs to the 3-file `<ReportHubPage />` + `defineReportConfig` + `createReportApi` standard: `project-reports`, `project-financial-reports`, `requisition-reports`, `procurement-reports`, `sales-reports`, `production-reports`, `accounting-reports` (with `interactiveGroup`), and `inventory-reports` (replacing its 262-line legacy clone with `ReportHubPage` + `interactiveGroup`!).
  * **Validates:** `defineReportConfig` with `isHrm: false` (`companyNameKey: 'company_name'`), `testReportHubConfig`.
* **1C. Pilot B — `requisition-management`** (4 remaining modules, ~11.1k LOC — **`MB*` recently migrated + nested pagination**):
  * Refactor `requisition-list`, `approved-requisitions`, `requisition-details/[id]`, and `daily-site-requisitions` / `requisition-summarizer` (Archetype F perimeter).
  * **Validates:** Converting legacy positional `useModuleUtils` → `MetadataBuilder` (`?static=true`, `?unit=true`, `?projects=true`, `?employees=true`, `?company_warehouse=true`, `?cost_center=true&project_code=X`, `?dates=true`), **nested `requisition_management/pagination.py` envelope**, and ERP Signatory!
* **1D. Pilot C — `vendor-management`** (2 modules, 3,164 LOC — **System B `/dropdown/`**):
  * Refactor `vendor-types` (Archetype B) and `vendors` (Archetype A + capabilities/type-assignments tabs via `CrudTabTable`).
  * **Validates:** System B `protocol: 'lookup'` (`items-dropdown`, `categories-dropdown`), plus replacing `vendors`' old cross-module call to `journal-entries/utils/`!

#### Wave 2 — `asset-management` (13 Modules, ~22.2k LOC) & `project-management` (9 Remaining Modules, ~20.4k LOC)
* **Why Second:** Both menus are **100% `MetadataBuilder`** on `sifat_erp`. Refactoring `asset-management` repairs all 13 stale legacy `useModuleUtils` callers against `sifat_erp` in a clean, symmetrical CRUD suite; refactoring `project-management` repairs BOQ/Budgeting stale utils AND showcases 9 `createBulkApi` integrations!
* **2A. `asset-management` Order (all 13 endpoints verified in `tests/asset_management_test/test_utils_metadata.py`):**
  1. Categories & Signatory: `asset-category`, `asset-sub-category`, `asset-subcategory-signatory` (note: `categories` rows return `pk`, not `id`!).
  2. Core Asset & Logs: `asset` (path-scoped `/asset/${companyId}/list/`; cascading `asset_categories` → `asset_sub_categories` with `category_id`), `asset-assignment`, `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan` (preserve `asset-maintainance-plan` URL!).
  3. Workflows & Self-Service: `all-asset-requests`, `all-asset-return-requests` (`[pk]`), `my-asset-requests` & `my-asset-return-requests` (`useCurrentEmployee`!).
* **2B. `project-management` Order (verified in `tests/project_management/planning_and_forecasting/test_utils_metadata.py`):**
  1. Master Data & Setup: `project-types` (A), `work-type` (A), `work-breakdown` (A), `project-works` (B), `project-signatory` (B).
  2. Core Entity: `project` (`[projectId]`, `rowKey: 'project_code'`, Master Bulk Upload).
  3. Complex Documents (Archetype D): `boq-management` + `boq-items/[boqHeaderId]` (incl. `work_breakdown_hierarchy` `add_value`), then `budget-management` + `budget-items/[budgetHeaderId]` (now `MetadataBuilder`! + Signatory `boq_budget_latest_version_pk` + Version Revisions).

#### Wave 3 — `inventory-management` (19 Remaining Modules, ~41.9k LOC — 21 `MetadataBuilder` Endpoints + GRN/Issue `/lookups/`)
* **Why Third:** Highest-traffic `MB*` menu with 21 backend endpoints newly migrated in `570c60ca` (verified in `tests/inventory_management_test/test_utils_metadata.py`).
* **Execution Order Inside Menu:**
  1. Simple Master Data: `unit-of-measurement`, `uom-conversion`, `item-category`, `item-sub-category`, `adjustment-reason-accounts`, `batch`, `serial`.
  2. Core Master & Warehouses: `item` (`categories`, `sub_categories` [dep `category_id`], `uom`, `tax_codes`, `warehouse`, `supplier` + bulk + suppliers tab + clone + bulk activate/deactivate), `warehouse-management` (dashboard + bin locations `CrudTabTable`).
  3. Transactional Documents (Archetype D): `opening-stock`, `manage-meterials-received` (GRN — `MetadataBuilder` `purchase_orders`, `warehouse`, `currency`, `requisitions_general` + `add_value` `po_lines`/`po_header` + GRN `/lookups/` + 2-spec `grnBulkApi` + PDF preview), `qc-inspection` + `debit-note/[id]`, `material-issue` (`MetadataBuilder` + `/lookups/` + bulk submit), `stock-adjustment` + `physical-count/[id]`, `stock-transfer`.
  4. Operational & Reconciliation Workbenches (Archetype E/F): `stock-management` (3-tab hub: Balance, Ledger, Analytics with hidden feature keys), `gl-reconciliation`.

#### Wave 4 — `procurement-management` (9 Remaining Modules, ~23.1k LOC — 9 `MetadataBuilder` + 2 System B `/lookups/`)
* **Verified in:** `tests/procurement_management/test_utils_metadata.py` + `procurement/vendor_bill/views/lookup_views.py` + `procurement/vendor_advance/views/vendor_advance_views.py`.
* **Execution Order Inside Menu:**
  1. Setup: `terms-and-conditions` (A — `/utility-informations/?suppliers=true`), `procurement-accounting-config` (B — handle `accounts` `id: "-1"` sentinel when `CompanyAccountingConfig` is missing!).
  2. P2P Lifecycle (`MetadataBuilder`, Archetype D): `raised-requisitions-for-purchase`, `request-for-quotation` (`capable-vendors` lookup), `supplier-quotation`, `comparative-statement` (`comparision-cs/utils/`), `purchase-order` (8,762 LOC — decompose into clean `tabs/` + `ShopBillsEditor` + `PoAdjustmentsEditor` + `ItemPriceHistoryModal` + `PurchaseOrderAccountingPanel` + `add_value` `requisition_lines`).
  3. AP Bridge (System B `/lookups/`): `vendor-bill` (`[billId]`, `/vendor-bill/lookups/{companies,suppliers}/`, 3-way match + payment hold), `vendor-adjustment` (`[adjustmentId]`, `/vendor-adjustment/lookups/{companies,suppliers,open-bills}/`).

#### Wave 5 — Order-to-Cash & Manufacturing: `sales-management` (17 Remaining Modules, ~8.0k LOC) & `production-management` (9 Remaining Modules, ~4.0k LOC)
* **Why Grouped Together:** Both menus are **100% System B Bundled `/lookups/?company=<uuid>` (`{ data: {...} }`)** and share the same custom frontend mini-framework (`src/utils/erpHttp.js`, `src/hooks/useServerList.js`, `src/components/sales/SalesDocumentList.jsx`). Refactoring them together cleanly retires all three legacy files in one coordinated wave!
* **5A. `sales-management` Order:**
  1. Setup & Masters: `sales-configuration` (B), `customer-groups` (B), `payment-terms` (B), `customers` (A + `customerBulkApi` fixed in P0.5 + credit hold + overview tabs), `price-lists` (D).
  2. O2C Document Chain (Archetype D — replace `SalesDocumentList` with `CrudListPage` + `CrudDetailsPage` + RHF `SalesLinesEditor`): `quotations`, `sales-orders`, `deliveries` (POD multipart upload via `erpHttp.post(FormData)`), `sales-invoices`, `sales-returns`, `credit-notes`, `debit-notes`, `write-offs`, `intercompany`.
  3. AR & Revenue Hubs (Archetype E/F): `receivables` (ageing/statement/dunning tabs), `revenue` (ledger/schedules/runs/margin tabs), `collections` (Archetype F interactive allocator).
* **5B. `production-management` Order:**
  1. Setup: `production-configuration` (B), `work-centers` (A + rates `CrudTabTable`), `routings` (A), `bom` (D + explode/cost-rollup panels).
  2. Execution & Costing: `production-orders` (D + availability), `production-execution` (D + issues/logs/receipts `[id]`), `overhead-true-up` (D), `production-costing` (F), `mrp` (F).
* **Exit Gate:** `src/components/sales/SalesDocumentList.jsx`, `src/utils/erpHttp.js`, and `src/hooks/useServerList.js` deleted; all Sales & Production routes powered by `@/core`.

#### Wave 6 — Enterprise Core Workspaces: `accounting` (13 Remaining Modules, ~35.8k LOC) & `planning-forecasting` (7 Hubs, ~61.4k LOC)
* **6A. `accounting` Order (verified in `tests/accounting_tests_cases/test_utils_metadata.py`):**
  1. Config & Master (`MetadataBuilder`): `payroll-accounting-config` (handle `id: "-1"` sentinel + HRM/ERP bridge), `voucher-type-management` (B — `journal/utils/?company_currency=true`), `cash-management` (B — `cash-management/utils/?bank_accounts=true`), `electronic-banking` (B/D — `eft/utils/?bank_accounts=true`).
  2. Core Books & Banking (`MetadataBuilder`): `chart-of-accounts` (Archetype F lazy tree — preserve tree canvas, call `account/utils/?accouting_configuration_info=true`, `company_uuid`), `bank-management` (E: `bank/utils/`, `bank-branch/utils/`, `bank-account/utils/`), `bank-reconciliation` (E: `reconciliation/utils/?bank_accounts=true`), `cheque-management` (E: `cheque-book/utils/`, `cheque/utils/` [note `cheque_books` requires `bank_account_pk`, `cheque_leafs` requires `cheque_book_id`!], `deposit-slip/utils/`, `cheque-print-template/utils/`).
  3. Transactions (Archetype D): `voucher-management` + `voucher-details/[entryId]` (`journal-entries/utils/` + `add_value` `accounting_condigurations` + `journal-lines/utils/`), `payment-management/[paymentId]` (System B `/payment/lookups/{companies,bank-accounts,suppliers,accounts}/` + waterfall preview + Signatory), `receipt-management/[receiptId]` (maker-checker + AR allocation).
  4. Configuration Hub: `accounting-configuration` (Archetype E 5-step wizard: `accounting-configuration/utils/` + `add_value` `statistics` [403 guard] + `cost-center/utils/` + `coa-entity/utils/?coa_entity_instances=true&coa_entity_type=...`).
* **6B. `planning-forecasting` Order (7 Independent Sub-PRs — NEVER in one PR! Verified in `tests/project_management/planning_and_forecasting/test_utils_metadata.py`):**
  * Remember: Planning `MetadataBuilder` endpoints accept **`?project=<code>`** (or `company_id`) via `require_project_company()`, returning **400** for out-of-location projects!
  1. `planning-forecasting/calendars` (1,750 LOC — A/F — `planning/calendars/utils/`)
  2. `planning-forecasting/analytics` (793 LOC — F)
  3. `planning-forecasting/cockpit` (1,047 LOC — F)
  4. `planning-forecasting/structure` (4,159 LOC — E: 6 tabs)
  5. `planning-forecasting/resources` (4,431 LOC — E: 4 tabs; note `capacity/utils/?project=CODE` returns `{ company_id }`)
  6. `planning-forecasting/construction` (18,644 LOC — E/D: 7 tabs + 8 `[id]` detail pages; `MetadataBuilder` + `/construction/lookups/`; note `contract_typer_choice` spelling)
  7. `planning-forecasting/projects` + `projects/[code]` (23,593 LOC — E/F: 12-tab Project Workspace + 14 nested `[id]` pages; deduplicate `planning-forecasting/_features/*` vs `projects/[code]/_features/*`; preserve Gantt/Kanban/DependencyNetwork canvases)

---

## 6. Complete Menu-by-Menu & Module-by-Module Master Inventory

> **Legend:**  
> **Backend Utils Status (`sifat_erp`):**
> - `MB` = Backend `MetadataBuilder` (`?static=true` + `?<flag>=true`), frontend already flag-based (`useDependencyDropdowns`)
> - `MB*` = Backend **RECENTLY MIGRATED** to `MetadataBuilder` on `sifat_erp` (**⚠️ legacy frontend still calls positional/0-arg `getUtils` → returns `{}` until refactored!**)
> - `LKP` = System B Dedicated `/lookups/` or `/dropdown/` endpoint
> - `RH` = Report Hub (`catalogue/utils/` + `lookups/`)  
>
> **Archetype:** `A` = Lifecycle CRUD • `B` = Master/Config Modal • `C` = Report Hub • `D` = Multi-Line Document • `E` = Multi-Tab/Wizard Hub • `F` = Specialized Workbench

### Menu 1: `erp-signatory` (Wave 1A — PILOT A • 14 files • 3,269 LOC)
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `erp-signatory-engine` | `erp-signatory-engine` | `page.jsx`, `[id]/page.jsx` | 1,949 | `MB` | `signatory-utils/erp-signatory-engine/utils/`: `static`, `content_type` (folds HRM workflows); embed layers via `CrudTabTable` | **A** |
| `erp-signatory-layers` | `erp-signatory-layers` *(hidden)* | `page.jsx` | 1,320 | `MB` | `signatory-utils/erp-signatory-layer/utils/`: `static`, `employee`; convert into reusable `tabs/layers/` sub-module | **A / Tab** |

### Menu 2: `vendor-management` (Wave 1D — PILOT C • 22 files • 3,164 LOC)
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `vendor-types` | `vendor-types` | `page.jsx` | 720 | `LKP` | `vendor-types/dropdown/`; `company_id` param; custom attributes CRUD | **B** |
| `vendors` | `vendors` | `page.jsx`, `[id]/page.jsx` | 2,444 | `LKP` | `vendors/dropdown/`, `items-dropdown/`, `categories-dropdown/` (`include_ids`); replace legacy `journal-entries/utils/` company fetch with `?static=true` or dedicated companies; type-assignments & capabilities tabs | **A** |

### Menu 3: `requisition-management` (Wave 1B + Wave 1C — PILOT B • 52 files • 11,407 LOC)
*(Backend contract spec: `tests/requisition_management/test_utils_metadata.py`)*
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `requisition-reports` | `requisition-reports` | `page.jsx` | 245 | `RH` | Standardize on `ReportHubPage` | **C** *(W1B)* |
| `requisition-list` | `requisition-list` | `page.jsx` | 1,129 | `MB*` | `informations/utils/`: `static`, `unit`, `projects` (`project_id`/`project_code`/`project_name`), `employees`, `company_warehouse`, `warehouse`, `cost_center` (req `project_code`), `project_works` (req `project_code`); **nested `CustomPageNumberPagination`** | **D** |
| `approved-requisitions` | `approved-requisitions` | `page.jsx` | 1,185 | `MB*` | Shares `requisitionApi` & navigates to `requisition-details/[id]` | **D** |
| `requisition-details` | *(shared details route)* | `[id]/page.jsx` | 4,100 | `MB*` | `lines/informations/utils/` (`static`), `requisition_lines` (dep `requisition_id`), BOQ lookup, ERP Signatory, Reopen/Revise | **D** |
| `daily-site-requisitions` & `requisition-summarizer` | `daily-site-requisitions`, `requisition-summarizer`, `top-sheet` *(hidden)* | `daily-site-requisitions/page.jsx`, `requisition-summarizer/page.jsx` | 3,990 | `MB*` | `summary-header/informations/utils/` (`dates`, `project`), `summary-lines/informations/utils/` (`projects`, `requisitions` [req `project_code`]); preserve interactive summarizer & top-sheet canvas | **F** |

### Menu 4: `asset-management` (Wave 2A • 91 files • 22,164 LOC)
*(Backend contract spec: `tests/asset_management_test/test_utils_metadata.py` — base `/api/asset-management/utils/`)*
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `asset-category` | `asset-category` | `page.jsx`, `[id]/page.jsx` | 2,776 | `MB*` | `category/utils/`: `static` only (choices + companies) | **A** |
| `asset-sub-category` | `asset-sub-category` | `page.jsx`, `[id]/page.jsx` | 2,179 | `MB*` | `sub-category/utils/`: `static`, `categories` (preserves `code_prefix` serializer shape) | **A** |
| `asset-subcategory-signatory` | `asset-subcategory-signatory` | `page.jsx`, `[id]/page.jsx` | 1,402 | `MB*` | `asset-sub-category-approval-level/utils/`: `static`, `employees` (all company employees!), `categories` (**rows use `pk`, not `id`!**) | **A** |
| `asset` | `asset` | `page.jsx`, `[id]/page.jsx` | 3,610 | `MB*` | `asset/utils/`: `static`, `asset_categories`, `asset_sub_categories` (dep `category_id`), `locations`, `projects`, `employees` (location-scoped). **Quirk:** List endpoint puts company in URL path `/asset/${companyId}/list/` | **A** |
| `asset-assignment` | `asset-assignment` | `page.jsx`, `[id]/page.jsx` | 1,256 | `MB*` | `asset-assignment/utils/`: `static`, `assets`, `locations`, `projects`, `employees`, `approved_asset_request` | **A** |
| `asset-meter-reading` | `asset-meter-reading` | `page.jsx`, `[id]/page.jsx` | 1,125 | `MB*` | `asset-meter-log/utils/`: `static`, `assets` | **A** |
| `asset-fuel-log` | `asset-fuel-log` | `page.jsx`, `[id]/page.jsx` | 1,509 | `MB*` | `asset-fuel-log/utils/`: `static`, `assets`, `suppliers` | **A** |
| `asset-work-log` | `asset-work-log` | `page.jsx`, `[id]/page.jsx` | 2,004 | `MB*` | `asset-work-log/utils/`: `static`, `assets`, `projects`, `cost_centers`, `operators` | **A** |
| `asset-maintenance-plan` | `asset-maintenance-plan` | `page.jsx`, `[id]/page.jsx` | 1,479 | `MB*` | `asset-maintainance-plan/utils/` (**keep `maintainance` spelling!**): `static`, `assets` | **A** |
| `all-asset-requests` | `all-asset-requests` | `page.jsx`, `[id]/page.jsx` | 1,126 | `MB*` | `asset-request/utils/`: `static`, `projects`, `categories`, `assets`, `locations`, `employees` + ERP Signatory | **A** |
| `all-asset-return-requests` | `all-asset-return-requests` | `page.jsx`, `[pk]/page.jsx` | 720 | `MB*` | `asset-return-request/utils/`: `static`, `categories`; `idParam: 'pk'`; ERP Signatory | **A** |
| `my-asset-requests` | `my-asset-requests` | `page.jsx`, `[id]/page.jsx` | 1,688 | `MB*` | `my-asset-request/utils/`: `static`, `projects`, `categories` (`{ id, name }`); `useCurrentEmployee` + Signatory | **A** |
| `my-asset-return-requests` | `my-asset-return-requests` | `page.jsx`, `[id]/page.jsx` | 1,290 | `MB*` | `my-asset-return-request/utils/`: `static`, `categories`; `useCurrentEmployee` + Signatory | **A** |

### Menu 5: `project-management` (Wave 1B + Wave 2B • 92 files • 20,418 LOC)
*(Backend contract spec: `tests/project_management/planning_and_forecasting/test_utils_metadata.py`)*
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `project-reports` | `project-reports` | `page.jsx` | 35 | `RH` | Shared `projectReportApi.js`; operational report filter | **C** *(W1B)* |
| `project-financial-reports` | `project-financial-reports` | `page.jsx` | 35 | `RH` | Shared `projectReportApi.js`; financial disclosure filter | **C** *(W1B)* |
| `project-types` | `project-types` | `page.jsx`, `[id]/page.jsx` | 944 | `MB` | `project-type/utils/`: `static`; `projectTypeBulkApi` | **A** |
| `work-type` | `work-type` | `page.jsx`, `[id]/page.jsx` | 1,252 | `MB` | `work-type/utils/`: `static`, `project`; `workTypeBulkApi`; stats card | **A** |
| `work-breakdown` | `work-breakdown` | `page.jsx`, `[id]/page.jsx` | 1,642 | `MB` | `work-breakdown/utils/`: `static`, `work_type`, `project`, `work_breakdown`; `workBreakdownBulkApi` | **A** |
| `project-works` | `project-works` | `page.jsx` | 1,288 | `MB` | `projectWorkBulkApi` | **B** |
| `project-signatory` | `project-signatory` | `page.jsx` | 1,108 | `MB` | Project-level signatory overrides | **B** |
| `project` | `project` | `page.jsx`, `[projectId]/page.jsx` | 2,697 | `MB` | `project/utils/`: `static`, `project_types`, `location`, `project`, `project_work`, `employee`; `idParam: 'projectId'`, `rowKey: 'project_code'`; `projectBulkApi` + `projectMasterBulkApi` | **A** |
| `boq-management` | `boq-management`, `boq-items` | `page.jsx`, `boq-items/page.jsx`, `boq-items/[boqHeaderId]/page.jsx` | 4,938 | `MB*` + `MB` | `boq-header/utils/`: `projects`, `project_works`; `boq-header-lineitem/utils/`: `uom`, `project`, `boq_header`, `work_type`, `work_breakdown`, `work_breakdown_hierarchy` (`add_value`); `idParam: 'boqHeaderId'`; `boqHeaderBulkApi` + `boqItemBulkApi`; AI extraction | **D** |
| `budget-management` | `budget-management`, `budget-items` | `page.jsx`, `budget-items/page.jsx`, `budget-items/[budgetHeaderId]/page.jsx` | 6,470 | `MB*` | `boq-budgeting-header/utils/`: `projects`, `boq_headers`, `boq_header_items`; `boq-budgeting-line/utils/`: `item_category`, `projects`, `units`, `item_sub_category`, `items` (dep `item_subcategory_pk`), `boq_headers`, `boq_header_line_items`, `boq_budgeting_headers`, `boq_budgeting_versions`; `idParam: 'budgetHeaderId'`; ERP Signatory (`boq_budget_latest_version_pk`) | **D** |

### Menu 6: `inventory-management` (Wave 1B + Wave 3 • 191 files • 41,891 LOC)
*(Backend contract spec: `tests/inventory_management_test/test_utils_metadata.py` — 21 `MetadataBuilder` endpoints!)*
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `inventory-reports` | `inventory-reports` | `page.jsx` | 1,015 | `RH` | Replace 262-line legacy page with `<ReportHubPage interactiveGroup={INTERACTIVE_GROUP} />` (preserves Ledger/Valuation/GL Recon explorers) | **C** *(W1B)* |
| `unit-of-measurement` | `unit-of-measurement` | `page.jsx`, `[id]/page.jsx` | 792 | `MB*` | `uom/utils/`: `static` only; `uomBulkApi` | **A** |
| `uom-conversion` | `uom-conversion` | `page.jsx`, `[id]/page.jsx` | 2,518 | `MB*` | `uom-conversion/utils/`: `static`, `uom` | **A** |
| `item-category` | `item-category` | `page.jsx`, `[id]/page.jsx` | 1,518 | `MB*` | `item-category/utils/`: `static`, `accounts`, `item_categories`, `item_sub_categories`; `itemCategoryBulkApi` | **A** |
| `item-sub-category` | `item-sub-category` | `page.jsx`, `[id]/page.jsx` | 992 | `MB*` | `item-subcategory/utils/`: `static`, `item_categories`, `item_sub_categories`; `itemSubcategoryBulkApi` | **A** |
| `adjustment-reason-accounts` | `adjustment-reason-accounts` | `page.jsx` | 486 | `MB*` | `adjustment/reason-account/utils/`: `static`, `accounts` | **B** |
| `batch` | `batch` *(hidden)* | `page.jsx` | 880 | `MB*` | `batch/utils/`: `static`, `items` (`item_search`) | **B** |
| `serial` | `serial` *(hidden)* | `page.jsx` | 944 | `MB*` | `serial/utils/`: `static`, `items` | **B** |
| `item` | `item` | `page.jsx`, `[id]/page.jsx` | 5,004 | `MB*` | `item/utils/`: `static`, `categories`, `sub_categories` (dep `category_id`), `uom`, `tax_codes`, `warehouse`, `supplier`; `itemBulkApi`; Clone; Bulk Activate/Deactivate; Suppliers `CrudTabTable` | **A** |
| `warehouse-management` | `warehouse-management` | `page.jsx`, `[id]/page.jsx` | 2,908 | `MB*` | `warehouse/utils/`: `projects`, `cost_centers`; `bin-location/utils/`: `warehouse`; Dashboard (`beforeTable`) + Bin Locations `CrudTabTable` | **A / E** |
| `opening-stock` | `opening-stock` | `page.jsx`, `[id]/page.jsx` | 2,273 | `MB*` | `opening/opening-stock/utils/`: `uom`, `item`, `cost_centers`, `projects`, `accounts`, `bins`, `batch`; ERP Signatory | **D** |
| `manage-meterials-received` | `manage-meterials-received` | `page.jsx`, `[id]/page.jsx` | 3,366 | `MB*` + `LKP` | *(Keep exact route spelling)*; `receiving/grn/utils/`: `purchase_orders`, `warehouse`, `currency`, `requisitions_general`, `po_lines` (`add_value`, dep `po_id` → returns `po_lines` + `po_header`); plus `grn/lookups/*`; 2-spec `grnBulkApi` + `bulkSubmit`; PDF preview; Signatory | **D** |
| `qc-inspection` + `debit-note` | `qc-inspection`, `debit-note` *(hidden)* | `qc-inspection/page.jsx`, `[id]/page.jsx`, `debit-note/[id]/page.jsx` | 3,160 | `MB*` | `quality-control/qc/utils/`: `grn`; `qcBulkApi` + `bulkSubmit`; linked Debit Note page; Signatory | **D** |
| `material-issue` | `material-issue` | `page.jsx`, `[id]/page.jsx` | 4,080 | `MB*` + `LKP` | `issue/material-issue/utils/`: `uom`, `projects`, `items`, `batch`; plus `material-issue/lookups/*`; `materialIssueBulkApi` + `bulkSubmit`; Signatory | **D** |
| `stock-adjustment` + `physical-count` | `stock-adjustment`, `physical-count` *(hidden)* | `stock-adjustment/page.jsx`, `[id]/page.jsx`, `physical-count/page.jsx`, `[id]/page.jsx` | 4,170 | `MB*` | `stock-adjustment/utils/`: `uom`, `items`, `warehouses`, `cost_centers`, `bin_location`, `batch`; `physical-count/utils/`: `warehouses`, `items`, `cost_center`; Signatory | **D** |
| `stock-transfer` | `stock-transfer` | `page.jsx`, `[id]/page.jsx` | 2,685 | `MB*` | `transfer/stock-transfer/utils/`: `warehouses`, `items`, `uom`, `bin_location`, `batch`; Signatory + PDF | **D** |
| `stock-management` | `stock-management`, `warehouse-stock-balance`, `inventory-stock-ledger`, `stock-analytics` *(hidden)* | `page.jsx` | 2,912 | `MB*` | `stock/balance/utils/` (`warehouses`, `items`), `stock/ledger/utils/` (`warehouses`, `items`, `grns`), `stock/analytics/utils/` (`warehouses`); 3-tab `CrudTabs` | **E** |
| `gl-reconciliation` | `inventory-gl-reconciliation` | `page.jsx`, `[id]/page.jsx` | 2,188 | `MB*` | `gl-reconciliation/reconciliation/utils/`: `periods`, `warehouses`, `cost_centers` | **F** |

### Menu 7: `procurement-management` (Wave 1B + Wave 4 • 91 files • 23,147 LOC)
*(Backend contract spec: `tests/procurement_management/test_utils_metadata.py`)*
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `procurement-reports` | `procurement-reports` | `page.jsx` | 253 | `RH` | Standardize on `ReportHubPage` | **C** *(W1B)* |
| `terms-and-conditions` | `terms-and-conditions` | `page.jsx`, `[id]/page.jsx` | 1,196 | `MB*` | `terms-and-conditions/utility-informations/`: `static`, `suppliers` | **A** |
| `procurement-accounting-config` | `procurement-accounting-config` | `page.jsx` | 1,104 | `MB*` | `procurement-accounting-config/utils/`: `static`, `accounts` (**returns `id: "-1"` sentinel if unconfigured**), `journal` | **B** |
| `raised-requisitions-for-purchase` | `raised-requisitions-for-purchase` | `page.jsx`, `[id]/page.jsx` | 1,962 | `MB*` | `utils/requisition-raised-for-po/utils/`: `static`, `requisitions` + Signatory | **D** |
| `request-for-quotation` | `request-for-quotation` | `page.jsx`, `[id]/page.jsx` | 2,277 | `MB*` | `utils/rfq/utils/`: `suppliers`, `raised_requisitions_for_po`, `purchase_orders`, `terms_and_conditions` + `capable-vendors` | **D** |
| `supplier-quotation` | `supplier-quotation` | `page.jsx`, `[id]/page.jsx` | 2,038 | `MB*` | `utils/supplier-quotation/utils/`: `terms_and_conditions`, `currencies`, `rfqs`, `suppliers`; `supplier-quotation-line-item/utils/`: `static` | **D** |
| `comparative-statement` | `comparative-statement` | `page.jsx`, `[id]/page.jsx` | 2,255 | `MB*` | `utils/comparision-cs/utils/` (**keep `comparision` spelling!**): `request_for_quotations`; Signatory + PDF/Excel | **D / F** |
| `purchase-order` | `purchase-order` | `page.jsx`, `[id]/page.jsx` | 8,762 | `MB*` | `utils/po/utils/`: `terms_and_conditions`, `suppliers`, `employees`, `currencies`, `raised_for_po`, `requisitions`, `rfq`, `items`, `uom`, `requisition_lines` (`add_value`, dep `po_creation_type` + `requisition_pk`); decompose 8.7k LOC cleanly into tabs & RHF editors | **D** |
| `vendor-bill` | `vendor-bill` | `page.jsx`, `[billId]/page.jsx` | 2,568 | `LKP` | `idParam: 'billId'`; `/vendor-bill/lookups/{companies,suppliers}/`; 3-way match + `paymentHold` + Signatory | **D** |
| `vendor-adjustment` | `vendor-adjustment` | `page.jsx`, `[adjustmentId]/page.jsx` | 732 | `LKP` | `idParam: 'adjustmentId'`; `/vendor-adjustment/lookups/{companies,suppliers,open-bills}/` | **D** |

### Menu 8: `sales-management` (Wave 1B + Wave 5A • 38 app + 24 shared = 62 files • 7,965 LOC)
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Contract / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `sales-reports` | `sales-reports` | `page.jsx` | 251 | `RH` | Standardize on `ReportHubPage` | **C** *(W1B)* |
| `sales-configuration` | `sales-configuration` | `page.jsx` | 101 | `LKP` | Bundled `lookups/?company=X` (`{ data }`) | **B** |
| `customer-groups` | `customer-groups` | `page.jsx` | 176 | `LKP` | `customer-groups/dropdown/`; `company` param | **B** |
| `payment-terms` | `payment-terms` | `page.jsx` | 190 | `LKP` | `payment-terms/dropdown/` + schedule preview | **B** |
| `customers` | `customers` | `page.jsx`, `[id]/page.jsx` | 1,042 | `LKP` | `customers/lookups/?company=X` + `customers/dropdown/`; `customerBulkApi` (**fix P0.5 `/api/customer-management` prefix!**); credit hold; overview tabs | **A** |
| `price-lists` | `price-lists` | `page.jsx`, `[id]/page.jsx` | 220 | `LKP` | Bundled `lookups/?company=X` + price resolver | **D** |
| `quotations` | `quotations` | `page.jsx`, `[id]/page.jsx` | 262 | `LKP` | Retire `SalesDocumentList`; `SalesLinesEditor` → RHF `useFieldArray` | **D** |
| `sales-orders` | `sales-orders` | `page.jsx`, `[id]/page.jsx` | 433 | `LKP` | Bundled `lookups/?company=X`; `fromQuotation`; amendments; Signatory | **D** |
| `deliveries` | `deliveries` | `page.jsx`, `[id]/page.jsx` | 395 | `LKP` | `fromOrder`; multipart POD upload via `erpHttp.post(FormData)` | **D** |
| `sales-invoices` | `sales-invoices` | `page.jsx`, `[id]/page.jsx` | 312 | `LKP` | `fromDeliveries` / `fromOrder` / Direct; service periods; revenue & margin trace | **D** |
| `sales-returns` | `sales-returns` | `page.jsx`, `[id]/page.jsx` | 211 | `LKP` | `returnableLines` | **D** |
| `credit-notes` & `debit-notes` | `credit-notes`, `debit-notes` | 4 pages | 81 | `LKP` | Shared `NoteDetail` & `NoteModals` | **D** |
| `write-offs` | `write-offs` | `page.jsx` | 155 | `LKP` | Bad debt write-off + `post` action | **D** |
| `intercompany` | `intercompany` | `page.jsx`, `[id]/page.jsx` | 531 | `LKP` | `intercompany/lookups/?seller=X&buyer=Y` (`{ data }`) | **D** |
| `receivables` | `receivables` | `page.jsx` | 82 | `LKP` | Tabs: Ageing, Statement, Dunning (`CrudTabs`) | **E** |
| `revenue` | `revenue` | `page.jsx` | 88 | `LKP` | Tabs: Ledger, Schedules, Delivered-Not-Invoiced, Runs, Profit Centers (`CrudTabs`) | **E** |
| `collections` | `collections` | `page.jsx` | 493 | `LKP` | Interactive AR receipt allocator + auto-match + withholding certificates | **F** |

### Menu 9: `production-management` (Wave 1B + Wave 5B • 18 app + 16 shared = 34 files • 3,959 LOC)
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Contract / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `production-reports` | `production-reports` | `page.jsx` | 26 | `RH` | Standardize on `ReportHubPage` | **C** *(W1B)* |
| `production-configuration` | `production-configuration` | `page.jsx` | 83 | `LKP` | Bundled `lookups/?company=X` (`{ data }`) | **B** |
| `work-centers` | `work-centers` | `page.jsx`, `[id]/page.jsx` | 240 | `LKP` | Bundled `lookups/?company=X`; rates `CrudTabTable` | **A** |
| `routings` | `routings` | `page.jsx`, `[id]/page.jsx` | 199 | `LKP` | Bundled `lookups/?company=X`; ordered operations | **A** |
| `bom` | `bom` | `page.jsx`, `[id]/page.jsx` | 264 | `LKP` | Multi-level BOM lines + `explode` + `costRollup` (`BomCostPanel`) | **D** |
| `production-orders` | `production-orders` | `page.jsx`, `[id]/page.jsx` | 438 | `LKP` | `fromSalesLine`, `availability`, `OrderCostPanel` | **D** |
| `production-execution` | `production-execution` | `page.jsx`, `receipts/[id]/page.jsx` | 303 | `LKP` | Tabbed Issues, Operation Logs, Finished Goods Receipts (`CrudTabs`) | **D / E** |
| `overhead-true-up` | `production-overhead` | `page.jsx`, `[id]/page.jsx` | 209 | `LKP` | Period variance preview & posting (`TrueUpLinesTable`) | **D** |
| `production-costing` | `production-costing` | `page.jsx` | 38 | `LKP` | Period cost close / reopen workbench | **F** |
| `mrp` | `production-mrp` | `page.jsx`, `[id]/page.jsx` | 271 | `LKP` | MRP run → Create Production Order / Purchase Requisition | **F** |

### Menu 10: `accounting` (Wave 1B + Wave 6A • 179 app + 9 shared = 188 files • 35,815 LOC)
*(Backend contract spec: `tests/accounting_tests_cases/test_utils_metadata.py` — 18 refactored `MetadataBuilder` endpoints!)*
| Module Folder | Menu Feature Key(s) | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `accounting-reports` | `accounting-reports` | `page.jsx`, `general-ledger/[accountId]/page.jsx` | 1,174 | `RH` | Convert `page.jsx` to `ReportHubPage` with `interactiveGroup`; keep `general-ledger/[accountId]` drill-down | **C** *(W1B)* |
| `payroll-accounting-config` | `payroll-accounting` *(key ≠ folder!)* | `page.jsx` | 1,207 | `MB*` | `payroll-accounting-config/utils/`: `accounts` (**`id: "-1"` sentinel**), `journal`, `bank_accounts`, `cost_centers`, `locations`; HRM + ERP bridge | **B** |
| `voucher-type-management` | `voucher-type-management` | `page.jsx` | 918 | `MB*` | `accounting-utils/journal/utils/`: `static`, `company_currency` | **B** |
| `cash-management` | `cash-management` | `page.jsx` | 523 | `MB*` | `cash-management/utils/`: `static`, `bank_accounts` | **B** |
| `electronic-banking` | `electronic-banking` | `page.jsx` | 824 | `MB*` | `eft/utils/`: `static`, `bank_accounts` | **B / D** |
| `chart-of-accounts` | `chart-of-accounts` | `page.jsx` | 2,573 | `MB*` | `accounting-utils/account/utils/`: `static`, `accouting_configuration_info` (`add_value`, **keep spelling!**); `company_uuid`; preserve lazy tree canvas! | **F** |
| `bank-management` | `bank-management`, `bank-accounts` *(hidden)* | `page.jsx` | 2,368 | `MB*` | `bank/utils/`, `bank-branch/utils/`, `bank-account/utils/`: `static`, `banks`; 2-tab hub | **E** |
| `bank-reconciliation` | `bank-reconciliation`, `bank-statements`, `reconciliations`, `reconcile-entry` *(hidden)* | `page.jsx` | 2,109 | `MB*` | `reconciliation/utils/`: `static`, `bank_accounts`; multi-tab statement matching workbench | **E / F** |
| `cheque-management` | `cheque-management`, `cheque-book`, `pdc-register`, `deposit-slip`, `print-templates` *(hidden)* | `page.jsx` | 4,787 | `MB*` | `cheque-book/utils/` (`bank_accounts`), `cheque/utils/` (`deposit_slips`, `bank_accounts`, `accounts`, `journals`, `cost_center`, `project`, `subsidiary`, `cheque_books` [req `bank_account_pk`], `cheque_leafs` [req `cheque_book_id`]), `deposit-slip/utils/` (`cheques`), `cheque-print-template/utils/` (`banks`) | **E** |
| `voucher-management` + `voucher-details` | `voucher-management` | `voucher-management/page.jsx`, `voucher-details/[entryId]/page.jsx` | 4,085 | `MB*` | `idParam: 'entryId'`; `journal-entries/utils/`: `static`, `company_journals`, `company_fiscal_period`, `company_currency`, `accounting_condigurations` (`add_value`, **keep spelling!**); `journal-lines/utils/`: `accounts`, `cost_centers`; Signatory + bulk + PDF | **D** |
| `payment-management` | `payment-management` | `page.jsx`, `[paymentId]/page.jsx` | 2,361 | `LKP` | `idParam: 'paymentId'`; `/payment/lookups/{companies,bank-accounts,suppliers,accounts}/`; waterfall preview; `submit`→`release`→`post` + Signatory | **D** |
| `receipt-management` | `receipt-management` | `page.jsx`, `[receiptId]/page.jsx` | 1,309 | `LKP` | `idParam: 'receiptId'`; maker-checker lifecycle + AR allocation | **D** |
| `accounting-configuration` | `accounting-configuration` | `page.jsx` | 9,267 | `MB*` | `accounting-configuration/utils/` (`fiscal_years`, `statistics` [`add_value`, 403 guard]), `cost-center/utils/` (`employees`, `projects`, `locations`), `coa-entity/utils/` (`coa_entity_instances` [req `coa_entity_type`]); 5-step wizard → `CrudTabs` | **E** |

### Menu 11: `planning-forecasting` (Wave 6B • 351 app + 17 shared = 368 files • 61,429 LOC)
*(Backend contract spec: `tests/project_management/planning_and_forecasting/test_utils_metadata.py` — 36+ refactored `MetadataBuilder` endpoints + Construction `MetadataBuilder` & `/construction/lookups/`!)*
| Sub-Hub | Menu Feature Key(s) *(Visible + Hidden)* | Pages | LOC | Backend Utils | Verified Backend Flags / Notes | Target Arch |
|---|---|---|---:|---|---|---|
| `calendars` | `planning-calendar` | `page.jsx`, `[id]/page.jsx` | 1,750 | `MB*` | `planning/calendars/utils/`: `static` | **A / F** |
| `analytics` | `pf-reports` | `page.jsx` | 793 | `MB` | `planning/utility/utils/` (`static`), `ai/predictions/utils/` (`static`) | **F** |
| `cockpit` | `pf-dashboard` | `page.jsx` | 1,047 | `MB*` | Portfolio RAG health cockpit (`portfolioHealth`) | **F** |
| `structure` | `planning-portfolio`, `portfolio-goals`, `portfolio-business-units`, `portfolio-categories`, `portfolio-templates`, `portfolio-hierarchy` *(hidden)* | `page.jsx` | 4,159 | `MB*` | `planning/projects/utils/`: `programs`, `business_units`, `categories`, `strategic_goals`; 6-tab `CrudTabs` | **E** |
| `resources` | `resource-planning`, `resource-team`, `resource-skill`, `resource-allocation`, `resource-optimization` | `page.jsx`, `[id]/page.jsx` | 4,431 | `MB*` | `resource-planning/resources/utils/` (`locations`, `employees`, `department`, `uom`, `calendar`, `resource_shift`), `teams/utils/`, `skills/utils/`, `capacity/utils/` (0-flag returns `{ company_id }`; flags `resources`, `departments`, `team`), `recommendations/utils/` (`schedule_task`) | **E** |
| `construction` | `construction-and-wip`, `planning-wip`, `construction-billing`, + 16 hidden sub-tab keys | `page.jsx` + 8 `[id]` detail pages | 18,644 | `MB` + `LKP` | Contract/VO/Subcontract/Site/IPC/RA/RevRec/WIP all use `MetadataBuilder` (note `contract_typer_choice`!) + `/construction/lookups/`; hierarchical `CrudTabs` (`?tab=...&sub_tab=...`) + Signatory | **E / D** |
| `projects` (+ `_features` cleanup) | `planning-program`, + 13 hidden tab keys | `page.jsx`, `[code]/page.jsx` + 14 sub-pages | 23,593 (+4,528 `_features`) | `MB*` | `idParam: 'code'`; accepts `?project=<code>` across schedules, scope, budgets, versions, lines, cashflow, rolling-forecast, forecast, delay-events, risk, stakeholders, quality (`defects`, `ncrs`); consolidate duplicate `_features/`; preserve Gantt/Kanban/DependencyNetwork canvases | **E / F** |

### Appendix A: Non-ERP Platform Admin Menus (Post-Wave 6)
| Menu | Files | LOC | Pages | Notes |
|---|---:|---:|---:|---|
| `permissions` (`role-management`, `employee-permissions`, `default-permissions` + 2 hidden redirects) | 28 | 6,638 | 7 | Calls HRM `BaseURL` (port 8000); custom permission matrix grid (`Archetype E/F`); keep redirect stubs for `employee-role-assign` & `role-permissions`. |
| `settings` | 1 | 11 | 1 | Minimal shell page. |

---

## 7. Governance, Backend Contract Specs & Retirement Milestones

### 7.1 Authoritative Backend Contract Specs (Read Before Refactoring Any Menu!)
Never guess a `MetadataBuilder` flag name, parent parameter, or row key from stale legacy frontend code! Always read the matching backend test suite in `D:\Projects\ERP Project\Backend\TCL-NEXORA-ERP-API`:

| ERP Menu(s) | Ground-Truth Backend Contract File |
|---|---|
| Core Builder Reference | `system_manager/utils/metadata_builder.py` & `system_manager/utils/pagination_utils.py` |
| Inventory Management | `tests/inventory_management_test/test_utils_metadata.py` (+ `grn/lookup_views.py`, `material_issue/lookup_views.py`) |
| Asset Management | `tests/asset_management_test/test_utils_metadata.py` |
| Procurement Management | `tests/procurement_management/test_utils_metadata.py` (+ `vendor_bill/views/lookup_views.py`, `vendor_advance/views/vendor_advance_views.py`) |
| Accounting | `tests/accounting_tests_cases/test_utils_metadata.py` (+ `payment_management/views/lookup_views.py`, `intercompany/views.py`) |
| Project Mgmt & Planning | `tests/project_management/planning_and_forecasting/test_utils_metadata.py` (+ `construction_contract/lookup_views.py`) |
| Requisition Management | `tests/requisition_management/test_utils_metadata.py` & `requisition_management/pagination.py` |
| ERP Signatory | `system_manager/signatory_layer/{erp_signatory_engine,erp_signatory_layer}/utils.py` |
| Sales, Production, Customers, Vendors | `sales/*/views.py`, `production/*/views.py`, `customer_management/views/customer_views.py`, `supplier_management/views/*.py` |

### 7.2 Legacy Code Retirement Schedule
Do **not** delete legacy files until their last consumer wave completes:

| Legacy Asset | Retired After Wave | Replaced By (`@/core`) |
|---|---|---|
| `src/components/sales/SalesDocumentList.jsx` | **Wave 5** | `CrudListPage` + `config/module.config.js` |
| `src/utils/erpHttp.js` | **Wave 5** | `erpHttp` from `@/utils/httpClient` / `@/core` |
| `src/hooks/useServerList.js` | **Wave 5** | `useCrudList` / `useCrudTab` (TanStack Query) |
| `src/hooks/useModuleUtils.js` | **Wave 6** | `useDropdownSource` (`flag` / `lookup`) + `useCompanySolver` |
| `src/legacy/hooks/useDependencyDropdowns.js` | **Wave 6** | `useDropdownSource` + `DROPDOWN_REGISTRY` |
| `src/legacy/hooks/useCompanyFilter.js` | **Wave 6** | `useCompanySolver` + `useCrudList` |
| `src/legacy/hooks/useFetchList.js` & `useModuleFilters.js` | **Wave 6** | `useCrudList` + `useUrlFilter` |
| `src/components/details/DetailsPageHeader.jsx` (legacy) | **Wave 6** | `CrudDetailsPage` + `DetailsHeader` |

### 7.3 Mandatory Quality Gates Per Menu PR
Every ERP menu PR MUST include:
1. **Vitest Contract Suite (`__tests__/<module>.test.js`)** using `testModuleConfig`, `testCrudApi(..., { client: erpHttp })`, `testZodSchema` (or `testReportHubConfig` for Archetype C).
2. **Playwright E2E Smoke Spec (`tests/erp-<menu>.spec.js`)** verifying route load, company auto-select, list render, filter/search URL sync, details navigation, and zero console/network 4xx/5xx errors against the live `MetadataBuilder` / `/lookups/` contract.
3. **In-App Guidance Content (`src/guidance/content/<menu>/<feature>.guide.js`)** wired declaratively via `guideId` in `module.config.js` & `detail.config.js`.
4. **Global Setup Sync:** Any addition to `ERP_FEATURES`, `DROPDOWN_REGISTRY`, `ERP_PATH_PREFIXES`, or `@/core` exports is reflected in `guides/MODULE_REFACTORING_GUIDE.md` in the same PR.
