# Business & Company — 06 Company Department: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Company Department (`06_company_department`) |
| **Frontend Route** | `/business-company/company-department` & `/business-company/company-department/[id]` |
| **Feature Permission Key** | `company-department` (`view`, `create`, `update`, `delete`, `assign`, `audit-view`, `audit-view-model`) |
| **Backend API Prefix** | `/api/business_company/company-department/` |
| **Spec File** | [company_department.spec.js](company_department.spec.js) |

---

## Test Case Summary Matrix (22 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-DEP-001` | Page displays "Company Department Management"/"Company Departments" heading, Filters starts minimized, hits utils & fetch-all | 1 & 2 | P1 |
| `TC-DEP-002` | Location, Department Type & Company filters send exact query params; collapsed chip `(x)` clears cleanly | 3 | P1 |
| `TC-DEP-003` | Feature Audit History modal opens, hits `GET /company-department/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-DEP-004` | Create Company Department modal verifies mandatory (`*`) vs optional fields, empty block, keyboard focus & dismiss | 1 & 4 | P1 |
| `TC-DEP-005` | Create Company Department selects Department Type M2M, submits `POST /create/`, and redirects to Details (`/501`) | 1 & 4 | P1 |
| `TC-DEP-006` | Table renders single table, "Company Departments" title, 7 ordered columns, Search API, Page 2, Rows-per-page 50 | 2 & 5 | P1 |
| `TC-DEP-007` | Clicking a department row opens Details (`/501`), hits `GET /501/details/`, renders details & Back returns to list | 1, 2 & 5 | P1 |
| `TC-DEP-008` | Details page Actions -> Edit saves `PATCH /501/update/`, Record Audit History, and Delete (Cancel + Confirm) | 1 & 4 | P1 |
| `TC-DEP-V3-001` | Empty Department list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-DEP-V3-002` | HTTP 500 on fetch and network abort stay crash-free | 6 | P1 |
| `TC-DEP-V3-003` | Loading spinners appear cleanly while list fetch is pending | 6 | P2 |
| `TC-DEP-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | 7 | P1 |
| `TC-DEP-V3-005` | User with `company-department: view=false` sees Access Denied | 7 | P1 |
| `TC-DEP-V3-006` | Read-only user sees list while Create, Bulk Create, Audit, Edit, and Delete are hidden | 7 | P1 |
| `TC-DEP-V3-007` | Create modal preserves typed Department Name on HTTP 400 and double-submit lock prevents duplicate POST | 4 | P1 |
| `TC-DEP-V3-008` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | 3 & 4 | P2 |
| `TC-DEP-V3-009` | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow | 8 | P1 |
| `TC-DEP-V3-010` | Responsive Matrix — `12"` to `16"` Laptops zero horizontal overflow | 8 | P2 |
| `TC-DEP-V3-011` | Responsive Matrix — `24" FHD` to `32" 4K` Monitors zero horizontal overflow | 8 | P2 |
| `TC-DEP-V3-012` | Zero critical console or runtime errors across Company Department flows | 8 | P1 |
| `TC-DEP-V3-013` | Invalid Department ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully | 6 & 7 | P2 |
| `TC-DEP-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely | 4 & 6 | P1 |
