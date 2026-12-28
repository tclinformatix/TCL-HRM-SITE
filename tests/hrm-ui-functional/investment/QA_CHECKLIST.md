# Investment Management — Official UI Automation Frontend Automation Checklist

**Module:** Investment Management (`/investment/*`)
**Sub-Modules (2):**
1. `01_employee_investment_management` — Employee Investment Management (`/investment/employee-investment-management` + `[id]`)
2. `02_my_investment_requests` — My Investment Requests (`/investment/my-investment-requests` + `[id]`)

**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Execution Mode:** 100% Mocked Network (Zero Backend / DB Dependency)

| Checklist Category | Automated Verification Scope |
| --- | --- |
| **Cat 1 — Core CRUD & Workflow** | Multipart Create & Edit (`investment_document`), Submit (`POST /{id}/submit/`), Cancel (`PATCH /{id}/cancel/`), Signatory workflow card, Audit History |
| **Cat 2 — UI Layout & Empty States** | Exact page headings, 7-col HR / 6-col Self-Service tables, KPI stat cards on Details, clean empty states |
| **Cat 3 — Filters, Search & Pagination** | Company `*`, Employee, Fiscal Year, Investment Type, Declaration Status, collapsed chip `(x)` & Reset |
| **Cat 4 — Modals, Validation & State** | Mandatory `*` vs optional fields, `investment_amount > 0`, `investment_date` fiscal year & future bounds, `maturity_date > investment_date`, modal dismiss & double-submit lock |
| **Cat 5 — Data Integrity & API Contracts** | Exact columns, Search API, Page 2 & Rows-per-page `50`, Multipart payload verification |
| **Cat 6 — Resilience & Loading States** | Loading spinners, HTTP 500 fetch, HTTP 400 create/update, Invalid ID `/999999` (404), network abort |
| **Cat 7 — RBAC & Security** | Unauthenticated redirect to `/auth/sign-in`, `view: false` Access Denied, Read-only user hides Create/Submit/Cancel, Mid-session HTTP 401 |
| **Cat 8 — Responsive & Hygiene** | Zero horizontal overflow (`360px` to `4K`), XSS/Bengali search safety, Hard Reload & Browser Back, zero critical console errors |
