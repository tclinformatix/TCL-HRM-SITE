# Attendance Reports — Automation Test Guide (22 Tests)

Plain-English summary of every automated test in [`attendance_reports_all.spec.js`](./attendance_reports_all.spec.js).

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 1 | `TC-AR-001` | Verifies `"Attendance Reports"` & `"Report Catalogue"` headings, exact 3 groups & 3 clickable cards, and initial `GET /catalogue/list/` + `GET /catalogue/utils/`. |
| 2 | `TC-AR-002` | Verifies opening **Attendance Register** hits `/preview/`, renders KPI cards, `Report Parameters`, grouped 11-column table, note, and `Back` returns to Catalogue. |
| 3 | `TC-AR-003` | Verifies opening **Attendance Summary** hits `/preview/`, renders KPI cards, `By Department` & `By Location` breakdowns, and 18-column `Attendance by Employee` table. |
| 4 | `TC-AR-004` | Verifies opening **Attendance Exceptions** hits `/preview/?late_threshold=1`, renders `By Exception Type` (with `Share` col), `Exceptions` table, and default active chip. |
| 5 | `TC-AR-005` | Verifies Report Filters start minimized (collapsed) by default and expand showing all expected fields and placeholders (`Name or employee ID`, `DD-MM-YYYY`). |
| 6 | `TC-AR-006` | Verifies applying Location, Department, Employee Search, and From/To Dates hits `/preview/` with exact query params and clicking chip (`×`) clears the filter. |
| 7 | `TC-AR-007` | Verifies Exception Type & Late From filters send `exception_type` & `late_threshold=15`, and switching Company reloads `/catalogue/utils/` & `/preview/` for `company_id=2`. |
| 8 | `TC-AR-008` | Verifies detail table server pagination Next & Prev buttons hit `/preview/?...page=2` and `page=1` and render matching page rows. |
| 9 | `TC-AR-009` | Verifies `Download Excel` hits `GET /reports/attendance-register/excel/` with Bearer token and `View PDF` posts to `/api/pdf-preview` with exact PDF path. |
| 10 | `TC-AR-V3-001` | Verifies empty preview rows render `"No records match the selected filters."` cleanly without crashing. |
| 11 | `TC-AR-V3-002` | Verifies HTTP `500` on `/preview/` displays `.alert-danger` banner and HTTP `500` on Excel export stays stable without crashing. |
| 12 | `TC-AR-V3-003` | Verifies promise-gated `/preview/` displays `"Building the report…"` loading spinner and clears once loaded. |
| 13 | `TC-AR-V3-004` | Verifies typing an impossible date (`31-02-2026`) in From Date reverts cleanly on blur without sending invalid `date_from`. |
| 14 | `TC-AR-V3-005` | Verifies unauthenticated user visiting `/attendance/attendance-reports` redirects to `/auth/sign-in`. |
| 15 | `TC-AR-V3-006` | Verifies authenticated user with `attendance-reports: view=false` sees `Access Denied` and zero report cards. |
| 16 | `TC-AR-V3-007` | Verifies read-only user (`view=true`, `export=false`) views Catalogue & Preview while `View PDF` and `Download Excel` are hidden. |
| 17 | `TC-AR-V3-008` | Verifies strict Catalogue & Active Report headings (`"Attendance Reports"`, `"Report Catalogue"`, exact 3 cards, active report heading). |
| 18 | `TC-AR-V3-009` | Verifies zero horizontal overflow across all Mobile & Tablet viewports (`360px`–`1024px`) on Catalogue & Report Preview. |
| 19 | `TC-AR-V3-010` | Verifies zero horizontal overflow across 12", 13", 14", 15", and 16" Laptop screens. |
| 20 | `TC-AR-V3-011` | Verifies zero horizontal overflow across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors. |
| 21 | `TC-AR-V3-012` | Verifies HTTP `500` on initial `/catalogue/list/` stays stable and breakdown chart spec renders cleanly without console errors. |
| 22 | `TC-AR-V3-013` | Verifies Hard Reload preserves active report view, Browser Back returns to Report Catalogue, and network abort on preview stays crash-free. |

```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance"
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "09_attendance_reports/attendance_reports_all.spec.js"
```
