# Day 3 — Business & Company Org Structure + Core HR Document Generation

> **Date:** 2026-12-14 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Menus (`TCL-HRM-SITE`):**
> - `Business & Company` (9 menus): `industry`, `company-group`, `company`, `company-location`, `company-department-type`, `company-department`, `designation`, `employee-id-settings`, `company-relationship`
> - `Core HR` (1 menu): `core-hr/generate-documents`
>
> **Core Frontend Shared Hooks:** `useCompanySolver`, `useCompanyFilter`, `useDependencyDropdowns`, `CrudListPage` (Arch B / Arch A), `CrudFormModal`, `CrudDetailModal`  
> **HRM Backend (`TCL-HRM-API` :8000):** `business_company/` (models, serializers, views, `utils_audit.py`), `core_hr/` (`EmployeeDocumentType`, `DocumentTemplate`, `DocumentGeneration`)  
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):** `business_company/` (`CompanyConfiguration`), `snapshot/` (`CompanyModelSnapShot`, `LocationModelSnapShot`, `DepartmentModelSnapShot` via `sync_provider` ↔ `sync_consumer`)

---

## 1. Big Picture: What Day 3 Solves & How It Anchors Every HRM & ERP Module

Before hiring a single employee, posting a single journal voucher, or raising a single purchase requisition, an enterprise must define **its legal entities, physical sites, organizational hierarchy, job titles, and employee numbering rules**:

1. **Multi-Company Org Foundation (`Business & Company`):** Models conglomerates (`CompanyGroup` → `Company` → `CompanyLocation` → `CompanyDepartment` → `Designation`), classifies companies by `Industry`, links sister/subsidiary/partner entities via `CompanyRelationship`, and configures automated Employee ID generation (`EmployeeIDCreationSettings`).
2. **Cross-Microservice Sync (`HRM` → `ERP`):** Every `Company`, `CompanyLocation`, and `CompanyDepartment` created or updated in `TCL-HRM-API` is mirrored into `TCL-NEXORA-ERP-API` (`CompanyModelSnapShot` + `CompanyConfiguration`) via `sync_provider` ↔ `sync_consumer`, so Accounting, Inventory, Procurement, Sales, Production, Projects, and Assets all share the exact same company IDs and timezone defaults (`Asia/Dhaka`).
3. **HR Document Generation (`Core HR → Generate Documents`):** Generates official HTML/DOCX employment & compensation letters (e.g., Appointment Letters, Salary Certificates) from company-specific or global `DocumentTemplate` records—for **existing employees** (single or bulk ZIP/DOCX download) or **new hires** (creating the `EmployeeBasicInformation` record on the fly).

### View 1: Organizational Hierarchy & Upstream → Downstream Data Flow

```text
  ┌─────────────────────────────────────────────────────────────────────────┐
  │            DAY 3: Business & Company Org Master (TCL-HRM-API)           │
  │                                                                         │
  │   [Industry] ──(M2M)──► [Company] ◄──(FK)── [CompanyGroup (Mother)]     │
  │                            │  ▲                                         │
  │         ┌──────────────────┼──┴────────────────────┐                    │
  │         │                  │                       │                    │
  │         ▼                  ▼                       ▼                    │
  │  [CompanyLocation]  [DepartmentType]     [CompanyRelationship]          │
  │  (HQ, Site, Branch,        │             (Subsidiary, Sister, Partner,  │
  │   Factory, Warehouse)      ▼              Vendor, Client, Competitor)   │
  │                     [CompanyDepartment]                                 │
  │                            │                                            │
  │                            ▼                                            │
  │                      [Designation]                                      │
  │                                                                         │
  │   [Company] ──(1:1)──► [EmployeeIDCreationSettings]                     │
  │                        (Prefixes, Format, Padding, Sequence Analyzer)   │
  └───────────────────┬───────────────────────────────┬─────────────────────┘
                      │                               │
         1. Direct HRM Consumers         2. sync_provider -> sync_consumer
                      │                               │
                      ▼                               ▼
  ┌───────────────────────────────────┐ ┌───────────────────────────────────┐
  │  HRM Downstream (Days 4–9)        │ │  ERP Downstream (Days 10–20)      │
  │  • Employees (Day 4): Company,    │ │  • CompanyModelSnapShot &         │
  │    Location, Dept, Designation,   │ │    CompanyConfiguration (TZ)      │
  │    Auto-generated Employee ID     │ │  • Accounting Fiscal/COA/Vouchers │
  │  • Attendance/Leave/Payroll       │ │  • Warehouses, Procurement, Sales,│
  │  • Core HR: Generate Documents    │ │    Production, Projects, Assets   │
  │  • RBAC Extended Scope (Day 2)    │ │  • ERP Signatory Engine (Day 2)   │
  └───────────────────────────────────┘ └───────────────────────────────────┘
```

### View 2: Core HR Document Generation Pipeline (`core-hr/generate-documents`)

```text
  [ HR Officer opens /core-hr/generate-documents ]
                       │
        ┌──────────────┴──────────────┐
        ▼                             ▼
  [ Existing Employee Mode ]    [ New Employee Mode ]
  • Select Template             • Select Template
  • Pick 1 or N Employees       • Fill New Employee Form (Company, Dept,
    (filterable by Company)       Location, Designation, Salary Structure)
        │                             │
        │ POST create_for_existing_   │ POST create_for_new_employee/
        │      employee/              │ (creates EmployeeBasicInformation +
        ▼                             │  DocumentGeneration record)
  ┌───────────────────────────────────┴───────────────────────────────────┐
  │                 TCL-HRM-API: core_hr/DocumentGeneration               │
  │  • Renders Django HTML template with Employee + Company + Salary ctx  │
  │  • Assigns unique `document_number` & sets `status = 'generated'`     │
  │  • POST download-appointment-docx/ -> returns .docx (single) or       │
  │    .zip (bulk) + X-Total-Requested / X-Successful / X-Failed headers  │
  └───────────────────────────────────────────────────────────────────────┘
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Industry & Company Group (`industry`, `company-group`)

**Business Problem Solved:** Classifies companies by industry sector (19 choices: `IT`, `Finance`, `Construction`, `Manufacturing`, etc.) and defines the parent/mother conglomerate (`CompanyGroup`) that owns branding assets (`logo`, `big_logo`, `small_logo`, `favicon`) and groups sister concerns.

- **Backend (`TCL-HRM-API/business_company/models.py`):**
  - `Industry`: `name` (unique, max 100), `industry_type` (19 choices, default `'Other'`), `description`.
  - `CompanyGroup`: `name`, `logo`, `big_logo`, `small_logo`, `favicon`, `description`, `website`, `founded_date`, `headquarters_country` (`CountryField`), `headquarters_city`. Has `get_solo()` helper and `company_count` property.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/business-company/`):**
  - `industry/` — Arch B (`CrudListPage` + `CrudFormModal` + `CrudDetailModal`), tested in `industry/__tests__/industry.test.js`.
  - `company-group/` — Arch B (`CrudListPage` + multipart image upload in modals), tested in `company-group/__tests__/companyGroup.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Duplicate Industry Name** | `Industry.name` has `unique=True` → backend returns `400`, `applyServerErrors` maps error to the `name` field. |
| 2 | **CompanyGroup Logo Uploads** | Multipart `FormData` upload for `logo`/`big_logo`/`small_logo`/`favicon`; editing without re-uploading preserves existing image URLs instead of sending string URLs back as file blobs. |
| 3 | **Deleting Industry / Group in Use** | `Company.company_group` uses `on_delete=SET_NULL` (safe); `Company.industries` is M2M (safe). UI confirms deletion and invalidates query cache. |

---

### Part 2 — Company & Company Relationship (`company`, `company-relationship`)

**Business Problem Solved:** Central legal entity master used by every HRM and ERP module. Holds legal/trading/short names, `employee_id_prefix`, `company_type` (40+ legal forms), `tax_id`, `registration_number`, address, 5 logo variants, `status` (`ACTIVE`, `INACTIVE`, `SUSPENDED`, `DISSOLVED`), and inter-company relationships (`SUBSIDIARY`, `SISTER`, `PARTNER`, `VENDOR`, `CLIENT`, `COMPETITOR`, `OTHER`).

- **Backend:**
  - `TCL-HRM-API/business_company/models.py`: `Company`, `CompanyRelationship` (`unique_together = ('from_company', 'to_company', 'relationship_type')`, `ownership_percentage` decimal 5,2, `start_date`, `end_date`), `CompanyDocument`, `ExternalContact`.
  - `TCL-NEXORA-ERP-API/business_company/models.py`: `CompanyConfiguration` linked to `CompanyModelSnapShot` with `timezone` (default `"Asia/Dhaka"`).
- **Frontend:**
  - `company/` — Arch B / A (`CrudListPage`, create/edit/view modals or detail view, `company/__tests__/company.test.js`).
  - `company-relationship/` — Arch B (`from_company`, `to_company`, `relationship_type`, `ownership_percentage`, date range; `company-relationship/__tests__/companyRelationship.test.js`).
  - Shared company scoping: `useCompanySolver` and `useCompanyFilter` auto-scope all downstream pages to the user's permitted companies.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Short Name & Employee ID Prefix** | `short_name` and `employee_id_prefix` feed directly into `EmployeeIDCreationSettings` and Notice `reference_number` generation. |
| 2 | **Self-Relationship (`from_company == to_company`)** | Must be rejected by validation; a company cannot be a subsidiary/sister of itself. |
| 3 | **Duplicate Relationship Tuple** | Duplicate `(from_company, to_company, relationship_type)` rejected (`400`) by DB `unique_together`. |
| 4 | **Ownership Percentage Bounds** | Must be within `0.00`–`100.00` (max 5 digits, 2 decimal places). |
| 5 | **Inactive / Dissolved Company** | Status change reflected in list badge; downstream `useCompanySolver` / active dropdowns respect company status & RBAC extended company scope. |
| 6 | **HRM → ERP Company Sync** | Creating/updating a Company in HRM syncs to ERP `CompanyModelSnapShot` so it appears in ERP Accounting, Procurement, Inventory, and Signatory dropdowns. |

---

### Part 3 — Company Location, Department Type, Department & Designation (`company-location`, `company-department-type`, `company-department`, `designation`)

**Business Problem Solved:** Builds the cascading organizational tree (`Company` → `Location` / `DepartmentType` → `CompanyDepartment` → `Designation`) that drives employee assignment, attendance geofencing/shifts, payroll grouping, approval routing (Department Head / Line Manager), and site-level ERP operations.

- **Backend (`TCL-HRM-API/business_company/models.py`):**
  - `CompanyLocation`: `company` FK, `location_type` (`SITE`, `PROJECT`, `HO`, `REGIONAL`, `HQ`, `BRANCH`, `FACTORY`, `WAREHOUSE`, `RETAIL`, `OTHER`), auto-generated `location_code` via `generate_company_location_code(company_pk, location_name)` (`<3-char>-<8-char-uuid>-<company_pk>`).
  - `DepartmentType`: Reusable classification for departments (e.g., Operations, Finance, Engineering).
  - `CompanyDepartment`: `company` FK, `department_type` FK, short name/prefix for Employee IDs and Notice references.
  - `Designation`: Job title/grade hierarchy scoped to company/department.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/business-company/`):**
  - `company-location/`, `company-department-type/`, `company-department/`, `designation/` — all Arch B CRUD modules using `CrudListPage`, `CrudFormModal`, `CrudDetailModal`, cascading `useDependencyDropdowns`, and full unit tests in each `__tests__/` folder.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Cascading Company → Department → Designation** | Changing `company` in filter or modal resets dependent `department` / `location` selections via `useDependencyDropdowns` (no stale cross-company IDs!). |
| 2 | **Auto-Generated Location Code** | Creating a `CompanyLocation` without manual code generates `<PREFIX>-<UUID8>-<COMPANY_PK>` cleanly. |
| 3 | **RBAC Extended Scope Filtering** | Non-superuser with `UserExtentededPermission` restricted to `[Company A, Location 1]` only sees those companies/locations in list & dropdowns. |
| 4 | **Server Validation Errors** | Duplicate name/code within a company returns `400` and maps to inline RHF field errors via `applyServerErrors`. |

---

### Part 4 — Employee ID Creation Settings (`employee-id-settings`)

**Business Problem Solved:** Eliminates manual employee ID numbering errors by defining a per-company (`OneToOneField` to `Company`) ID template combining prefixes, separators, casing, zero-padding, and live analysis of existing employee IDs to compute the next sequence number safely.

- **Backend (`TCL-HRM-API/business_company/models.py`):**
  - `EmployeeIDCreationSettings`:
    - `company` (`OneToOneField` — max 1 setting per company)
    - Prefix toggles: `use_company_prefix`, `use_location_prefix`, `use_department_prefix`
    - `id_format`: 12 template choices (e.g., `'{company_prefix}{location_prefix}{id_number}'`, `'{company_prefix}-{department_prefix}-{id_number}'`, `'{id_number}'`)
    - Numeric config: `id_length` (1–10, default 4), `padding_type` (`'0'` Zero Padding vs `'none'`), `starting_number` (≥ 1)
    - Formatting: `separator` (max 5 chars), `case_format` (`upper`, `lower`, `title`, `original`)
    - Sequence & safety: `analyze_existing_ids` (default `True` — `last_generated_number` was intentionally removed to prevent conflicts), `allow_duplicates` (default `False`), `is_active`.
    - `clean()` enforces: `{id_number}` must be in `id_format`; if `id_format` contains `{company_prefix}` / `{location_prefix}` / `{department_prefix}`, the corresponding `use_*_prefix` boolean MUST be `True`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/business-company/employee-id-settings/`):**
  - Arch B CRUD list + modal with live format/prefix controls, tested in `employeeIdSettings.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **One-to-One Company Constraint** | Attempting to create a second `EmployeeIDCreationSettings` for a company that already has one returns `400` with clear error. |
| 2 | **Prefix-Format Mismatch** | Selecting `id_format = '{company_prefix}{location_prefix}{id_number}'` while `use_location_prefix = False` is rejected by `clean()` validation! |
| 3 | **Length & Starting Number Bounds** | `id_length` outside `1..10` or `starting_number < 1` rejected by Zod & Django validators. |
| 4 | **Zero Padding vs No Padding** | `id_length=4, padding_type='0', starting_number=1` → `0001`; `padding_type='none'` → `1`. |
| 5 | **Existing ID Analysis** | When `analyze_existing_ids=True`, Day 4 employee creation inspects existing IDs for that company/prefix and increments cleanly without collisions. |

---

### Part 5 — Core HR: Generate Documents (`core-hr/generate-documents`)

**Business Problem Solved:** Automates HR letter generation (Appointment Letters, Offer Letters, Salary Certificates, Experience Letters) from reusable HTML/DOCX templates—supporting both **existing employees** (single or bulk batch download) and **new employees** (simultaneous onboarding record creation + letter generation).

- **Backend (`TCL-HRM-API/core_hr/models.py`):**
  - `EmployeeDocumentType`: `name` (unique), `slug` (auto-slugified), `category` (`employment` | `compensation`), `is_active`.
  - `DocumentTemplate`: `company` (nullable — blank = global template, set = company-specific), `document_type` FK, `name`, `template_content` (HTML with Django template vars), `is_default` (validated: only 1 default per `document_type`), `is_active`. `unique_together = ['document_type', 'name']`.
  - `DocumentGeneration`: `employee` FK (`EmployeeBasicInformation`), `template` FK (`DocumentTemplate`), `document_number` (unique), `employee_type` (`existing` | `new`), `generated_content`, `status` (`draft` | `generated`), `generated_by`, `generated_at`, `notes`.
- **Frontend (`TCL-HRM-SITE/src/app/(admin)/core-hr/generate-documents/`):**
  - `page.jsx` + `config/module.config.js` + `schemas/generateDocumentsSchema.js`
  - `modals/GenerateDocumentModal.jsx` (mode switcher: Existing vs New Employee)
  - `modals/ExistingEmployeeSelector.jsx` (searchable multi/single employee picker)
  - `modals/NewEmployeeDocForm.jsx` (creates new employee with company/dept/location/designation/salary structure)
  - `utils/generateDocumentsApi.js`:
    - `getTemplates()`, `getEmployees()`, `getSalaryStructures()`, `getDropdownData()`
    - `createForNewEmployee()`, `createForExistingEmployee()`
    - `downloadAppointmentDocx()` — uses `authenticatedFetch` to download `.docx`/`.zip` blob, parses RFC 5987 `filename*=UTF-8''` from `Content-Disposition`, and reads batch telemetry headers (`X-Total-Requested`, `X-Successful`, `X-Newly-Generated`, `X-Failed`).
  - Tested in `generateDocuments/__tests__/generateDocuments.test.js`.

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Existing Employee — Single & Bulk DOCX Download** | Selecting 1 employee downloads a `.docx` file; selecting multiple employees downloads a `.zip` / batch response and surfaces `X-Total-Requested`, `X-Successful`, `X-Newly-Generated`, `X-Failed` counts in UI feedback. |
| 2 | **New Employee Onboarding + Document Generation** | Submitting `NewEmployeeDocForm` calls `create_for_new_employee/`, creates the `EmployeeBasicInformation` row, generates the `DocumentGeneration` record with unique `document_number`, and allows immediate DOCX download. |
| 3 | **Company-Specific vs Global Template** | Templates with `company=null` are available globally; company-specific templates match the selected employee's company. |
| 4 | **Download Error Handling (`400` / `404` / `500`)** | Non-OK response from `download-appointment-docx/` parses JSON `{error | detail | message}` and shows a clear error toast without triggering a broken empty file download. |
| 5 | **RBAC Guard** | Unauthorized user visiting `/core-hr/generate-documents` is blocked by `ModuleGuard` (`AccessDeniedCard`). |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook

### Suite A — Business & Company Org Chain (`/business-company/*`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **A1. Industry & Company Group** | Go to `/business-company/industry` → create `"QA Tech Industry"` (`IT`) → try creating a duplicate `"QA Tech Industry"`. Then go to `/business-company/company-group` → edit or create a group with a logo image. | Duplicate Industry returns `400` and shows inline error. Company Group saves multipart logo cleanly and displays preview on list/detail. |
| **A2. Company & Relationship** | Go to `/business-company/company` → create/view a Company with `short_name` and `employee_id_prefix`. Then go to `/business-company/company-relationship` → try linking a company to itself (verify rejection), then link two distinct companies with `ownership_percentage = 51.00`. | Company saves and syncs to ERP `CompanyModelSnapShot`. Self-relationship and duplicate `(from, to, type)` are rejected; valid relationship renders cleanly. |
| **A3. Cascading Location, Dept Type, Dept & Designation** | Visit `/business-company/company-location` → create a location (verify auto-generated `location_code`). Visit `/business-company/company-department-type`, `/business-company/company-department`, and `/business-company/designation` → switch the Company filter and verify dependent dropdowns reset cleanly. | All 4 CRUD screens paginate, filter, create, edit, view, and delete cleanly with zero console errors and zero stale cross-company dropdown selections. |
| **A4. Employee ID Settings Validation** | Go to `/business-company/employee-id-settings` → open Create/Edit. Select format `'{company_prefix}{location_prefix}{id_number}'` and uncheck `use_location_prefix` → submit. Then check `use_location_prefix`, set `id_length = 4`, `padding_type = '0'`, and save. | Mismatched prefix toggle is rejected with clear validation error. Valid config saves and enforces 1-to-1 uniqueness per company. |

---

### Suite B — Core HR Document Generation (`/core-hr/generate-documents`)

| Step | Action to Perform | Expected UI, DevTools & Backend Behavior |
|---|---|---|
| **B1. Page Load & Template/Dropdown Hydration** | Navigate to `/core-hr/generate-documents`. Watch DevTools **Network** tab. | Loads `/api/core_hr/document-templates/`, employees, salary structures, and company/dept/location/designation dropdowns with HTTP `200` and zero console errors. |
| **B2. Existing Employee Document Generation & DOCX Download** | Open **Generate Document** modal → select **Existing Employee** mode → pick an active template and 1 employee → generate & click **Download DOCX**. | `POST /api/core_hr/document-generations/download-appointment-docx/` returns `200` with `Content-Disposition` filename and triggers a valid `.docx` browser download. |
| **B3. New Employee Mode Validation** | Switch to **New Employee** mode → click submit with empty required fields → verify Zod inline validation errors appear → fill valid test data (or cancel if testing on shared DB). | Required fields are validated client-side before network call; valid submission creates employee + document record. |

---

### Suite C — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 3 Frontend Unit Tests (all 9 Business & Company modules + Core HR + useCompanySolver + SlideActionDrawer + Architecture Guard)
npx vitest run "src/app/(admin)/business-company/" "src/app/(admin)/core-hr/" src/__tests__/useCompanySolver.test.jsx src/__tests__/slideActionDrawer.test.jsx src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript & Targeted ESLint
npx tsc --noEmit
npx next lint --dir "src/app/(admin)/business-company" --dir "src/app/(admin)/core-hr"

# 3. CodeRabbit CLI Review (after any Day 3 fixes)
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 4. Playwright E2E Specs (set E2E_USERNAME & E2E_PASSWORD if refreshing .auth/user.json)
npx playwright test tests/business-company.spec.js tests/core-hr-and-dashboards.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 3 Audit, TDD Fixes, CodeRabbit & E2E Sign-Off Log

- **Baseline Unit Tests (`business-company/` + `core-hr/` + `useCompanySolver` + `slideActionDrawer` + guards):** ✅ **370/370 passed** (14 test files)
- **Day 3 UI & UX Fixes:**
  - `SlideActionDrawer.jsx`: Removed `document.mousedown` auto-close listener so closing modals never collapses the **More Actions** drawer; drawer toggles strictly via manual **More Actions / Close** button (verified via TDD in `slideActionDrawer.test.jsx` — 6/6 passed).
  - `BulkCreateDepartmentModal.jsx`: Replaced fixed `<Row>/<Col md={5}/md={7}>` header with responsive flex bar + `ms-auto` so **Add Another Row** / **Reset Rows** stay right-aligned when single-company `GlobalDropdown` is hidden.
  - `DepartmentEmployeesCard.jsx`: Upgraded Assigned Employees card header (icon badge + pill count + pill actions), table polish (initials avatars, profile links, pill ID badges, icons, distinct `bg-light-subtle` `<thead>` vs `bg-body-tertiary` `CardHeader`, removed arbitrary `|| '—'` / `|| 'Active'` fallbacks), and kept search box visible whenever `searchTerm` is non-empty.
- **TypeScript (`tsc --noEmit`) & ESLint:** ✅ **0 errors, 0 warnings**
- **CodeRabbit CLI Review (`--base-commit 9819510be`, 9 files reviewed):** ✅ **0 critical, 0 major, 2 minor fixed** (`DepartmentEmployeesCard.jsx` search-input hide edge case + quoting PowerShell `(admin)` paths in `day-03-business-company-core-hr.md`); 2 unverified findings checked and refuted (`defineModuleConfig(key, overrides)` positional signature confirmed at `src/config/featuresRegistry.js:3673`, and `react: ^18.3.1` natively exports `act`).
- **Playwright E2E (`Desktop-1920x1080` with refreshed `.auth/user.json`):**
  - `tests/business-company.spec.js`: ✅ **10/10 passed** (all 9 `Business & Company` modules — list, guide, create modal validation, details, dark mode, Desktop/Tablet/Mobile responsive — plus Strict Hygiene Gate: 0 page errors, 0 React warnings, 0 4xx/5xx API failures).
  - `tests/core-hr-and-dashboards.spec.js`: ✅ **All Day 3 assertions passed** (Test 1 `Core HR Generate Documents`, Test 3 `Company Group [id] details`, Test 4 dark mode & responsive; 0 page errors, 0 React warnings, 0 5xx on `/api/core_hr/*` or `/api/business_company/*`). Test 5 Strict Hygiene Gate failed solely on **Day 20 Dashboards** backend endpoints (`/api/dashboard/me/*`, `/api/dashboard/approvals/summary/`, `/api/dashboard/hr/leave/summary/` returning `500`, including a frontend query serialization bug `date_range=[object Object]` on `/api/dashboard/me/requests/` — logged for Day 20).
  - *Note on multi-spec runs:* Running both specs in one invocation reuses `.auth/user.json` across two browser contexts while backend refresh-cookie rotation invalidates the first token; run serial specs with separate `auth.setup.js` sessions or a shared context.
- **Ship Status:** ✅ **Day 3 Complete & Ready to Ship** (Next: Day 4 — `Employees`)
