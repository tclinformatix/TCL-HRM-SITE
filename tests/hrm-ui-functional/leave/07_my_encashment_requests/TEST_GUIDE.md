# My Encashment Requests — Plain-English Test Guide (28 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-MER-001` | Page opens with "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligible badge), minimized Filters, and initial APIs. |
| 2 | `TC-MER-002` | Ineligible state shows "Policy Ineligible", open request alert link, Encashment Conditions list, and disables "Request Encashment". |
| 3 | `TC-MER-003` | Status and Year filters pass exact params; Reset lifecycle and collapsed chip (x) clear work cleanly. |
| 4 | `TC-MER-004` | Request Leave Encashment displays policy context, calculates live payout, blocks exceeding max days, and submits POST /create/ -> Details. |
| 5 | `TC-MER-005` | Table displays all 8 columns, Self/HR origin badges, working search, Page 2 pagination, and Rows-per-page 50. |
| 6 | `TC-MER-006` | Row Actions shows View Details only (no Edit/Delete on list) and opens the Details page cleanly. |
| 7 | `TC-MER-007` | Clicking a row opens Details (/901) showing Overview, Employee Information, and Employee Comments & Remarks; Back returns to list. |
| 8 | `TC-MER-008` | Details Actions -> Edit opens pre-filled Edit modal, validates max days, updates payout live, and saves via PATCH /901/update/. |
| 9 | `TC-MER-009` | Details Actions -> Submit hits POST /901/submit/ and reloads details cleanly. |
| 10 | `TC-MER-010` | Details Actions -> Cancel dismisses cleanly without API call and hits PATCH /901/cancel/ on confirm. |
| 11 | `TC-MER-011` | Finalized Details (/902) hides Edit/Submit/Cancel and displays "HR Initiated" origin badge. |
| 12 | `TC-MER-012` | Exhausted annual quota (requests_remaining=0) and zero max_encashable_days both show Policy Ineligible and lock Request Encashment. |
| 13 | `TC-MER-V3-001` | Empty requests list renders a clean empty-state message without crashing. |
| 14 | `TC-MER-V3-002` | HTTP 500 fetch/encashable errors and network aborts stay crash-free. |
| 15 | `TC-MER-V3-003` | Loading spinners appear while banner, list, and details API calls are pending and clear once resolved. |
| 16 | `TC-MER-V3-004` | Unauthenticated user visiting /leave-management/my-encashment-requests redirects to /auth/sign-in. |
| 17 | `TC-MER-V3-005` | User without view permission sees Access Denied and zero encashment rows. |
| 18 | `TC-MER-V3-006` | Read-only user sees list & details while Request Encashment, Edit, Submit, and Cancel remain hidden. |
| 19 | `TC-MER-V3-007` | List view renders exactly 1 visible table under the "My Encashment Requests" heading. |
| 20 | `TC-MER-V3-008` | Create modal preserves entered Days & Comments on HTTP 400 and blocks duplicate POST calls during slow submit. |
| 21 | `TC-MER-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit->Create leaves zero stale state. |
| 22 | `TC-MER-V3-010` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 23 | `TC-MER-V3-011` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 24 | `TC-MER-V3-012` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 25 | `TC-MER-V3-013` | Zero critical browser console or runtime errors occur across My Encashment Requests flows. |
| 26 | `TC-MER-V3-014` | HTTP 400 on Edit PATCH /901/update/ preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free. |
| 27 | `TC-MER-V3-015` | Invalid Encashment Request ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry degrade gracefully without crashing. |
| 28 | `TC-MER-V3-016` | XSS payload, Bengali Unicode, quotes & 500+ char Remarks submit safely with zero script injection. |
