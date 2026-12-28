# Business & Company — 07 Designation: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Designation (`07_designation`) |
| **Frontend Route** | `/business-company/designation` & `/business-company/designation/[id]` |
| **Feature Permission Key** | `designation` (`view`, `create`, `update`, `delete`, `assign`, `audit-view`, `audit-view-model`) |
| **Backend API Prefix** | `/api/business_company/company-designation/` |
| **Spec File** | [designation.spec.js](designation.spec.js) |

---

## Test Case Summary Matrix (22 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-DSG-001` | Page displays "Company Designation Management"/"Designations" heading, Filters starts minimized, hits utils & fetch-all (`?paginated=true`) | 1 & 2 | P1 |
| `TC-DSG-002` | Management Role, Executive Role & Company filters send exact query params; collapsed chip `(x)` clears cleanly | 3 | P1 |
| `TC-DSG-003` | Feature Audit History modal opens, hits `GET /company-designation/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-DSG-004` | Create Designation modal verifies mandatory (`*`) vs optional labels, empty block, keyboard focus & dismiss | 1 & 4 | P1 |
| `TC-DSG-005` | Create Designation fills Title, Weight & Management switch, submits `POST /create/` (201) and redirects to Details (`/601`) | 1 & 4 | P1 |
| `TC-DSG-006` | Table renders single table, "Company Designations" title, 7 ordered columns, Search API, Page 2, Rows-per-page 50 | 2 & 5 | P1 |
| `TC-DSG-007` | Clicking a designation row opens Details (`/601`), hits `GET /601/details/`, and renders details cleanly | 1, 2 & 5 | P1 |
| `TC-DSG-008` | Details page Actions -> Edit saves `PATCH /601/update/`, Record Audit History, and Delete (Cancel + Confirm `DELETE /601/delete/`) | 1 & 4 | P1 |
| `TC-DSG-V3-001` | Empty Designation list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-DSG-V3-002` | HTTP 500 on fetch and network abort stay crash-free | 6 | P1 |
| `TC-DSG-V3-003` | Loading spinners appear cleanly while list fetch is pending | 6 | P2 |
| `TC-DSG-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | 7 | P1 |
| `TC-DSG-V3-005` | User with `designation: view=false` sees Access Denied | 7 | P1 |
| `TC-DSG-V3-006` | Read-only user sees designations while Create, Bulk Create, Audit, Edit, and Delete are hidden | 7 | P1 |
| `TC-DSG-V3-007` | Create modal preserves typed Title on HTTP 400 and double-submit lock prevents duplicate POST | 4 | P1 |
| `TC-DSG-V3-008` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | 3 & 4 | P2 |
| `TC-DSG-V3-009` | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow | 8 | P1 |
| `TC-DSG-V3-010` | Responsive Matrix — `12"` to `16"` Laptops zero horizontal overflow | 8 | P2 |
| `TC-DSG-V3-011` | Responsive Matrix — `24" FHD` to `32" 4K` Monitors zero horizontal overflow | 8 | P2 |
| `TC-DSG-V3-012` | Zero critical console or runtime errors across Designation flows | 8 | P1 |
| `TC-DSG-V3-013` | Invalid Designation ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully | 6 & 7 | P2 |
| `TC-DSG-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely | 4 & 6 | P1 |
