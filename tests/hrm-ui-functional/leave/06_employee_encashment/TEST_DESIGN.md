# Employee Encashment — Complete Manual & Automation Test Design

**Module:** Leave Management -> Employee Encashment Management (HR)
**Routes:**
- List View: `/leave-management/employee-encashment`
- Details View: `/leave-management/employee-encashment/[id]`
**Permission Feature Slug:** `hr-encashment` (`view`, `create`, `update`, `cancel`, `submit`, `audit-view`, `audit-view-model`)
**Automation Spec:** `tests/hrm-ui-functional/leave/06_employee_encashment/employee_encashment.spec.js` (**29 Automated Tests**)

---

## 1. Architecture & API Contract Surface (9 Endpoints)

- `GET /utils/` (`static=true`, `employee=true`, `encashable=true`), `GET /fetch/`, `GET /{id}/details/`
- `POST /create/`, `PATCH /{id}/update/`, `PATCH /{id}/cancel/`, `POST /{id}/submit/`
- `GET /{id}/history/`, `GET /model-history/`

---

## 2. Complete Test Matrix (29 Tests)

### Part 1 — Feature & API Contract Suite (`TC-EE-001` to `TC-EE-013`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-EE-001` | Page displays "Employee Encashment Management" heading, Filters starts minimized, and hits initial utils & fetch APIs | Cat 1 & 2 |
| `TC-EE-002` | Company (*) filter pre-selects user company, supports search, and switching Company hits `GET /fetch/?company_id=2` | Cat 1 & 3 |
| `TC-EE-003` | Employee, Status, and Year filters pass exact params; Reset, collapsed chip (x), and Company switch cascade reset work | Cat 3 |
| `TC-EE-004` | Feature Audit History opens modal, hits `GET /model-history/`, displays audit logs, and closes cleanly | Cat 1 & 4 |
| `TC-EE-005` | Create modal loads encashable metrics, calculates live payout, validates max days, dismisses cleanly, and submits `POST /create/` -> Details | Cat 1 & 4 |
| `TC-EE-006` | Create modal locks form & disables submit when employee is policy-ineligible (`open_request_id` / `can_encash=false`) | Cat 4 |
| `TC-EE-007` | Table displays all 9 columns, Origin badges, search placeholder, Search API, Page 2, and Rows-per-page 50 | Cat 5 |
| `TC-EE-008` | Row Actions shows View Details & Record Audit History (no Edit/Delete on list); History hits `GET /601/history/` | Cat 1, 4 & 5 |
| `TC-EE-009` | Clicking row opens Details (`/601`) showing Overview, Employee Info, and Remarks & Comments; Back returns to list | Cat 1, 2 & 5 |
| `TC-EE-010` | Details Actions -> Edit opens pre-filled Edit modal, validates max days, updates payout live, and submits `PATCH /601/update/` | Cat 1 & 4 |
| `TC-EE-011` | Details Actions -> Submit hits `POST /601/submit/` and reloads details cleanly | Cat 1 & 4 |
| `TC-EE-012` | Details Actions -> Cancel Request (`PATCH /601/cancel/`) and Record Audit History (`GET /601/history/`) work cleanly | Cat 1 & 4 |
| `TC-EE-013` | Finalized Details (`/602`) hides Edit/Submit/Cancel and displays `"Employee Self-Service"` origin | Cat 2 & 5 |

### Part 2 — Edge Cases, Auth, RBAC, Titles & Responsive (`TC-EE-V3-001` to `TC-EE-V3-016`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-EE-V3-001` | Empty encashment list renders clean empty state without crashing | Cat 6 |
| `TC-EE-V3-002` | HTTP 500 fetch, HTTP 400 create/update, and network abort stay crash-free | Cat 6 |
| `TC-EE-V3-003` | Loading spinners appear while list and details API calls are pending and clear once loaded | Cat 6 |
| `TC-EE-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | Cat 7 |
| `TC-EE-V3-005` | Permission Denied (`hr-encashment: view=false`) displays Access Denied and zero rows | Cat 7 |
| `TC-EE-V3-006` | Read-only user sees list & details while Create, Feature Audit History, Edit, Submit, and Cancel are hidden | Cat 7 |
| `TC-EE-V3-007` | List view renders single visible table with `"Employee Encashment Management"` heading | Cat 2 |
| `TC-EE-V3-008` | Create modal preserves typed Comments & Days on HTTP 400 and locks against duplicate POST on slow submit | Cat 4 |
| `TC-EE-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details | Cat 3 & 4 |
| `TC-EE-V3-010` | Responsive Matrix — Mobile & Tablet (360px to 1024px) zero overflow | Cat 8 |
| `TC-EE-V3-011` | Responsive Matrix — 12" to 16" Laptops zero overflow | Cat 8 |
| `TC-EE-V3-012` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, 32" 4K Monitors zero overflow | Cat 8 |
| `TC-EE-V3-013` | Zero critical console or runtime errors across Employee Encashment flows | Cat 8 |
| `TC-EE-V3-014` | Mutation Error Resilience — HTTP 400 on Edit `PATCH /601/update/` preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free | Cat 6 |
| `TC-EE-V3-015` | Invalid Encashment ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing | Cat 6 & 7 |
| `TC-EE-V3-016` | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Remarks submit safely with zero script injection | Cat 4 & 6 |
