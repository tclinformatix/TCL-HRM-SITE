# Leave Balance — Complete Manual & Automation Test Design

**Module:** Leave Management -> Leave Balance
**Routes:**
- List View: `/leave-management/leave-balance`
- Details View: `/leave-management/leave-balance/[id]`
**Permission Feature Slug:** `leave-balance` (`view`, `create`, `update`, `audit-view`, `audit-view-model`)
**Automation Spec:** `tests/hrm-ui-functional/leave/03_leave_balance/leave_balance.spec.js` (**29 Automated Tests**)

---

## 1. Architecture & API Contract Surface (9 Endpoints)

| # | Method | Endpoint | Trigger |
|---|---|---|---|
| 1 | `GET` | `/api/service_leave_management/employee-leave-balances/utils/` | Company/Policy/Employee filter & modal dropdowns |
| 2 | `GET` | `/api/service_leave_management/employee-leave-balances/fetch/` | Main paginated list (`company_id`, `year`, `leave_policy_id`, `employee_id`, `search`, `page`, `page_size`) |
| 3 | `GET` | `/api/service_leave_management/employee-leave-balances/{id}/detail/` | Details page view (metrics + `leave_requests[]`) |
| 4 | `POST` | `/api/service_leave_management/employee-leave-balances/create/` | Create Leave Balance modal submit |
| 5 | `PATCH` | `/api/service_leave_management/employee-leave-balances/{id}/update/` | Edit Leave Balance modal submit |
| 6 | `POST` | `/api/service_leave_management/employee-leave-balances/{id}/carry-forward/` | Individual Row or Details Carry Forward action |
| 7 | `POST` | `/api/service_leave_management/employee-leave-balances/bulk-carry-forward/` | Bulk Carry Forward modal submit |
| 8 | `GET` | `/api/service_leave_management/employee-leave-balances/{id}/history/` | Record Audit History modal |
| 9 | `GET` | `/api/service_leave_management/employee-leave-balances/model-history/` | Feature Audit History modal |

---

## 2. Complete Test Matrix (29 Tests)

### Part 1 — Feature & API Contract Suite (`TC-LB-001` to `TC-LB-013`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-LB-001` | Page displays "Leave Balances" heading, Filters starts minimized by default, and hits initial utils & fetch APIs | Cat 1 & 2 |
| `TC-LB-002` | Company (*) filter pre-selects user company, supports search, and switching Company hits `GET /fetch/?company_id=2` | Cat 1 & 3 |
| `TC-LB-003` | Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly | Cat 3 |
| `TC-LB-004` | Feature Audit History opens modal, hits `GET /model-history/`, displays audit log, and closes cleanly | Cat 1 & 4 |
| `TC-LB-005` | Create Leave Balance modal disables Create Balance until required fields are chosen, dismisses via Cancel/Esc/(x), and submits `POST /create/` -> Details | Cat 1 & 4 |
| `TC-LB-006` | Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cleanly, and executes `POST /bulk-carry-forward/` | Cat 1 & 4 |
| `TC-LB-007` | Table renders all 10 columns, metric badges, search placeholder, Search API, Page 2, and Rows-per-page 50 | Cat 5 |
| `TC-LB-008` | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carry Forward hits `POST /301/carry-forward/` and refreshes list | Cat 1 & 5 |
| `TC-LB-009` | Row Actions -> Record Audit History opens modal and hits `GET /301/history/` | Cat 1, 4 & 5 |
| `TC-LB-010` | Clicking a balance row navigates to Details (`/301`), displays Overview, Annual Entitlement Metrics, and 9-col `"Leaves Taken"` table, and Back returns to list | Cat 1 & 5 |
| `TC-LB-011` | Details page Actions -> Edit opens pre-filled Edit Leave Balance modal and saves updates via `PATCH /301/update/` | Cat 1 & 4 |
| `TC-LB-012` | Details page Actions -> Record Audit History (`GET /301/history/`) and Carry Forward (`POST /301/carry-forward/` + reload) work cleanly | Cat 1 & 4 |
| `TC-LB-013` | Earned Leave Balance Details (`/302`) displays `"Earned This Year"` metric and clean empty state when zero leaves taken | Cat 2 & 5 |

### Part 2 — Edge Cases, Auth, RBAC, Titles & Responsive (`TC-LB-V3-001` to `TC-LB-V3-016`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-LB-V3-001` | Empty leave balances list (`results: []`) renders `"No leave balances found."` without crashing | Cat 6 |
| `TC-LB-V3-002` | HTTP 500 on fetch, HTTP 400 on create/update/bulk-carry-forward, and network abort stay crash-free | Cat 6 |
| `TC-LB-V3-003` | Loading spinners appear cleanly while list and details API calls are pending and clear once resolved | Cat 6 |
| `TC-LB-V3-004` | Unauthenticated user accessing `/leave-management/leave-balance` redirects to `/auth/sign-in` | Cat 7 |
| `TC-LB-V3-005` | Permission Denied (`leave-balance: view=false`) displays Access Denied and exposes zero records | Cat 7 |
| `TC-LB-V3-006` | Read-only user (`view=true` only) sees list & details while Create, Bulk Carry Forward, Feature Audit History, Edit, and Carry Forward are hidden | Cat 7 |
| `TC-LB-V3-007` | Table card header strictly displays `"Employee Leave Balances"` and renders exactly 1 visible table | Cat 2 |
| `TC-LB-V3-008` | Create modal preserves selected/typed values on HTTP 400 and double-submit lock prevents duplicate POST on slow submit | Cat 4 |
| `TC-LB-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and re-opening Create modal resets clean state | Cat 3 & 4 |
| `TC-LB-V3-010` | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow | Cat 8 |
| `TC-LB-V3-011` | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow | Cat 8 |
| `TC-LB-V3-012` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow | Cat 8 |
| `TC-LB-V3-013` | Zero critical console or runtime errors across Leave Balance list, filters, modals, and details flows | Cat 8 |
| `TC-LB-V3-014` | Mutation Error Resilience — HTTP 400 on Edit `PATCH /301/update/` preserves typed values and HTTP 500 on Carry Forward stays crash-free | Cat 6 |
| `TC-LB-V3-015` | Invalid Leave Balance ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing | Cat 6 & 7 |
| `TC-LB-V3-016` | Security & Special Character Search Safety — XSS/quote/Bengali search queries execute safely with zero script injection | Cat 4 & 6 |
