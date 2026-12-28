# Business & Company — 02 Company Group: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Company Group (`02_company_group`) |
| **Frontend Route** | `/business-company/company-group` & `/business-company/company-group/[id]` |
| **Feature Permission Key** | `company-group` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`) |
| **Backend API Prefix** | `/api/business_company/company-group/` *(Note: singular `/<id>/detail/`)* |
| **Architecture Scope** | Dual-Architecture — Old Stable (`:3000`) & New `@/core` (`:3001`) |
| **Spec File** | [company_group.spec.js](company_group.spec.js) |

---

## Test Case Summary Matrix (22 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-CG-001` | Page displays "Company Groups" heading, omits filter panel, and hits initial `fetch-all` API | 1 & 2 | P1 |
| `TC-CG-002` | Feature Audit History modal opens, hits `GET /company-group/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-CG-003` | Create Company Group modal verifies mandatory (`*`) vs optional labels, URL validation, keyboard focus & Esc/Cancel dismiss | 1 & 4 | P1 |
| `TC-CG-004` | Create Company Group submits `POST /company-group/create/` and redirects to Details (`/201`) | 1 & 4 | P1 |
| `TC-CG-005` | Table renders single visible table, "Company Group List" title, 4 columns, external Website link, Search API, Page 2, Rows 50 | 2 & 5 | P1 |
| `TC-CG-006` | Clicking row navigates to Details (`/201`), hits singular `GET /201/detail/`, renders group info & Back returns to list | 1, 2 & 5 | P1 |
| `TC-CG-007` | Details page Actions -> Edit saves `PATCH /201/update/`, Record Audit History (`GET /201/history/`), and Delete (Cancel + Confirm `DELETE /201/delete/`) | 1 & 4 | P1 |
| `TC-CG-008` | Row Actions -> Record Audit History & Delete (Cancel + Confirm) from list table work cleanly | 1, 4 & 5 | P1 |
| `TC-CG-V3-001` | Empty Company Group list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-CG-V3-002` | HTTP 500 on fetch/delete, HTTP 400 on create/edit, and network abort stay crash-free | 6 | P1 |
| `TC-CG-V3-003` | Loading spinners appear cleanly while list and detail API calls are pending and clear once resolved | 6 | P2 |
| `TC-CG-V3-004` | Unauthenticated user accessing `/business-company/company-group` redirects to `/auth/sign-in` | 7 | P1 |
| `TC-CG-V3-005` | Authenticated user with `company-group: view=false` sees Access Denied | 7 | P1 |
| `TC-CG-V3-006` | Read-only user (`view=true` only) sees list & details while Create, Feature Audit History, Edit, and Delete are hidden | 7 | P1 |
| `TC-CG-V3-007` | Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST | 4 | P1 |
| `TC-CG-V3-008` | Hard Reload preserves list & Details page, and Browser Back returns cleanly from Details | 3 & 4 | P2 |
| `TC-CG-V3-009` | Responsive Matrix — Mobile & Tablet viewports (`360px` to `1024px`) have zero horizontal overflow | 8 | P1 |
| `TC-CG-V3-010` | Responsive Matrix — `12"` to `16"` Laptop screens have zero horizontal overflow | 8 | P2 |
| `TC-CG-V3-011` | Responsive Matrix — `24" FHD`, `27" 2K`, `34" Ultrawide`, `32" 4K` Monitors have zero horizontal overflow | 8 | P2 |
| `TC-CG-V3-012` | Zero critical console or runtime page errors across Company Group list, modals, and details flows | 8 | P1 |
| `TC-CG-V3-013` | Invalid Company Group ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully | 6 & 7 | P2 |
| `TC-CG-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely with zero script injection | 4 & 6 | P1 |
