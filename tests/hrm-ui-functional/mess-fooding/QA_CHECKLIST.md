# Mess Fooding — Official UI Automation Frontend Automation Checklist

**Module:** Mess Fooding (`/mess-fooding/mess-fooding-config`, `/mess-fooding/mess-fooding-management`)
**Sub-Modules (2 Top-Level + 2 Embedded Details Tabs):**
1. `01_mess_fooding_config` — Mess Fooding Config (`/mess-fooding/mess-fooding-config`)
2. `02_mess_fooding_management` — Mess Fooding Management (`/mess-fooding/mess-fooding-management` + `[id]` details with **Collection Records** & **Disbursements** tabs)

**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Execution Mode:** 100% Mocked Network (Zero Backend / DB Dependency)

| Checklist Category | Automated Verification Scope |
| --- | --- |
| **Cat 1 — Core CRUD & Workflow** | Config CRUD (`list/`, `create/`, `update/`, `delete/`); Header CRUD + Submit/Finalize + Bulk Submit/Finalize + Export PDF; Collection Records & Disbursements tab CRUD |
| **Cat 2 — UI Layout & Empty States** | Headings, Table titles, Footer Totals row on pay-period filter, Details KPI summary cards, clean empty states |
| **Cat 3 — Filters, Search & Pagination** | Company `*`, Location, Mess Fooding Location, Pay Period, Status (`DRAFT`/`SUBMITTED`/`FINALIZED`/`COLLECTED`), collapsed chip `(x)` & Reset |
| **Cat 4 — Modals, Validation & State** | Mandatory `*` fields, pay-period date bounds, amount `> 0` / `>= 0` guards, modal dismiss (Cancel/Esc/`x`), double-submit lock |
| **Cat 5 — Data Integrity & Exports** | Exact columns, Search API, Page 2 & Rows-per-page `50`, Bulk Submit/Finalize payloads, PDF & Excel export endpoints |
| **Cat 6 — Resilience & Loading States** | Pending loading spinners, HTTP 500 fetch/delete, HTTP 400 create/update, network abort |
| **Cat 7 — RBAC & Security** | Unauthenticated redirect to `/auth/sign-in`, `view: false` Access Denied, Read-only user hides Create/Edit/Delete/Submit/Finalize/Export, Mid-session HTTP 401 |
| **Cat 8 — Responsive & Hygiene** | Zero horizontal overflow (`360px` to `4K`), XSS/Bengali search safety, Hard Reload & Browser Back, zero critical console errors |
