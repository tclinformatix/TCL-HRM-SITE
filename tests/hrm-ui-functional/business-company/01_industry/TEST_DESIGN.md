# Business & Company — 01 Industry: Manual & Automation Test Design

| Attribute | Value |
| :--- | :--- |
| **Module / Sub-Module** | Business & Company → Industry (`01_industry`) |
| **Frontend Route** | `/business-company/industry` |
| **Feature Permission Key** | `industry` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`) |
| **Backend API Prefix** | `/api/business_company/industry/` |
| **Architecture Scope** | Dual-Architecture — Old Stable (`:3000`) & New `@/core` (`:3001`) |
| **Spec File** | [industry.spec.js](industry.spec.js) |

---

## Test Case Summary Matrix (22 UI Automation Tests)

| Test ID | Title | Checklist Cat | Priority |
| :--- | :--- | :---: | :---: |
| `TC-IND-001` | Page displays "Industry Management" heading, Filters starts minimized, hits utils & fetch-all APIs | 1 & 2 | P1 |
| `TC-IND-002` | Industry Type filter sends exact `industry_type` query param; Reset & collapsed chip `(x)` clear cleanly | 3 | P1 |
| `TC-IND-003` | Feature Audit History modal opens, hits `GET /industry/model-history/`, exercises Search & Reset | 1 & 4 | P1 |
| `TC-IND-004` | Create Industry modal checks mandatory (`*`) vs optional labels, keyboard focus, empty/whitespace block & Esc/Cancel dismiss | 1 & 4 | P1 |
| `TC-IND-005` | Create Industry submits exact `POST /industry/create/` payload (`name`, `industry_type`, `description`) and refreshes list | 1 & 4 | P1 |
| `TC-IND-006` | Table renders single visible table, card title ("Industry List"), ordered columns, Search API, Page 2, and Rows-per-page 50 | 2 & 5 | P1 |
| `TC-IND-007` | Row Actions -> Edit opens pre-filled Edit Industry modal and submits `PATCH /industry/101/update/` | 1, 4 & 5 | P1 |
| `TC-IND-008` | Row Actions -> Record Audit History (`GET /101/history/`) and Delete (Cancel aborts, Confirm hits `DELETE /101/delete/`) | 1, 4 & 5 | P1 |
| `TC-IND-V3-001` | Empty Industry list renders clean empty-state without crashing | 2 & 6 | P2 |
| `TC-IND-V3-002` | HTTP 500 on fetch/delete, HTTP 400 on create/edit, and network abort stay crash-free | 6 | P1 |
| `TC-IND-V3-003` | Loading spinners appear cleanly while list fetch is pending and clear once resolved | 6 | P2 |
| `TC-IND-V3-004` | Unauthenticated user accessing `/business-company/industry` redirects to `/auth/sign-in` | 7 | P1 |
| `TC-IND-V3-005` | Authenticated user with `industry: view=false` sees Access Denied and zero data rows | 7 | P1 |
| `TC-IND-V3-006` | Read-only user (`view=true` only) sees Industry list while Create, Feature Audit History, Edit, and Delete are hidden | 7 | P1 |
| `TC-IND-V3-007` | Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST on slow submit | 4 | P1 |
| `TC-IND-V3-008` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Edit→Create has zero stale state | 3 & 4 | P2 |
| `TC-IND-V3-009` | Responsive Matrix — Mobile & Tablet viewports (`360px` to `1024px`) have zero horizontal overflow | 8 | P1 |
| `TC-IND-V3-010` | Responsive Matrix — `12"`, `13"`, `14"`, `15"`, and `16"` Laptop screens have zero horizontal overflow | 8 | P2 |
| `TC-IND-V3-011` | Responsive Matrix — `24" FHD`, `27" 2K`, `34" Ultrawide`, and `32" 4K` Desktop Monitors have zero horizontal overflow | 8 | P2 |
| `TC-IND-V3-012` | Zero critical console or runtime page errors across Industry list, filters, modals, and mutations | 8 | P1 |
| `TC-IND-V3-013` | Mid-session HTTP 401 expiry degrades gracefully without crashing | 6 & 7 | P2 |
| `TC-IND-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely with zero script injection | 4 & 6 | P1 |
