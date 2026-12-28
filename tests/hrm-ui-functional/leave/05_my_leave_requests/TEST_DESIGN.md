# My Leave Requests — Complete Manual & Automation Test Design

**Module:** Leave Management -> My Leave Requests
**Routes:**
- List / Tabs View: `/leave-management/my-leave-requests` (`?tab=requests|balance`, `?action=apply`)
- Details View: `/leave-management/my-leave-requests/[id]`
**Permission Feature Slug:** `my-leave-requests` (`view`, `create`, `update`, `cancel`, `export`, `audit-view`, `audit-view-model`)
**Automation Spec:** `tests/hrm-ui-functional/leave/05_my_leave_requests/my_leave_requests.spec.js` (**33 Automated Tests**)

---

## 1. Architecture & API Contract Surface (10 Endpoints)

- `GET /utils/`, `GET /fetch/`, `POST /create/`, `GET /{id}/detail/`, `PATCH /{id}/update/`, `PATCH /{id}/cancel/`
- `GET /leave-policy-breakdown/`, `GET /leave-request-preview/`, `GET /leave-balance/`, `GET /{id}/export/`

---

## 2. Complete Test Matrix (33 Tests)

### Part 1 — Feature & API Contract Suite (`TC-MLR-001` to `TC-MLR-017`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-MLR-001` | Page displays "My Leave Requests" heading, 2 tabs ("My Requests" & "Leave Balance"), minimized Filters default, and hits initial APIs | Cat 1 & 2 |
| `TC-MLR-002` | Company (*) filter pre-selects user company, supports search, and switching Company hits `GET /fetch/?company_id=2` | Cat 1 & 3 |
| `TC-MLR-003` | Leave Policy, Status, Start Date, and End Date filters pass exact params; Reset, chip (x), and Company cascade reset work | Cat 3 |
| `TC-MLR-004` | Leave Balance tab loads `GET /leave-balance/`, renders 4 KPI cards, policy cards, 10-col Matrix, Refresh, and empty state | Cat 1, 2 & 5 |
| `TC-MLR-005` | Deep-link `?action=apply` auto-opens "Apply for Leave" modal and cleans `action` param from URL | Cat 2 & 4 |
| `TC-MLR-006` | Apply for Leave loads breakdown, toggles Policy Terms, blocks 0-usable policy, dismisses cleanly, and submits `POST /create/` -> Details | Cat 1 & 4 |
| `TC-MLR-007` | Apply for Leave blocks submission when `leave-request-preview` returns `can_submit=false` | Cat 4 |
| `TC-MLR-008` | My Requests table renders 7 columns, search placeholder, Search API, Page 2, Rows-per-page 50, and Row Actions (View & Export PDF) | Cat 5 |
| `TC-MLR-009` | Clicking row opens Details (`/801`) with 4 KPI tiles, Specifications, Reason, Policy Terms, and Supporting Documents (1) | Cat 1, 2 & 5 |
| `TC-MLR-010` | Details image attachment opens lightbox preview modal with Download Original link and closes via Esc | Cat 4 |
| `TC-MLR-011` | Details Signatory Approvals opens multi-layer flow modal and closes cleanly | Cat 4 |
| `TC-MLR-012` | Details Actions -> Edit opens pre-filled Edit Leave Request modal (with `leave_request_id=801` preview) and submits `PATCH /801/update/` | Cat 1 & 4 |
| `TC-MLR-013` | Details Actions -> Cancel Request (`PATCH /801/cancel/`) and Export PDF (`GET /801/export/`) work cleanly | Cat 1 & 4 |
| `TC-MLR-014` | Completed Details (`/802`) without terms/docs hides optional cards & Signatory Approvals, and Back returns to list | Cat 2 & 5 |
| `TC-MLR-015` | Backdated Leave Policy Lock (`allow_previous_date: false`) disables past dates in calendar and blocks backdated submission | Cat 4 |
| `TC-MLR-016` | Supporting Document File Upload (`FormData` / `multipart`) attaches PDF & PNG, removes one, submits multipart `POST /create/` and `PATCH /update/` | Cat 1 & 4 |
| `TC-MLR-017` | Cross-Year Leave Split Preview (`spans_multiple_years: true`) displays per-year day split ledgers, shortfall alert, and disables submission | Cat 4 |

### Part 2 — Edge Cases, Auth, RBAC, Titles & Responsive (`TC-MLR-V3-001` to `TC-MLR-V3-016`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-MLR-V3-001` | Empty requests list renders clean empty state without crashing | Cat 6 |
| `TC-MLR-V3-002` | HTTP 500 on fetch/leave-balance, HTTP 400 on create/update, and network abort stay crash-free | Cat 6 |
| `TC-MLR-V3-003` | Loading spinners appear while list, balance tab, and details API calls are pending and clear once loaded | Cat 6 |
| `TC-MLR-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | Cat 7 |
| `TC-MLR-V3-005` | Permission Denied (`my-leave-requests: view=false`) displays Access Denied and exposes zero rows | Cat 7 |
| `TC-MLR-V3-006` | Read-only user sees list & details while Apply for Leave, Export PDF, Edit, and Cancel are hidden | Cat 7 |
| `TC-MLR-V3-007` | Table card header strictly displays `"Leave Requests"` with exactly 1 visible table on My Requests tab | Cat 2 |
| `TC-MLR-V3-008` | Apply for Leave preserves typed Reason on HTTP 400 and locks against duplicate POST on slow submit | Cat 4 |
| `TC-MLR-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | Cat 3 & 4 |
| `TC-MLR-V3-010` | Responsive Matrix — Mobile & Tablet (360px to 1024px) zero overflow | Cat 8 |
| `TC-MLR-V3-011` | Responsive Matrix — 12" to 16" Laptops zero overflow | Cat 8 |
| `TC-MLR-V3-012` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, 32" 4K Monitors zero overflow | Cat 8 |
| `TC-MLR-V3-013` | Zero critical console or runtime errors across My Leave Requests flows | Cat 8 |
| `TC-MLR-V3-014` | Mutation Error Resilience — HTTP 400 on Edit `PATCH /801/update/` preserves typed Reason and HTTP 500 on Cancel stays crash-free | Cat 6 |
| `TC-MLR-V3-015` | Invalid Leave Request ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing | Cat 6 & 7 |
| `TC-MLR-V3-016` | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Leave Reason submit safely with zero script injection | Cat 4 & 6 |
