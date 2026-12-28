# Dashboards (HRM Scope) — Official UI Automation Frontend Automation Checklist

**Module:** Dashboards (`/dashboards/analytics`, `/dashboards/hr-analytics`, `/dashboards/payroll-analytics`, `/dashboards/approval-reports`)
**Sub-Modules (4):**
1. `01_analytics` — Employee Workspace (`/dashboards/analytics`)
2. `02_hr_analytics` — HR Analytics (`/dashboards/hr-analytics`)
3. `03_payroll_analytics` — Payroll Analytics (`/dashboards/payroll-analytics`)
4. `04_approval_reports` — Approval Reports (`/dashboards/approval-reports`)

**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Execution Mode:** 100% Mocked Network (Zero Backend / DB Dependency)

| Checklist Category | Automated Verification Scope |
| --- | --- |
| **Cat 1 — Page Load & Core Workflows** | Manifest bootstrap (`GET /api/dashboard/manifest/`), Employee Workspace sections, HR Analytics bands, Payroll Analytics bands, Approval Reports catalogue -> detail preview & exports |
| **Cat 2 — UI Layout & Empty States** | Exact page headings, KPI rails/gauges/cards, tables, clean empty queues & empty pay-period / report states |
| **Cat 3 — Filters, Tabs & Range Controls** | ScopeBar (`Company`, `Location`, `Department`, `Granularity`, `RangeControl`), Pay Period & Compare Period pickers, Out-of-Office tabs (`On leave`/`Applied`/`Absent`), Approval Reports Workflow/Location/Department filters |
| **Cat 4 — Modals, Inline Actions & Validation** | Inline Approve/Reject modal (comment required on Reject), Apply Leave & Regularize modals from Workspace, KPI Detail modal, Reporting Line depth selector |
| **Cat 5 — Data Integrity, Charts & Pagination** | Exact API query params, Approval Center queue pagination, My Requests filter pills, Approval Workload 25/page server pagination, PDF & Excel export endpoints |
| **Cat 6 — Resilience & Loading States** | Loading indicators while manifest/widgets load, HTTP 500 widget/report failures, network abort resilience |
| **Cat 7 — RBAC & Security** | Unauthenticated redirect to `/auth/sign-in`, `view: false` Access Denied, limited permissions (hiding `Apply leave`/`Regularize`, `DisbursementBand`, or `View PDF`/`Download Excel`), Mid-session HTTP 401 |
| **Cat 8 — Responsive & Hygiene** | Zero horizontal overflow across Mobile (`360px`) / Tablet (`1024px`) / Laptop (`12"`–`16"`) / Desktop (`FHD`–`4K`), Hard Reload & Browser Back, zero critical console errors |
