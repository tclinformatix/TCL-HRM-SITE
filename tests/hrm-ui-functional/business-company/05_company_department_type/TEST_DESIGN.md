# Business & Company — 05 Company Department Type: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Company Department Type (`05_company_department_type`) |
| **Frontend Route** | `/business-company/company-department-type` |
| **Feature Permission Key** | `company-department-type` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`) |
| **Backend API Prefix** | `/api/business_company/company-department-type/` |
| **Spec File** | [company_department_type.spec.js](company_department_type.spec.js) |

---

## Test Case Summary Matrix (21 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-DT-001` | Page displays "Department Type Management"/"Department Types" heading and hits utils & fetch-all APIs | 1 & 2 | P1 |
| `TC-DT-002` | Company switch sends `company_id=2` and loads Company 2 Department Types cleanly | 3 | P1 |
| `TC-DT-003` | Feature Audit History modal opens, hits `GET /company-department-type/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-DT-004` | Create Department Type modal verifies mandatory (`*`) vs optional labels, empty/whitespace block & dismiss | 1 & 4 | P1 |
| `TC-DT-005` | Create Department Type submits exact `POST /create/` payload (`company`, `department_type`, `description`) and refreshes list | 1 & 4 | P1 |
| `TC-DT-006` | Table renders single table, "Department Types" title, 3 ordered columns, Search API, Page 2, Rows-per-page 50 | 2 & 5 | P1 |
| `TC-DT-007` | Row Actions -> Edit opens pre-filled Edit modal and submits `PATCH /401/update/` | 1, 4 & 5 | P1 |
| `TC-DT-008` | Row Actions -> Record Audit History (`GET /401/history/`) and Delete (Cancel + Confirm `DELETE /401/delete/`) | 1, 4 & 5 | P1 |
| `TC-DT-V3-001` | Empty Department Type list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-DT-V3-002` | HTTP 500 on fetch and network abort stay crash-free | 6 | P1 |
| `TC-DT-V3-003` | Loading spinners appear cleanly while list fetch is pending | 6 | P2 |
| `TC-DT-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | 7 | P1 |
| `TC-DT-V3-005` | User with `company-department-type: view=false` sees Access Denied | 7 | P1 |
| `TC-DT-V3-006` | Read-only user sees list while Create, Audit, Edit, and Delete are hidden | 7 | P1 |
| `TC-DT-V3-007` | Create modal preserves typed value on HTTP 400 and double-submit lock prevents duplicate POST | 4 | P1 |
| `TC-DT-V3-008` | Edit→Create has zero stale state and Hard Reload preserves list | 3 & 4 | P2 |
| `TC-DT-V3-009` | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow | 8 | P1 |
| `TC-DT-V3-010` | Responsive Matrix — `12"` to `16"` Laptops zero horizontal overflow | 8 | P2 |
| `TC-DT-V3-011` | Responsive Matrix — `24" FHD` to `32" 4K` Monitors zero horizontal overflow | 8 | P2 |
| `TC-DT-V3-012` | Zero critical console or runtime errors across Department Type flows | 8 | P1 |
| `TC-DT-V3-013` | Mid-session HTTP 401 expiry & XSS/Unicode search safety | 4, 6 & 7 | P1 |
