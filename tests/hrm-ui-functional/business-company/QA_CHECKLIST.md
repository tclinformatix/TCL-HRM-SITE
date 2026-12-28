# Business & Company — UI Automation Frontend Automation Checklist

> **Module:** Business & Company (`tests/hrm-ui-functional/business-company/`)  
> **Architecture Scope:** Dual-Architecture Verified — Old Stable (`http://localhost:3000`) & New `@/core` Refactored (`http://localhost:3001`)  
> **Network Mode:** 100% Mocked API Whitelist (Zero Live Backend / DB Dependency)  
> **Standard:** Matches `test_attendance`, `test_leave`, and `test_offboarding`

---

## Sub-Modules Covered (9 of 9 — 100%)

| # | Sub-Module | Folder | Route | Permission Key |
| :-: | :--- | :--- | :--- | :--- |
| 01 | **Industry** | `01_industry` | `/business-company/industry` | `industry` |
| 02 | **Company Group** | `02_company_group` | `/business-company/company-group` | `company-group` |
| 03 | **Company** | `03_company` | `/business-company/company` | `company` |
| 04 | **Company Location** | `04_company_location` | `/business-company/company-location` | `company-location` |
| 05 | **Company Department Type** | `05_company_department_type` | `/business-company/company-department-type` | `company-department-type` |
| 06 | **Company Department** | `06_company_department` | `/business-company/company-department` | `company-department` |
| 07 | **Designation** | `07_designation` | `/business-company/designation` | `designation` |
| 08 | **Employee ID Settings** | `08_employee_id_settings` | `/business-company/employee-id-settings` | `employee-id-settings` |
| 09 | **Company Relationship** | `09_company_relationship` | `/business-company/company-relationship` | `company-relationship` |

---

## Official 8-Category Checklist Coverage Matrix (Applied to Every Sub-Module)

1. **Category 1 — Navigation, Heading, Modals & Audit History:** Page heading/title, Details page/modal navigation & Back button, Feature Audit History (`GET /model-history/`) & Record Audit History (`GET /{id}/history/`).
2. **Category 2 — Initial Load, Table Card & API Contract:** Utils & `fetch-all` API contracts, single visible table with expected card title, empty-state rendering, Details card parity.
3. **Category 3 — Filter Lifecycle & URL Sync:** Default collapsed filter card, filter dropdown query param emission, Reset & collapsed chip `(x)` clearing, Company switch cascade reset, filter resets Page 2 to Page 1, Hard Reload & Browser Back persistence.
4. **Category 4 — Form Validation, Mutations & Integrity:** Mandatory (`*`) vs optional markers, empty/whitespace/invalid client blocking, exact `POST /create/`, `PATCH /update/`, `DELETE /delete/` payload contracts, modal dismiss (`Cancel`, `Esc`, `x`), HTTP 400 data preservation, double-submit lock, zero Edit→Create stale state, XSS/Unicode/quote input safety.
5. **Category 5 — Data Grid, Pagination & Row Actions:** Ordered column headers, badge/code formatting, debounced Search API, Page 2 pagination, Rows-per-page `50`, Row Actions dropdown (View, Edit, Record Audit History, Delete, plus module-specific modals like Analyze/Preview/Generate & Hierarchy Tree).
6. **Category 6 — Error Resilience & Loading States:** Loading spinners on pending requests, HTTP 500 fetch/delete & HTTP 400 create/edit resilience without white screen, network abort handling, invalid Detail ID (`/999999` → HTTP 404).
7. **Category 7 — Auth Guards & RBAC:** Unauthenticated redirect to `/auth/sign-in`, `view=false` Access Denied guard, Read-only `view=true` hiding Create/Edit/Delete/Audit mutation buttons, mid-session HTTP 401 expiry resilience.
8. **Category 8 — Responsive Matrix & Console Hygiene:** Mobile & Tablet (`360px` to `1024px`), Laptops (`12"` to `16"`), Desktop Monitors (`24" FHD`, `27" 2K`, `34" Ultrawide`, `32" 4K`) zero horizontal overflow, plus zero critical console/page errors.
