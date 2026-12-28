# Employee Leave Management — Plain-English Test Guide (33 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-ELM-001` | Page opens with "Leave Management" heading, Filters starts minimized, and initial utils & leave request APIs load. |
| 2 | `TC-ELM-002` | Company (*) filter pre-selects user company, supports search, and switching Company loads company_id=2 requests. |
| 3 | `TC-ELM-003` | Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact params; Reset, chip (x), and Company cascade reset work. |
| 4 | `TC-ELM-004` | Clicking Feature Audit History opens the modal, hits GET /model-history/, displays audit logs, and closes cleanly. |
| 5 | `TC-ELM-005` | Create Leave Request loads eligible policies & balance breakdown, toggles Policy Terms, blocks 0-usable policy, and submits POST /create/ -> Details. |
| 6 | `TC-ELM-006` | Create Leave Request blocks submission when leave-request-preview reports insufficient balance (can_submit=false). |
| 7 | `TC-ELM-007` | Export Leave Summary disables date range when Specific Date is picked, supports location checkboxes, and hits GET /download_leave_request_summary/. |
| 8 | `TC-ELM-008` | Table renders all 9 columns, search placeholder, Search API, Page 2 pagination, Rows-per-page 50, and Row Actions (View & History). |
| 9 | `TC-ELM-009` | Multi-Select disables Cancelled rows, enforces Reject reason, runs Bulk Approve & Bulk Reject (POST /bulk-action/), and displays Results summary. |
| 10 | `TC-ELM-010` | Clicking a row opens Details (/701) showing Employee Details, Leave Details, Documents, Leave History, and Availability with Totals footer. |
| 11 | `TC-ELM-011` | Clicking a supporting document fetches its blob preview via GET /701/documents/1/preview/, shows Download button, and closes via Esc. |
| 12 | `TC-ELM-012` | Signatory Approvals modal requires comment for Reject and calls Approve, Reject, Override Approve, and Override Reject endpoints. |
| 13 | `TC-ELM-013` | Details Actions -> Edit opens pre-filled Edit Leave Request modal (excluding current request in preview) and saves via PATCH /701/update/. |
| 14 | `TC-ELM-014` | Details Actions runs Export PDF, Record Audit History, and Cancel Leave Request (Cancel aborts, Confirm calls PATCH /701/cancel/). |
| 15 | `TC-ELM-015` | Details Back returns to list and non-editable Cancelled record hides Edit and Signatory Approvals. |
| 16 | `TC-ELM-016` | Supporting document upload (FormData / multipart) attaches PDF & PNG, removes one, submits multipart POST /create/ and multipart PATCH /update/. |
| 17 | `TC-ELM-017` | Cross-year leave split preview (spans_multiple_years: true) displays per-year day split ledgers, shortfall alert, and disables submission. |
| 18 | `TC-ELM-V3-001` | Empty leave requests list shows a clean empty-state message without crashing. |
| 19 | `TC-ELM-V3-002` | HTTP 500 fetch errors, HTTP 400 bulk-action errors, and network aborts stay crash-free. |
| 20 | `TC-ELM-V3-003` | Loading spinners show cleanly while list and details API calls are pending and clear once resolved. |
| 21 | `TC-ELM-V3-004` | Unauthenticated user visiting /leave-management/employee-leave-management redirects to /auth/sign-in. |
| 22 | `TC-ELM-V3-005` | User without view permission sees Access Denied and zero leave request rows. |
| 23 | `TC-ELM-V3-006` | Read-only user sees list & details while Create, Export Summary, Multi-Select, Feature Audit History, Edit, and Export PDF are hidden. |
| 24 | `TC-ELM-V3-007` | Table card header strictly displays "Leave Requests" with exactly 1 visible table. |
| 25 | `TC-ELM-V3-008` | Create Leave Request preserves typed Reason on HTTP 400 and blocks duplicate POST calls during slow submission. |
| 26 | `TC-ELM-V3-009` | Applying a filter from Page 2 resets to Page 1, Hard Reload preserves list, and Browser Back returns cleanly from Details. |
| 27 | `TC-ELM-V3-010` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 28 | `TC-ELM-V3-011` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 29 | `TC-ELM-V3-012` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 30 | `TC-ELM-V3-013` | Zero critical browser console or runtime errors occur across Employee Leave Management flows. |
| 31 | `TC-ELM-V3-014` | HTTP 400 on Edit PATCH /701/update/ preserves typed Reason and HTTP 500 on Cancel stays crash-free. |
| 32 | `TC-ELM-V3-015` | Invalid Leave Request ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry degrade gracefully without crashing. |
| 33 | `TC-ELM-V3-016` | XSS payload, Bengali Unicode, quotes & 500+ char Leave Reason submit safely with zero script injection. |
