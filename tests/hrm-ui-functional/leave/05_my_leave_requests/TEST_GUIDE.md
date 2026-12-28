# My Leave Requests — Plain-English Test Guide (33 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-MLR-001` | Page opens with "My Leave Requests" heading, "My Requests" & "Leave Balance" tabs, minimized Filters, and initial APIs. |
| 2 | `TC-MLR-002` | Company (*) filter pre-selects user company, supports search, and switching Company loads company_id=2 requests. |
| 3 | `TC-MLR-003` | Leave Policy, Status, and Start/End Date filters pass exact params; Reset, chip (x), and Company switch cascade reset work. |
| 4 | `TC-MLR-004` | Leave Balance tab loads GET /leave-balance/, renders 4 KPIs, policy cards, 10-col Matrix, Refresh, and empty state. |
| 5 | `TC-MLR-005` | Visiting ?action=apply auto-opens the "Apply for Leave" modal and cleans the action parameter from the URL. |
| 6 | `TC-MLR-006` | Apply for Leave loads breakdown, toggles Policy Terms, blocks 0-usable policy, dismisses cleanly, and submits POST /create/ -> Details. |
| 7 | `TC-MLR-007` | Apply for Leave blocks submission when leave-request-preview returns can_submit=false. |
| 8 | `TC-MLR-008` | My Requests table shows all 7 columns, working search, Page 2 pagination, Rows-per-page 50, and Row Actions (View & Export PDF). |
| 9 | `TC-MLR-009` | Clicking a row opens Details (/801) showing 4 KPI tiles, Specifications, Reason, Policy Terms, and Supporting Documents (1). |
| 10 | `TC-MLR-010` | Clicking an image document opens the lightbox preview modal with Download Original link and closes via Esc. |
| 11 | `TC-MLR-011` | Clicking Signatory Approvals opens the multi-layer approval flow modal and closes cleanly. |
| 12 | `TC-MLR-012` | Details Actions -> Edit opens pre-filled Edit Leave Request modal (excluding current request in preview) and saves via PATCH /801/update/. |
| 13 | `TC-MLR-013` | Details Actions executes Export PDF (GET /801/export/) and Cancel Request (Cancel + Confirm PATCH /801/cancel/). |
| 14 | `TC-MLR-014` | Completed Details (/802) without terms/docs hides optional cards & Signatory Approvals, and Back returns to list. |
| 15 | `TC-MLR-015` | Backdated Leave Policy Lock (allow_previous_date=false) disables past dates in calendar while allowing future dates. |
| 16 | `TC-MLR-016` | Supporting document upload (FormData / multipart) attaches PDF & PNG, removes one, submits multipart POST /create/ and multipart PATCH /update/. |
| 17 | `TC-MLR-017` | Cross-year leave split preview (spans_multiple_years: true) displays per-year day split ledgers, shortfall alert, and disables submission. |
| 18 | `TC-MLR-V3-001` | Empty requests list shows a clean empty-state message without crashing. |
| 19 | `TC-MLR-V3-002` | HTTP 500 fetch/balance errors and network aborts stay crash-free. |
| 20 | `TC-MLR-V3-003` | Loading spinners appear while list, balance tab, and details API calls are pending and clear once loaded. |
| 21 | `TC-MLR-V3-004` | Unauthenticated user visiting /leave-management/my-leave-requests redirects to /auth/sign-in. |
| 22 | `TC-MLR-V3-005` | User without view permission sees Access Denied and zero leave request rows. |
| 23 | `TC-MLR-V3-006` | Read-only user sees list & details while Apply for Leave, Export PDF, Edit, and Cancel remain hidden. |
| 24 | `TC-MLR-V3-007` | Table card header strictly displays "Leave Requests" with exactly 1 visible table on My Requests tab. |
| 25 | `TC-MLR-V3-008` | Apply for Leave preserves typed Reason on HTTP 400 and blocks duplicate POST calls during slow submission. |
| 26 | `TC-MLR-V3-009` | Applying a filter from Page 2 resets to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit->Create leaves zero stale state. |
| 27 | `TC-MLR-V3-010` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 28 | `TC-MLR-V3-011` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 29 | `TC-MLR-V3-012` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 30 | `TC-MLR-V3-013` | Zero critical browser console or runtime errors occur across My Leave Requests flows. |
| 31 | `TC-MLR-V3-014` | HTTP 400 on Edit PATCH /801/update/ preserves typed Reason and HTTP 500 on Cancel stays crash-free. |
| 32 | `TC-MLR-V3-015` | Invalid Leave Request ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry degrade gracefully without crashing. |
| 33 | `TC-MLR-V3-016` | XSS payload, Bengali Unicode, quotes & 500+ char Leave Reason submit safely with zero script injection. |
