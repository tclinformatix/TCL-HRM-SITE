# Core HR — Official UI Automation Frontend Automation Checklist

**Module:** Core HR (`/core-hr/generate-documents`)
**Sub-Modules (1):** `01_generate_documents`
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Execution Mode:** 100% Mocked Network (Zero Backend / DB Dependency)

| Checklist Category | Automated Verification Scope |
| --- | --- |
| **Cat 1 — Page Load & Core Workflows** | Template card gallery, Step 1 (`Existing Employees` / `New Employee`), single & bulk DOCX/ZIP generation + download |
| **Cat 2 — UI Layout & Empty States** | `Document Templates` heading, `All Document Templates` card header, Salary Structure `৳` info card, clean empty states |
| **Cat 3 — Search & Cascading Filters** | Template search (`Search templates...`), Existing Employee search + Company -> Location -> Department cascade, Select All / Deselect All |
| **Cat 4 — Modals, Validation & State** | 10 mandatory `*` vs 9 optional fields, `hiring_date > joining_date` guard, negative numeric guard, modal dismiss (Cancel/Esc/`x`), double-submit protection |
| **Cat 5 — Data Integrity & API Contracts** | Exact payload verification on `create_for_existing_employee/`, `create_for_new_employee/`, `download-appointment-docx/` (`Content-Disposition` + bulk headers) |
| **Cat 6 — Resilience & Loading States** | Pending loading spinner, HTTP 500 fetch, HTTP 400/500 generation/download error handling, network abort |
| **Cat 7 — RBAC & Security** | Unauthenticated redirect to `/auth/sign-in`, `view: false` Access Denied, `view: true` + `export: false` Read-Only blocks generation, Mid-session HTTP 401 |
| **Cat 8 — Responsive & Hygiene** | Zero horizontal overflow across Mobile (`360px`) / Tablet (`1024px`) / Laptop (`12"`–`16"`) / Desktop (`FHD`–`4K`), XSS/Bengali search safety, zero critical console errors |
