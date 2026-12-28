# Leave Balance — Plain-English Test Guide (29 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-LB-001` | Page opens with "Leave Balances" heading, Filters starts minimized by default, and initial utils & balance list APIs load. |
| 2 | `TC-LB-002` | Company (*) filter pre-selects user company, supports search, and switching Company reloads balances for company_id=2. |
| 3 | `TC-LB-003` | Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly. |
| 4 | `TC-LB-004` | Clicking Feature Audit History opens the modal, hits GET /model-history/, displays audit logs, and closes cleanly. |
| 5 | `TC-LB-005` | Create Leave Balance disables Submit until required fields are filled, dismisses via Cancel/Esc/(x), and submits POST /create/ -> Details. |
| 6 | `TC-LB-006` | Bulk Carry Forward shows the carry-forward warning, pre-selects Company & Year, dismisses cleanly, and executes POST /bulk-carry-forward/. |
| 7 | `TC-LB-007` | Table renders all 10 columns, metric badges, search placeholder, Search API, Page 2 pagination, and Rows-per-page 50. |
| 8 | `TC-LB-008` | Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carry Forward hits POST /301/carry-forward/ and refreshes. |
| 9 | `TC-LB-009` | Row Actions -> Record Audit History opens the modal and loads GET /301/history/. |
| 10 | `TC-LB-010` | Clicking a row opens Details (/301) showing Overview, Annual Entitlement Metrics, and 9-col "Leaves Taken" table, and Back returns to list. |
| 11 | `TC-LB-011` | Details Actions -> Edit opens pre-filled Edit Leave Balance modal and saves changes via PATCH /301/update/. |
| 12 | `TC-LB-012` | Details Actions -> Record Audit History (GET /301/history/) and Carry Forward (POST /301/carry-forward/ + reload) work cleanly. |
| 13 | `TC-LB-013` | Earned Leave Balance Details (/302) shows "Earned This Year" instead of Annual Entitlement and a clean empty Leaves Taken message. |
| 14 | `TC-LB-V3-001` | Empty leave balances list renders "No leave balances found." without crashing. |
| 15 | `TC-LB-V3-002` | HTTP 500 fetch errors, HTTP 400 create/update/bulk-carry-forward errors, and network aborts stay crash-free. |
| 16 | `TC-LB-V3-003` | Loading spinners appear while list and details API calls are pending and clear once resolved. |
| 17 | `TC-LB-V3-004` | Unauthenticated user visiting /leave-management/leave-balance redirects to /auth/sign-in. |
| 18 | `TC-LB-V3-005` | User without view permission sees Access Denied and zero leave balance rows. |
| 19 | `TC-LB-V3-006` | Read-only user sees list & details while Create, Bulk Carry Forward, Feature Audit History, Edit, and Carry Forward are hidden. |
| 20 | `TC-LB-V3-007` | Table card header strictly displays "Employee Leave Balances" with exactly 1 visible table. |
| 21 | `TC-LB-V3-008` | Create modal preserves entered values on HTTP 400 and prevents duplicate POST calls during slow submit. |
| 22 | `TC-LB-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Create reopens clean. |
| 23 | `TC-LB-V3-010` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 24 | `TC-LB-V3-011` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 25 | `TC-LB-V3-012` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 26 | `TC-LB-V3-013` | Zero critical browser console or runtime page errors occur across Leave Balance flows. |
| 27 | `TC-LB-V3-014` | HTTP 400 on Edit PATCH /301/update/ preserves typed values and HTTP 500 on Carry Forward stays crash-free. |
| 28 | `TC-LB-V3-015` | Invalid Leave Balance ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry degrade gracefully without crashing. |
| 29 | `TC-LB-V3-016` | XSS/quote/Bengali search queries execute safely with zero script injection. |
