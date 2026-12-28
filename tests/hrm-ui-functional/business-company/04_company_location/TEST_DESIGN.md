# Business & Company — 04 Company Location: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Company Location (`04_company_location`) |
| **Frontend Route** | `/business-company/company-location` & `/business-company/company-location/[id]` |
| **Feature Permission Key** | `company-location` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`) |
| **Backend API Prefix** | `/api/business_company/company-location/` |
| **Spec File** | [company_location.spec.js](company_location.spec.js) |

---

## Test Case Summary Matrix (22 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-LOC-001` | Page displays "Company Location Management"/"Company Locations" heading, Filters starts minimized, hits utils & fetch-all APIs | 1 & 2 | P1 |
| `TC-LOC-002` | Company switch & Location Type filter send exact query params (`company_id`, `location_type`); collapsed chip `(x)` clears cleanly | 3 | P1 |
| `TC-LOC-003` | Feature Audit History modal opens, hits `GET /company-location/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-LOC-004` | Create Company Location 2-tab modal verifies mandatory (`*`) vs optional fields, empty block, keyboard focus & dismiss | 1 & 4 | P1 |
| `TC-LOC-005` | Create Company Location fills both tabs, submits `POST /company-location/create/` and redirects to Details (`/301`) | 1 & 4 | P1 |
| `TC-LOC-006` | Table renders single table, "Company Locations" title, 7 ordered columns, Search API, Page 2, Rows-per-page 50 | 2 & 5 | P1 |
| `TC-LOC-007` | Clicking a location row opens Details (`/301`), hits `GET /301/details/`, displays location info & Back returns to list | 1, 2 & 5 | P1 |
| `TC-LOC-008` | Details page Actions -> Edit saves `PATCH /301/update/`, Record Audit History (`GET /301/history/`), and Delete (Cancel + Confirm) | 1 & 4 | P1 |
| `TC-LOC-V3-001` | Empty Location list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-LOC-V3-002` | HTTP 500 on fetch, HTTP 400 on create, and network abort stay crash-free | 6 | P1 |
| `TC-LOC-V3-003` | Loading spinners appear cleanly while list fetch is pending and clear once resolved | 6 | P2 |
| `TC-LOC-V3-004` | Unauthenticated user accessing `/business-company/company-location` redirects to `/auth/sign-in` | 7 | P1 |
| `TC-LOC-V3-005` | Authenticated user with `company-location: view=false` sees Access Denied | 7 | P1 |
| `TC-LOC-V3-006` | Read-only user (`view=true` only) sees list while Create, Audit, Edit, and Delete are hidden | 7 | P1 |
| `TC-LOC-V3-007` | Create modal preserves typed Location Name on HTTP 400 and double-submit lock prevents duplicate POST | 4 | P1 |
| `TC-LOC-V3-008` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | 3 & 4 | P2 |
| `TC-LOC-V3-009` | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow | 8 | P1 |
| `TC-LOC-V3-010` | Responsive Matrix — `12"` to `16"` Laptops zero horizontal overflow | 8 | P2 |
| `TC-LOC-V3-011` | Responsive Matrix — `24" FHD`, `27" 2K`, `34" Ultrawide`, `32" 4K` Monitors zero horizontal overflow | 8 | P2 |
| `TC-LOC-V3-012` | Zero critical console or runtime page errors across Company Location flows | 8 | P1 |
| `TC-LOC-V3-013` | Invalid Location ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully | 6 & 7 | P2 |
| `TC-LOC-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely | 4 & 6 | P1 |
