# Leave Reports — Plain-English Test Guide (23 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-LR-001` | Hub opens with "Leave Reports" heading, "Report Catalogue" (2 groups & 3 cards), and hits catalogue list & utils APIs. |
| 2 | `TC-LR-002` | Clicking Leave Register opens preview, loads 7 KPIs, breakdowns, table, and note, and Back returns to catalogue. |
| 3 | `TC-LR-003` | Clicking Leave Balance opens preview with 7 balance KPIs, By Department breakdown, and Leave Balances table. |
| 4 | `TC-LR-004` | Clicking Leave Liability opens preview with 5 valuation KPIs, valuation table, and "How this is valued" note. |
| 5 | `TC-LR-005` | Report Filters start minimized, expand on click, and pass Leave Type, Status, Location, and Employee Search query params. |
| 6 | `TC-LR-006` | Removing collapsed filter chip (x) clears filters and switching Company reloads utils & preview for company_id=2. |
| 7 | `TC-LR-007` | Server pagination loads Page 2 (page=2&page_size=25) and applying a filter resets back to Page 1. |
| 8 | `TC-LR-008` | Download Excel calls GET /leave-register/excel/ and View PDF calls POST /api/pdf-preview cleanly. |
| 9 | `TC-LR-009` | Changing Year filter on Leave Balance re-queries GET /leave-balance/preview/?year=2025. |
| 10 | `TC-LR-V3-001` | Empty preview table displays "No records match the selected filters." cleanly without crashing. |
| 11 | `TC-LR-V3-002` | HTTP 500 on catalogue or preview and network aborts stay crash-free. |
| 12 | `TC-LR-V3-003` | Loading spinners appear while catalogue and preview API calls are pending and clear once loaded. |
| 13 | `TC-LR-V3-004` | Unauthenticated user visiting /leave-management/leave-reports redirects to /auth/sign-in. |
| 14 | `TC-LR-V3-005` | User without view permission sees Access Denied and zero report cards. |
| 15 | `TC-LR-V3-006` | Read-only user without export permission views previews while View PDF and Download Excel buttons stay hidden. |
| 16 | `TC-LR-V3-007` | Hard Reload preserves the open report preview and Browser Back returns cleanly to Report Catalogue. |
| 17 | `TC-LR-V3-008` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 18 | `TC-LR-V3-009` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 19 | `TC-LR-V3-010` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 20 | `TC-LR-V3-011` | Zero critical browser console or runtime errors occur across Leave Reports catalogue and all 3 reports. |
| 21 | `TC-LR-V3-012` | Invalid report slug (?report=non-existent-report) and HTTP 500 on Excel export degrade gracefully without crashing. |
| 22 | `TC-LR-V3-013` | Mid-session HTTP 401 expiry during report preview refresh degrades gracefully without crashing. |
| 23 | `TC-LR-V3-014` | XSS/quote/Bengali Employee Search inside Leave Register executes safely with zero script injection. |
