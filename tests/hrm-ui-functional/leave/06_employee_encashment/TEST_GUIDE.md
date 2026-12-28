# Employee Encashment — Plain-English Test Guide (29 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-EE-001` | Page opens with "Employee Encashment Management" heading, Filters starts minimized, and initial utils & fetch APIs load. |
| 2 | `TC-EE-002` | Company (*) filter pre-selects user company, supports search, and switching Company loads company_id=2 encashment records. |
| 3 | `TC-EE-003` | Employee, Status, and Year filters send exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly. |
| 4 | `TC-EE-004` | Clicking Feature Audit History opens the modal, hits GET /model-history/, displays audit logs, and closes cleanly. |
| 5 | `TC-EE-005` | Create Encashment modal loads encashable metrics, calculates live payout, blocks exceeding max days, and submits POST /create/ -> Details. |
| 6 | `TC-EE-006` | Create Encashment locks inputs and disables submit when the selected employee is policy-ineligible. |
| 7 | `TC-EE-007` | Table displays all 9 columns, HR/Self origin badges, working search, Page 2 pagination, and Rows-per-page 50. |
| 8 | `TC-EE-008` | Row Actions displays View Details and Record Audit History (no Edit/Delete on list); Record Audit History hits GET /601/history/. |
| 9 | `TC-EE-009` | Clicking a row opens Details (/601) showing Overview, Employee Information, and Remarks & Comments; Back returns to list. |
| 10 | `TC-EE-010` | Details Actions -> Edit opens pre-filled Edit Encashment modal, enforces max days, and saves via PATCH /601/update/. |
| 11 | `TC-EE-011` | Details Actions -> Submit hits POST /601/submit/ and reloads details cleanly. |
| 12 | `TC-EE-012` | Details Actions executes Record Audit History (GET /601/history/) and Cancel Request (Cancel + Confirm PATCH /601/cancel/). |
| 13 | `TC-EE-013` | Finalized Details (/602) hides Edit/Submit/Cancel and displays "Employee Self-Service" origin badge. |
| 14 | `TC-EE-V3-001` | Empty encashment list displays a clean empty-state message without crashing. |
| 15 | `TC-EE-V3-002` | HTTP 500 fetch errors and network aborts stay crash-free. |
| 16 | `TC-EE-V3-003` | Loading spinners show while list and details API calls are pending and clear once loaded. |
| 17 | `TC-EE-V3-004` | Unauthenticated user visiting /leave-management/employee-encashment redirects to /auth/sign-in. |
| 18 | `TC-EE-V3-005` | User without view permission sees Access Denied and zero encashment rows. |
| 19 | `TC-EE-V3-006` | Read-only user sees list & details while Create, Feature Audit History, Edit, Submit, and Cancel remain hidden. |
| 20 | `TC-EE-V3-007` | List view renders exactly 1 visible table under the "Employee Encashment Management" heading. |
| 21 | `TC-EE-V3-008` | Create modal preserves entered Days & Comments on HTTP 400 and prevents duplicate POST calls on slow submit. |
| 22 | `TC-EE-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns cleanly from Details. |
| 23 | `TC-EE-V3-010` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 24 | `TC-EE-V3-011` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 25 | `TC-EE-V3-012` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 26 | `TC-EE-V3-013` | Zero critical browser console or runtime errors occur across Employee Encashment flows. |
| 27 | `TC-EE-V3-014` | HTTP 400 on Edit PATCH /601/update/ preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free. |
| 28 | `TC-EE-V3-015` | Invalid Encashment ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry degrade gracefully without crashing. |
| 29 | `TC-EE-V3-016` | XSS payload, Bengali Unicode, quotes & 500+ char Remarks submit safely with zero script injection. |
