# Business & Company — 03 Company: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Company (`03_company`) |
| **Frontend Route** | `/business-company/company` & `/business-company/company/[id]` |
| **Feature Permission Key** | `company` (`view`, `create`, `update`, `audit-view`, `audit-view-model`) *(no `delete`)* |
| **Backend API Prefix** | `/api/business_company/company/` |
| **Architecture Scope** | Dual-Architecture — Old Stable (`:3000`) & New `@/core` (`:3001`) |
| **Spec File** | [company.spec.js](company.spec.js) |

---

## Test Case Summary Matrix (22 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-CMP-001` | Page displays "Company Management" heading, Filters starts minimized, hits utils & fetch-all APIs | 1 & 2 | P1 |
| `TC-CMP-002` | Company Type & Status filters send exact query params; Reset & collapsed chip `(x)` clear cleanly | 3 | P1 |
| `TC-CMP-003` | Feature Audit History modal opens, hits `GET /company/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-CMP-004` | Create Company 4-tab modal checks mandatory (`*`) vs optional labels, switches across all 4 tabs, blocks empty submit & dismisses cleanly | 1 & 4 | P1 |
| `TC-CMP-005` | Create Company submits `POST /company/create/` and redirects to Details (`/1`) | 1 & 4 | P1 |
| `TC-CMP-006` | Table renders single table, card title ("Company List"/"Registered Companies"), 6 ordered columns, Search API, Page 2, Rows 50 | 2 & 5 | P1 |
| `TC-CMP-007` | Clicking a company row opens Details (`/1`), hits `GET /1/details/`, renders company profile & Back returns to list | 1, 2 & 5 | P1 |
| `TC-CMP-008` | Details page Actions -> Edit saves `PATCH /1/update/` and Record Audit History hits `GET /1/history/` (zero Delete button) | 1 & 4 | P1 |
| `TC-CMP-V3-001` | Empty Company list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-CMP-V3-002` | HTTP 500 on fetch, HTTP 400 on create/edit, and network abort stay crash-free | 6 | P1 |
| `TC-CMP-V3-003` | Loading spinners appear cleanly while list and details API calls are pending | 6 | P2 |
| `TC-CMP-V3-004` | Unauthenticated user accessing `/business-company/company` redirects to `/auth/sign-in` | 7 | P1 |
| `TC-CMP-V3-005` | Authenticated user with `company: view=false` sees Access Denied | 7 | P1 |
| `TC-CMP-V3-006` | Read-only user (`view=true` only) sees list & details while Create, Feature Audit History, and Edit are hidden | 7 | P1 |
| `TC-CMP-V3-007` | Create modal preserves typed Company Name on HTTP 400 and double-submit lock prevents duplicate POST | 4 | P1 |
| `TC-CMP-V3-008` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | 3 & 4 | P2 |
| `TC-CMP-V3-009` | Responsive Matrix — Mobile & Tablet viewports (`360px` to `1024px`) have zero horizontal overflow | 8 | P1 |
| `TC-CMP-V3-010` | Responsive Matrix — `12"` to `16"` Laptop screens have zero horizontal overflow | 8 | P2 |
| `TC-CMP-V3-011` | Responsive Matrix — `24" FHD`, `27" 2K`, `34" Ultrawide`, `32" 4K` Monitors have zero horizontal overflow | 8 | P2 |
| `TC-CMP-V3-012` | Zero critical console or runtime page errors across Company list, 4-tab modal, and details flows | 8 | P1 |
| `TC-CMP-V3-013` | Invalid Company ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully | 6 & 7 | P2 |
| `TC-CMP-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely with zero script injection | 4 & 6 | P1 |
