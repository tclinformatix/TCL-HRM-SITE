# My Encashment Requests — Complete Manual & Automation Test Design

**Module:** Leave Management -> My Encashment Requests (Employee Self-Service)
**Routes:**
- List View: `/leave-management/my-encashment-requests`
- Details View: `/leave-management/my-encashment-requests/[id]`
**Permission Feature Slug:** `employee-encashment` (`view`, `create`, `update`, `cancel`, `submit`)
**Automation Spec:** `tests/hrm-ui-functional/leave/07_my_encashment_requests/my_encashment_requests.spec.js` (**28 Automated Tests**)

---

## 1. Architecture & API Contract Surface (7 Endpoints)

- `GET /utils/?static=true`, `GET /utils/?encashable=true`, `GET /fetch/`, `GET /{id}/details/`
- `POST /create/`, `PATCH /{id}/update/`, `PATCH /{id}/cancel/`, `POST /{id}/submit/`

---

## 2. Complete Test Matrix (28 Tests)

### Part 1 — Feature & API Contract Suite (`TC-MER-001` to `TC-MER-012`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-MER-001` | Page displays "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligible badge), minimized Filters, and initial APIs | Cat 1 & 2 |
| `TC-MER-002` | Ineligible state renders "Policy Ineligible", open request alert ("View Request →"), Encashment Conditions, and disables "Request Encashment" | Cat 2 & 4 |
| `TC-MER-003` | Status and Year filters pass exact params; Reset lifecycle and collapsed chip (x) clear work cleanly | Cat 3 |
| `TC-MER-004` | Request Leave Encashment modal shows policy context, computes live payout, blocks exceeding max days, dismisses cleanly, and submits `POST /create/` -> Details | Cat 1 & 4 |
| `TC-MER-005` | Table displays all 8 columns, Origin badges, Search API, Page 2 pagination, and Rows-per-page 50 | Cat 5 |
| `TC-MER-006` | Row Actions shows View Details only (no Edit/Delete on list) and navigates cleanly to Details | Cat 5 |
| `TC-MER-007` | Clicking row opens Details (`/901`) showing Overview, Employee Information, and Employee Comments & Remarks; Back returns to list | Cat 1, 2 & 5 |
| `TC-MER-008` | Details Actions -> Edit opens pre-filled Edit modal, validates max days, updates payout live, and submits `PATCH /901/update/` | Cat 1 & 4 |
| `TC-MER-009` | Details Actions -> Submit hits `POST /901/submit/` and reloads details cleanly | Cat 1 & 4 |
| `TC-MER-010` | Details Actions -> Cancel cancels cleanly on dismiss and hits `PATCH /901/cancel/` on confirm | Cat 1 & 4 |
| `TC-MER-011` | Finalized Details (`/902`) hides Edit/Submit/Cancel and displays `"HR Initiated"` origin | Cat 2 & 5 |
| `TC-MER-012` | Exhausted annual quota (`requests_remaining=0`) and zero `max_encashable_days` both lock Request Encashment cleanly | Cat 4 |

### Part 2 — Edge Cases, Auth, RBAC, Titles & Responsive (`TC-MER-V3-001` to `TC-MER-V3-016`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-MER-V3-001` | Empty requests list renders clean empty state without crashing | Cat 6 |
| `TC-MER-V3-002` | HTTP 500 fetch/encashable, HTTP 400 create/update, and network abort stay crash-free | Cat 6 |
| `TC-MER-V3-003` | Loading spinners appear while banner, list, and details API calls are pending and clear once loaded | Cat 6 |
| `TC-MER-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | Cat 7 |
| `TC-MER-V3-005` | Permission Denied (`employee-encashment: view=false`) displays Access Denied and zero rows | Cat 7 |
| `TC-MER-V3-006` | Read-only user sees list & details while Request Encashment, Edit, Submit, and Cancel are hidden | Cat 7 |
| `TC-MER-V3-007` | List view renders single visible table under `"My Encashment Requests"` heading | Cat 2 |
| `TC-MER-V3-008` | Create modal preserves entered Days & Comments on HTTP 400 and locks against duplicate POST on slow submit | Cat 4 |
| `TC-MER-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | Cat 3 & 4 |
| `TC-MER-V3-010` | Responsive Matrix — Mobile & Tablet (360px to 1024px) zero overflow | Cat 8 |
| `TC-MER-V3-011` | Responsive Matrix — 12" to 16" Laptops zero overflow | Cat 8 |
| `TC-MER-V3-012` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, 32" 4K Monitors zero overflow | Cat 8 |
| `TC-MER-V3-013` | Zero critical console or runtime errors across My Encashment Requests flows | Cat 8 |
| `TC-MER-V3-014` | Mutation Error Resilience — HTTP 400 on Edit `PATCH /901/update/` preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free | Cat 6 |
| `TC-MER-V3-015` | Invalid Encashment Request ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing | Cat 6 & 7 |
| `TC-MER-V3-016` | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Remarks submit safely with zero script injection | Cat 4 & 6 |
