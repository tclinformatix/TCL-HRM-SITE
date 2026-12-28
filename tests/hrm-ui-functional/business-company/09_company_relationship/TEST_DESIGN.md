# Business & Company — 09 Company Relationship: Manual & Automation Test Design

**Module:** Business & Company → Company Relationship (`/business-company/company-relationship`)
**API Base:** `/api/business_company/company-relationship/`
**RBAC Feature Key:** `company-relationship` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`)
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Total Automated Tests:** 22 (`TC-CR-001` through `TC-CR-010` + `TC-CR-V3-001` through `TC-CR-V3-012`)

---

## 1. Dual-Architecture Parity Matrix

| Capability | Old Stable (`:3000`) | New `@/core` (`:3001`) |
| --- | --- | --- |
| Page Heading | `Company Relationships Management` | `Company Relationships` |
| Table Card Title | `Inter-Company Relationships` | `Inter-Company Relationships` |
| Table Columns (6) | `From Company (Source)`, `Relationship Type`, `To Company (Target)`, `Ownership %`, `Effective Period`, `Status` | Identical |
| Filters | `Company *`, `Relationship Type`, `Validity Status` | `Company *`, `Relationship Type`, `Status` |
| View Switcher | `Table` / `Table View` & `Hierarchy Tree` (`GET /hierarchy/{id}/`) | `Table` & `Hierarchy Tree` (`GET /hierarchy/{id}/`) |
| Toolbar Create Button | `Create Relationship` | `Create Company Relationship` |
| Post-Create Behavior | Redirects to `/business-company/company-relationship/801` | Closes modal & refetches list |
| Row Actions | `View Details`, `Edit`, `Record Audit History` | Identical |
| Details Page Actions | `Edit`, `Record Audit History`, `Delete` | Identical |

---

## 2. Test Case Inventory (Checklist Categories 1–8)

| ID | Checklist Cat | Title |
| --- | --- | --- |
| `TC-CR-001` | Cat 1 & 2 | Page heading, Filters minimized by default, initial `/utils/` & `/fetch-all/` APIs |
| `TC-CR-002` | Cat 3 | Company `*`, Relationship Type & Status filters send exact params; Reset & collapsed chip `(x)` clear |
| `TC-CR-003` | Cat 1 & 4 | Feature Audit History modal opens, hits `GET /model-history/`, Search/Reset & closes |
| `TC-CR-004` | Cat 1 & 4 | Create modal mandatory `*` vs optional fields, Connection Visualizer banner, keyboard access & dismiss |
| `TC-CR-005` | Cat 1 & 4 | Create Company Relationship submits valid `POST /create/` payload (handles Old redirect & New list refresh) |
| `TC-CR-006` | Cat 5 | Table displays all 6 columns, Search API (`search=`), Page 2 pagination & Rows-per-page `50` |
| `TC-CR-007` | Cat 1 & 5 | View Mode toggle (`Hierarchy Tree` -> `GET /hierarchy/1/` -> `Table`) switches views cleanly |
| `TC-CR-008` | Cat 1, 2 & 5 | Row click opens Details (`/801`), renders Source/Target/Ownership specs, Back returns to list |
| `TC-CR-009` | Cat 1 & 4 | Details Actions -> Edit (`PATCH /801/update/`), Record Audit History (`GET /801/history/`), Delete Cancel + Confirm (`DELETE /801/delete/`) |
| `TC-CR-010` | Cat 4 & 6 | Business Rules — Self-relationship (`from === to`) warning/guard, Ownership `> 100%` & `end_date < start_date` blocked client-side |
| `TC-CR-V3-001` | Cat 2 & 6 | Empty state renders cleanly without crashing |
| `TC-CR-V3-002` | Cat 6 | HTTP 500 fetch, HTTP 400 create/update, HTTP 500 delete, and network abort stay crash-free |
| `TC-CR-V3-003` | Cat 6 | Loading spinners appear during pending fetch & clear cleanly once resolved |
| `TC-CR-V3-004` | Cat 7 | Unauthenticated user redirected to `/auth/sign-in` |
| `TC-CR-V3-005` | Cat 7 | Authenticated user with `view: false` sees Access Denied & zero records |
| `TC-CR-V3-006` | Cat 7 | Read-only user (`view: true` only) sees list/details while Create, Feature Audit History, Edit & Delete are hidden |
| `TC-CR-V3-007` | Cat 2 | Table card header strictly displays `Inter-Company Relationships` and exactly 1 visible table |
| `TC-CR-V3-008` | Cat 4 | Create modal preserves entered values on HTTP 400 & double-submit lock prevents duplicate `POST /create/` |
| `TC-CR-V3-009` | Cat 3 & 4 | Filter resets Page 2 -> Page 1, Hard Reload preserves list, Browser Back returns cleanly from Details |
| `TC-CR-V3-010` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow |
| `TC-CR-V3-011` | Cat 8 | Responsive Matrix — Laptop (`12"`–`16"`) & Desktop (`FHD`–`4K`) zero horizontal overflow |
| `TC-CR-V3-012` | Cat 4, 6, 7 & 8 | Invalid ID `/999999` (404), Mid-session 401, XSS/Bengali search safety, and zero critical console errors |
