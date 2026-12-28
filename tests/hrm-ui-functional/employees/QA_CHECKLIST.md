# Employees — Official UI Automation Frontend Automation Checklist

**Module:** Employees (`/employees/*`)
**Sub-Modules (9 Active):**
1. `01_employee_list` — Employee Directory & 9-Tab Profile (`/employees/employee-list` + `/employees/[employeeId]`)
2. `02_add_employee` — 11-Step Employee Onboarding Wizard (`/employees/add-employee`)
3. `03_employee_salary_structures` — Employee Salary Structures (`/employees/employee-salary-structures` + `[id]`)
4. `04_employee_hierarchy` — Employee Hierarchy (Org Chart / Reporting Lines / Analytics & Integrity) (`/employees/employee-hierarchy`)
5. `05_employee_reports` — Employee Reports Hub (`/employees/employee-reports`)
6. `06_location_transfer_management` — Working Location Transfer Management (`/employees/employee-working-location-transfer-management` + `[id]`)
7. `07_location_transfer_requests` — My Working Location Transfer Requests (`/employees/working-location-transfer-requests` + `[id]`)
8. `08_employee_benefits` — Employee Benefits / Allowances (`/employees/employee-benefits` + `[id]`)
9. `09_employee_deductions` — Employee Deductions (`/employees/employee-deductions` + `[id]`)

**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Execution Mode:** 100% Mocked Network (Zero Backend / DB Dependency)

| Checklist Category | Automated Verification Scope |
| --- | --- |
| **Cat 1 — Core CRUD & Workflows** | Directory & 9-tab profile, 11-step onboarding wizard + auto-ID generation, Salary Structure CRUD, Hierarchy lines/bulk assign/reassign, Reports preview/Excel, Location Transfer Submit/Cancel/Signatory, Benefits & Deductions CRUD + Bulk Create |
| **Cat 2 — UI Layout & Empty States** | Headings, Table titles, 11 wizard step indicators, KPI/summary panels, clean empty states |
| **Cat 3 — Filters, Tabs & Search** | Company `*`, Location, Department, Designation, Status, Benefit/Deduction Types, collapsed chip `(x)` & Reset |
| **Cat 4 — Modals, Validation & State** | Mandatory `*` vs optional fields, effective date bounds, numeric `> 0` guards, modal dismiss (Cancel/Esc/`x`), double-submit lock |
| **Cat 5 — Data Integrity & Exports** | Exact columns, Search API, Page 2 & Rows-per-page `50`, Export Employee Report / ReportHub Excel/PDF endpoints |
| **Cat 6 — Resilience & Loading States** | Pending loading spinners, HTTP 500 fetch/delete, HTTP 400 create/update, Invalid ID `/999999` (404), network abort |
| **Cat 7 — RBAC & Security** | Unauthenticated redirect to `/auth/sign-in`, `view: false` Access Denied, Read-only user hides Create/Edit/Delete/Submit/Export, Mid-session HTTP 401 |
| **Cat 8 — Responsive & Hygiene** | Zero horizontal overflow (`360px` to `4K`), XSS/Bengali search safety, Hard Reload & Browser Back, zero critical console errors |
