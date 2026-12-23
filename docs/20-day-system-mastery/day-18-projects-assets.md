# Day 18 — Project Management (WBS, BOQ, Budget, Reports) & Asset Management (Register, Requests, Logs, Maintenance)

> **Date:** 2026-12-23 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE` — 44 `page.jsx` routes across 23 submodules + 21 detail views):**
> - **Project Management (10 submodules, 18 `page.jsx` routes under `src/app/(admin)/project-management/`):**
>   - `work-type` & `work-type/[id]`, `work-breakdown` & `work-breakdown/[id]` (WBS tree)
>   - `project-types` & `project-types/[id]`, `project` & `project/[projectId]`, `project-works`, `project-signatory`
>   - `boq-management` + `boq-items` & `boq-items/[boqHeaderId]`
>   - `budget-management` + `budget-items` & `budget-items/[budgetHeaderId]`
>   - `project-reports`, `project-financial-reports` (Arch C hubs)
> - **Asset Management (13 submodules, 26 `page.jsx` routes — list + detail each — under `src/app/(admin)/asset-management/`):**
>   - Masters & Governance: `asset-category`, `asset-sub-category`, `asset-subcategory-signatory` (each + `[id]`)
>   - Register & Custody: `asset`, `asset-assignment` (each + `[id]`)
>   - Requests & Returns (Self-Service & Admin): `my-asset-requests`, `all-asset-requests`, `my-asset-return-requests` (each + `[id]`), `all-asset-return-requests` + **`[pk]`**
>   - Telemetry & Maintenance: `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan` (each + `[id]`)
>
> **Guidance (`TCL-HRM-SITE/src/guidance/content/` — 44 files):**
> - `project/` (16 files): `work-type` (+ `.detail`), `work-breakdown` (+ `.detail`), `project-types` (+ `.detail`), `project` (+ `.detail`), `project-works`, `project-signatory`, `boq-management` (+ `.detail`), `boq-items`, `budget-management` (+ `.detail`), `budget-items`
> - `erp-reports/` (2 files): `project-reports.guide.js`, `project-financial-reports.guide.js`
> - `asset/` (26 files): list + `.detail.guide.js` for all 13 `asset-management` submodules
>
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):**
> - `project_management/models.py`: `ProjectType` (`:7`), `Project` (`:23`), `ProjectSignatoryLayer` (`:77`), `ProjectWorks` (`:196`), `WorkType` (`:269`), `WorkBreakdown` (`:286`)
> - `project_management/boq_management/models.py`: `BOQHeader` (`:11` — `draft`/`pending`/`approved`), `BOQHeaderLineItem` (`:90`)
> - `project_management/budgeting_and_estimation/models.py`: `BOQBudgetingHeader` (`:9` — `draft`/`submitted`/`approved`/`rejected`/`deleted`), `BOQBudgetVersion` (`:41` — adds `revised`/`superseded`), `BOQBudgetingLine` (`:114`)
> - `project_management/urls.py`: Bulk routes registered *before* base prefixes (`work-types/bulk`, `work-breakdowns/bulk`, `project-types/bulk`, `projects/master-bulk`, `projects/bulk`, `project-works/bulk`, `boq-management/boq-header/bulk`); `path('reports/', include('project_management.reports.urls'))` registered *before* `router.urls`
> - `project_management/reports/urls.py` (`/api/project-management/reports/`): `catalogue`, `lookups`, + **22 report slugs** (`preview/`, `pdf/`, `excel/` each) across Group A Financials (9), Group B Budget & Cost Control (5), Group C Materials/Procurement/Assets (5), Group D Structure/Scope/Progress (3)
> - `asset_management/models.py`: `AssetCategoryType` (`:16`), `AssetStatus` (`:28`), `AssetEventType` (`:40`), `MeterType` (`:48`), `MaintenanceType` (`:53`), `WorkOrderStatus` (`:59`), `DepreciationMethod` (`:66`), `DepreciationConvention` (`:73`), `FuelTypes` (`:79`), `FuelUnits` (`:92`), `LandAreaUnit` (`:100`), `FieldRequirementLevel` (`:110`), `AssetField` (`:116`), `AssetRequestStatus` (`:161`), `AssetAssignmentStatus` (`:167`), `ReturnRequestStatus` (`:172`), `AssetMaintenancePlanStatus` (`:177`), `AssetCategory` (`:184`), `AssetSubCategory` (`:293`), `AssetFieldRequirement` (`:353`), `Asset` (`:467`), `AssetStatusHistory` (`:799`), `AssetCustodianHistory` (`:814`), `AssetRequest` (`:832`), `AssetAssignment` (`:871`), `AssetMeterReading` (`:896`), `AssetFuelLog` (`:921`), `AssetWorkLog` (`:951`), `AssetMaintenancePlan` (`:985`), `AssetWorkOrder` (`:1081`), `AssetWorkOrderPart` (`:1155`), `AssetAccountingProfile` (`:1176`), `AssetGLLink` (`:1196`), `AssetSubCategoryApprovalLevel` (`:1216`), `AssetReturnRequest` (`:1229`)
>
> **Intentional Backend Spellings & Contracts to Preserve:**
> - **`asset-maintainance-plan`** backend URL prefix (intentional `maintainance` spelling; FE route is `asset-maintenance-plan`).
> - **`all-asset-return-requests/[pk]/page.jsx`** uses `[pk]` route param (other 20 detail routes use `[id]`/`[projectId]`/`[boqHeaderId]`/`[budgetHeaderId]`).
> - **`project_management/urls.py` bulk & reports ordering:** Bulk prefixes precede base prefixes, and `project_management.reports.urls` must remain mounted *before* `planning-and-forecasting`'s bare `r'reports'` route (every report viewset must stay mounted so `@require_hrm_permission` registers its feature at import time!).
> - **`company_id` param key** on both `project` and `asset` module configs (verify individual `*Api.js` for `project_code` requirements on BOQ/budget endpoints).
>
> **Downstream Consumers:** Day 13–14 (`requisition`/`procurement` project & BOQ budget ceilings), Day 15 (`material-issue` project consumption), Day 19 (`planning-forecasting` 11-tab project workspace, Construction/WIP, equipment logs), Day 20 (`dashboards/project-analytics` & executive portfolio reporting)

---

## 1. Big Picture: Project Control Ceilings & Equipment Lifecycle Management

Day 18 lays down the **two physical asset & project backbones** that anchor enterprise construction, contracting, and operations:

1. **Project Structure, BOQ & Budget Ceilings (`project-management`):** Defines reusable `WorkType` and hierarchical `WorkBreakdown` (WBS) templates → creates `ProjectType` / `Project` / `ProjectWorks` with multi-layer approvals (`ProjectSignatoryLayer`) → captures client bill-of-quantities (`BOQHeader` / `BOQHeaderLineItem`) → locks versioned internal cost budgets (`BOQBudgetingHeader` / `BOQBudgetVersion` / `BOQBudgetingLine`). Those approved ceilings govern downstream Requisitions (Day 13), POs (Day 14), Material Issues (Day 15), and Day 19 WIP/EVM tracking, while **22** mounted report endpoints roll up P&L, budget vs actual, commitments, EAC, and equipment costs.
2. **Fleet, Machinery & IT Asset Lifecycle (`asset-management`):** Configures `AssetCategory` / `AssetSubCategory` with dynamic `AssetFieldRequirement` (`REQUIRED`/`OPTIONAL`/`HIDDEN` per field across heavy equipment, vehicles, IT, land/building, plant), accounting profiles (`AssetAccountingProfile`, `AssetGLLink`), and approval levels (`AssetSubCategoryApprovalLevel`). Employees submit `my-asset-requests` / `my-asset-return-requests`; admins approve via `all-asset-requests` / `all-asset-return-requests` and assign custody (`AssetAssignment`, `AssetCustodianHistory`, `AssetStatusHistory`). Field crews record `AssetMeterReading`, `AssetFuelLog`, `AssetWorkLog`, and preventive/corrective `AssetMaintenancePlan` → `AssetWorkOrder`.

### View 1: Upstream Config → Day 18 Project Ceilings & Asset Fleet → Downstream Execution

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 UPSTREAM DEPENDENCIES (Days 2–3, 10, 12)                │
  │  • Day 2: ERP Signatory Engine & Permission Manager                     │
  │  • Day 3: Companies, Locations & Employees (custodians / requestors)    │
  │  • Day 10: FiscalPeriod, COA Accounts & Cost Centers                    │
  │  • Day 12: Items & UOM (for BOQ/Budget lines & maintenance spare parts) │
  └──────────────────────────┬───────────────────────────┬──────────────────┘
                             │                           │
                             ▼                           ▼
  ┌─────────────────────────────────────┐  ┌─────────────────────────────────┐
  │  DAY 18A: PROJECT MANAGEMENT        │  │  DAY 18B: ASSET MANAGEMENT      │
  │  WorkType → WBS Tree                │  │  Category / SubCategory +       │
  │  ProjectType → Project → Works      │  │   Dynamic Field Requirements    │
  │  ProjectSignatoryLayer              │  │  AssetSubCategoryApprovalLevel  │
  │  BOQ Header + Line Items            │  │  Asset Register + GL Profile    │
  │  Budget Header + Versions + Lines   │  │  My/All Requests & Returns      │
  │  22 Project & Financial Reports     │  │  Assignment + Custody History   │
  │   (Groups A / B / C / D)            │  │  Meter / Fuel / Work Logs       │
  │                                     │  │  Maintenance Plan → WorkOrder   │
  └──────────────────────────┬──────────┘  └─────────────┬───────────────────┘
                             │                           │
                             ▼                           ▼
  ┌─────────────────────────────────────────────────────────────────────────┐
  │                 DOWNSTREAM CONSUMERS (Days 13–15, 19–20)                │
  │  • Day 13–15: Requisition / PO / Material Issue charged against Budget  │
  │  • Day 19: Planning & Forecasting (11-Tab Workspace, Construction/WIP)  │
  │  • Day 20: Project Analytics Dashboard & Equipment Cost Rollups         │
  └─────────────────────────────────────────────────────────────────────────┘
```

### View 2: Core Status Pipelines

```text
  BOQ Header:       draft → pending → approved
  Budget Header:    draft → submitted → approved (or rejected / deleted)
  Budget Version:   draft → submitted → approved (or rejected / revised / superseded / deleted)

  Asset Status:     DRAFT → ACTIVE ↔ ASSIGNED ↔ IDLE ↔ UNDER_MAINTENANCE / BREAKDOWN
                      └─► DISPOSED / SOLD / LOST
  Asset Request:    DRAFT → SUBMITTED → APPROVED (or REJECTED)
  Asset Assignment: WAITING_FOR_STOCK → ASSIGNED → REMOVED
  Return Request:   PENDING → APPROVED (or REJECTED)
  Maint Plan:       ON_TRACK → DUE → OVERDUE (or INACTIVE)
  Maint WorkOrder:  OPEN → IN_PROGRESS → COMPLETED (or CANCELLED)
```

---

## 2. Deep Dive: Every Part, Relations, Edge Cases, RBAC & Company Isolation

---

### Part 1 — Project Masters & Signatories (`work-type`, `work-breakdown`, `project-types`, `project`, `project-works`, `project-signatory`)

- **Backend:** `project_management/models.py` (`ProjectType`, `Project`, `ProjectSignatoryLayer`, `ProjectWorks`, `WorkType`, `WorkBreakdown`), bulk upload viewsets registered before base prefixes.
- **Frontend:** `work-type`, `work-breakdown` (WBS tree), `project-types`, `project` (+ `[projectId]`), `project-works`, `project-signatory`.
- **Tests:** `workType`, `workBreakdown`, `projectTypes`, `project`, `projectWorks`, `projectSignatory`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Bulk Route Registration** | All 7 bulk endpoints (`work-types/bulk`, `work-breakdowns/bulk`, `project-types/bulk`, `projects/master-bulk`, `projects/bulk`, `project-works/bulk`, `boq-management/boq-header/bulk`) resolve cleanly (never `{pk}` `404`). |
| 2 | **WBS Hierarchy Integrity** | Preventing self-parenting/cycles in `WorkBreakdown` tree and preserving parent-child ordering. |
| 3 | **RBAC & Company Isolation** | Viewer without `create`/`update`/`delete` sees actions hidden/disabled and receives `403` from backend on direct mutation. Creating `ProjectWorks` against a `Project` in Company B while scoped to Company A returns `400`/`403` (never leaks cross-company projects in pickers). |

---

### Part 2 — BOQ, Budget Versions & Project Reports (`boq-management`, `budget-management`, `project-reports`, `project-financial-reports`)

- **Backend:** `BOQHeader` (`unique_together = [['project', 'project_work']]`, `clean()` verifies `project_work.project == project`), `BOQHeaderLineItem`, `BOQBudgetingHeader`, `BOQBudgetVersion` (`draft`/`submitted`/`approved`/`rejected`/`deleted`/`revised`/`superseded`), `BOQBudgetingLine`, plus `project_management/reports/urls.py` (22 report slugs).
- **Frontend:** `boq-management` (+ `boq-items`, `[boqHeaderId]`), `budget-management` (+ `budget-items`, `[budgetHeaderId]`), `project-reports`, `project-financial-reports`.
- **Tests:** `boqManagement`, `boqItems`, `budgetManagement`, `budgetItems`, `projectReports`, `projectFinancialReports`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **`BOQHeader` Project/Work Integrity** | Duplicate `(project, project_work)` pair or mismatched `project_work.project != project` returns `400` inline validation. |
| 2 | **Budget Version Lifecycle & Locking** | Only `draft` versions are editable; approving a new revision supersedes the prior approved version (`superseded`); `submitted`/`approved` block line mutations (`400`/`403`). |
| 3 | **22 Report Routes & Feature Registration** | `project_management.reports.urls` stays mounted *before* `router.urls` so none of the 22 slugs are captured by `planning`'s bare `reports` viewset and every non-superuser permission registers cleanly. |

---

### Part 3 — Asset Masters, Dynamic Fields & Approval Levels (`asset-category`, `asset-sub-category`, `asset-subcategory-signatory`, `asset`)

- **Backend:** `asset_management/models.py` (`AssetCategory`, `AssetSubCategory`, `AssetFieldRequirement` [`REQUIRED`/`OPTIONAL`/`HIDDEN` over `AssetField`], `AssetSubCategoryApprovalLevel`, `Asset`, `AssetAccountingProfile`, `AssetGLLink`).
- **Frontend:** `asset-category`, `asset-sub-category`, `asset-subcategory-signatory`, `asset` (each list + `[id]`).
- **Tests:** `assetCategory`, `assetSubCategory`, `assetSubCategorySignatory`, `asset`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Dynamic `AssetFieldRequirement`** | Choosing a category/sub-category drives which fields (`chassis_no`, `ip_address`, `land_area`, `requires_fuel_log`, etc.) are `REQUIRED`, `OPTIONAL`, or `HIDDEN` on the `Asset` form and enforced server-side (`400`). |
| 2 | **Depreciation & Accounting Profile** | `DepreciationMethod` (`NONE` for land, `STRAIGHT_LINE`, `REDUCING_BALANCE`, `FIXED_PERCENTAGE`, `UNITS_OF_PRODUCTION`) and `AssetAccountingProfile` link assets to GL via `AssetGLLink`. |
| 3 | **Approval Levels Scoping** | `AssetSubCategoryApprovalLevel` enforces unique company/sub-category layer order; unauthorized users receive `403` when editing approval chains. |

---

### Part 4 — Asset Requests, Assignments, Returns, Telemetry & Maintenance (`my/all-asset-*requests`, `asset-assignment`, `asset-*-log`, `asset-meter-reading`, `asset-maintenance-plan`)

- **Backend:** `AssetRequest`, `AssetAssignment`, `AssetReturnRequest`, `AssetCustodianHistory`, `AssetStatusHistory`, `AssetMeterReading`, `AssetFuelLog`, `AssetWorkLog`, `AssetMaintenancePlan` (URL: **`asset-maintainance-plan`**), `AssetWorkOrder`, `AssetWorkOrderPart`.
- **Frontend:** `my-asset-requests`, `all-asset-requests`, `my-asset-return-requests`, `all-asset-return-requests` (`[pk]`), `asset-assignment`, `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan`.
- **Tests:** 9 corresponding Vitest files (all 13 `asset-management` suites listed in Suite C).

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Request → Assignment → Return Custody Chain** | Approving `AssetRequest` creates/updates `AssetAssignment` (`WAITING_FOR_STOCK` → `ASSIGNED`), updates `Asset.status` (`ASSIGNED`) and logs `AssetCustodianHistory` + `AssetStatusHistory`. Approving `AssetReturnRequest` closes custody (`REMOVED`) and frees the asset. |
| 2 | **Self-Service vs Admin RBAC Isolation** | Standard employee accesses only `my-asset-requests` / `my-asset-return-requests` (own records only); attempting to open/approve `all-asset-requests` or another employee's request returns UI denial and backend `403`. |
| 3 | **Telemetry & Maintenance Thresholds** | `AssetMeterReading` validates monotonic readings (`HOUR_METER`/`ODOMETER`); `AssetFuelLog` enforces `FuelTypes`/`FuelUnits`; `AssetMaintenancePlan` transitions `ON_TRACK → DUE → OVERDUE` and opens `AssetWorkOrder` (`OPEN → IN_PROGRESS → COMPLETED`) with spare parts (`AssetWorkOrderPart`). |
| 4 | **Cross-Company Isolation** | Assigning a Company B `Asset` to a Company A employee/project or logging fuel/meter against a foreign-company asset returns backend `400`/`403` and stays excluded from company-scoped dropdowns. |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Read-Only Smoke Checks (Target for New Spec `tests/projects-assets.spec.js`)

> **Authoring Notes:** Guard `afterAll` `.auth/user.json` writebacks with `hrm_refresh`. Use `.filter({ visible: true }).first()` for hidden `PageTitle` (`d-md-none`) and `.topbar-submenu-pill-label` overflow pills.

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Project Structure & Reports** | Visit `work-type`, `work-breakdown`, `project-types`, `project` (+ `[projectId]`), `project-works`, `project-signatory`, `boq-management`, `budget-management`, `project-reports`, `project-financial-reports`. | Zero `404`/`500` (bulk & report prefixes resolve cleanly); zero nested `<form>`s; zero React warnings/overflow. |
| **A2. Asset Register & Config** | Visit `asset-category`, `asset-sub-category`, `asset-subcategory-signatory`, `asset` (+ `[id]`), `asset-assignment` (+ `[id]`). | All APIs return `200`; `asset-maintainance-plan` endpoint resolves cleanly. |
| **A3. Requests, Logs & Maintenance** | Visit `my-asset-requests`, `all-asset-requests`, `my-asset-return-requests`, `all-asset-return-requests` (+ `[pk]` if row exists), `asset-meter-reading`, `asset-fuel-log`, `asset-work-log`, `asset-maintenance-plan`. | Zero console/API errors; clean light/dark rendering at `1920px`, `768px`, `375px`. |

### Suite B — Click-by-Click Transactional, RBAC & Company-Isolation Procedures *(non-prod/disposable DB)*

| Step | Action to Perform | Expected UI, DB, Stock/GL & Access Outcome |
|---|---|---|
| **B1. Project → BOQ → Budget Approval** | Create `Project` + `ProjectWorks` → create `BOQHeader` (also test duplicate `(project, project_work)` and mismatched `project_work` → expect `400`) + line items → approve `BOQHeader` → create `BOQBudgetingHeader` v1, submit & approve → create v2 revision and approve. | `BOQHeader.status` → `approved`; `BOQBudgetVersion` v1 → `superseded`, v2 → `approved` (v1 immutable). Downstream Day 13–14 requisitions/POs see v2 budget ceiling. |
| **B2. Asset Creation & Dynamic Field Validation** | Pick a vehicle/heavy-equipment sub-category with `REQUIRED` `chassis_no` & `requires_fuel_log` → submit blank `chassis_no` (expect `400` inline) → fill required fields & save. | `Asset.status` → `ACTIVE`; `AssetStatusHistory` logs initial state; `AssetAccountingProfile` links to valid GL profile. |
| **B3. Asset Request → Assignment → Telemetry → Return** | As Employee, submit `my-asset-requests`; as Approver, approve in `all-asset-requests` → assign via `asset-assignment` → log `AssetMeterReading`, `AssetFuelLog`, `AssetWorkLog` → submit `my-asset-return-requests` & approve in `all-asset-return-requests`. | Request `SUBMITTED → APPROVED`; Assignment `ASSIGNED → REMOVED`; `Asset.status` moves `ACTIVE → ASSIGNED → ACTIVE`; `AssetCustodianHistory` records full custody audit trail. |
| **B4. RBAC Allowed vs Denied (Approval & Posting)** | Log in as a **viewer/employee without approval grant**: confirm approve/post/edit buttons are hidden/disabled on `BOQHeader`, `BOQBudgetVersion`, `all-asset-requests`, and `all-asset-return-requests`, and direct API `POST`/`PATCH` returns **`403`**. Repeat as **authorized approver**: confirm transitions succeed (`200`). | Unauthorized UI denies action and backend returns `403` with zero state change; authorized role completes workflow and audit log records actor. |
| **B5. Cross-Company Isolation** | While scoped to **Company A**, attempt (via API payload tampering or picker check) to create a `BOQHeader` linking a Company A `project` to a Company B `project_work`, or an `AssetAssignment` / `AssetFuelLog` referencing a Company B `Asset`. | Pickers exclude Company B records; direct backend submission rejects with **`400`/`403`** and commits zero rows. |

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 18 Frontend Unit Tests (12 project + 13 asset + 2 guards = 27 suites)
npx vitest run `
  "src/app/(admin)/project-management" `
  "src/app/(admin)/asset-management" `
  "src/__tests__/erpArchitectureGuard.test.js" `
  "src/__tests__/menuRegistryConsistency.test.js"

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/project-management" --dir "src/app/(admin)/asset-management"

# 3. CodeRabbit CLI Review (check quota first with `coderabbit usage --agent`)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E (add `tests/projects-assets.spec.js` before running this command; credentials via process env only)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/projects-assets.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 18 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Stage 1 (Day Plan Generated):** ✅ `docs/20-day-system-mastery/day-18-projects-assets.md` created from `20-DAY-PLAN.md` and grounded in all **23 submodules / 44 `page.jsx` routes**, **44 guidance files**, **25 local Vitest suites**, and ERP backend models/routers (`project_management`, `asset_management`, and 22 `project_management/reports` endpoints). Includes allowed/denied RBAC and cross-company isolation procedures per `20-DAY-PLAN.md:27-32`.
- **Stage 2 (Day 18 Code Audit & TDD Fixes):** ⬜ Pending
- **Stage 3 (Unit Tests, `tsc`, ESLint & CodeRabbit CLI Review):** ⬜ Pending
- **Stage 4 (Playwright E2E `tests/projects-assets.spec.js`):** ⬜ Pending
- **Ship Status:** 📋 **Plan Ready** (Next: Audit Project & Asset submodules, run all 27 unit suites + CodeRabbit, and add/run `tests/projects-assets.spec.js`)
