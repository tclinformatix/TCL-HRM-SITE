# Record Attendance — Automation Test Guide (28 Tests)

Plain-English summary of every automated test in [`record_attendance_all.spec.js`](./record_attendance_all.spec.js).

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 1 | `TC-RA-001` | Verifies `"Attendance Records"` heading, minimized-by-default Filters with expand toggle, and initial `/utils/`, `/list-attendance-records/`, `/ingest-health/` API hits. |
| 2 | `TC-RA-002` | Verifies Company (`*`) filter pre-selection, multi-company list, and switching company hitting `GET /list-attendance-records/?company_id=2`. |
| 3 | `TC-RA-003` | Verifies Location, Department, and Status filters load from `/utils/` and filter table via `location_id`, `department_id`, and `status`. |
| 4 | `TC-RA-004` | Verifies Date filter change, Reset button, collapsed chip (`×`) removal, and Company switch cascading reset of Location. |
| 5 | `TC-RA-005` | Verifies `Show Analytics` / `Hide Analytics` toggle hits `GET /analytics/` and displays all 6 KPI cards (`Scheduled`, `Attended`, `Late`, `Absent`, `On Leave`, `Overtime`). |
| 6 | `TC-RA-006` | Verifies `Sync BioTime` modal opens via `More Actions`, closes via `Esc`/`×`, validates dates, and submits `POST /sync-biotime/`. |
| 7 | `TC-RA-007` | Verifies `Lock` modal (Cancel + Confirm `PATCH /lock-attendance/`) and `Unlock` modal when locked (`PATCH /unlock-attendance/`). |
| 8 | `TC-RA-008` | Verifies `Export Reports` opens all 4 Company report cards, downloads Daily PDF (`GET /company-daily-pdf/`), and queues Monthly Calendar Excel (`202` response). |
| 9 | `TC-RA-009` | Verifies `Audit History` via `More Actions` opens Feature Audit History modal, hits `GET /model-history/`, and displays history data. |
| 10 | `TC-RA-010` | Verifies count (`25 records`), all 10 columns, status/method badges, search placeholder, and Search hitting `GET /list-attendance-records/?...search=...`. |
| 11 | `TC-RA-011` | Verifies Pagination Page `2` (`page=2`) and `Rows per page: 50` (`page_size=50`) hit `GET /list-attendance-records/`. |
| 12 | `TC-RA-012` | Verifies clicking Punches/Remarks `View` button opens `NotesModal`, hits `GET /701/detail/`, displays punch logs & remarks, and closes via `Esc`. |
| 13 | `TC-RA-013` | Verifies Row Actions → `Employee Reports` shows all 4 cards, views Daily Report + exports PDF, and views Monthly Report. |
| 14 | `TC-RA-014` | Verifies Row Actions → `Record Audit History` opens modal, hits `GET /701/history/`, and renders audit entry details. |
| 15 | `TC-RA-015` | Verifies critical `ingest-health` response shows `"Attendance sync is not running"` banner and expands `"Show details"`. |
| 16 | `TC-RA-V3-001` | Verifies empty list (`results: []`) renders `"No attendance records found."` cleanly. |
| 17 | `TC-RA-V3-002` | Verifies HTTP `500` on list and HTTP `400` on Lock modal are handled gracefully without crashing. |
| 18 | `TC-RA-V3-003` | Verifies loading spinners appear under delayed `list-attendance-records` and `detail` APIs and clear once loaded. |
| 19 | `TC-RA-V3-004` | Verifies unauthenticated user visiting `/attendance/record-attendance` redirects to `/auth/sign-in`. |
| 20 | `TC-RA-V3-005` | Verifies authenticated user with `view=false` sees `Access Denied` and zero rows are exposed. |
| 21 | `TC-RA-V3-006` | Verifies read-only user (`view=true` only) sees table while `Sync BioTime`, `Lock`, and `Export Reports` are hidden. |
| 22 | `TC-RA-V3-007` | Verifies table card header strictly displays `"Attendance Records"` with exactly 1 visible table. |
| 23 | `TC-RA-V3-008` | Verifies zero horizontal overflow across Mobile & Tablet viewports (`360px`–`1024px`). |
| 24 | `TC-RA-V3-009` | Verifies zero horizontal overflow across 12", 13", 14", 15", and 16" Laptop screens. |
| 25 | `TC-RA-V3-010` | Verifies zero horizontal overflow across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors. |
| 26 | `TC-RA-V3-011` | Verifies Company Custom Range export modal and Employee Weekly & Custom Range report tabs hit exact APIs cleanly. |
| 27 | `TC-RA-V3-012` | Verifies secondary export formats — Company Daily Excel, Monthly Summarized PDF, Custom Range PDF, and Employee Monthly PDF hit exact endpoints. |
| 28 | `TC-RA-V3-013` | Verifies filter resets Page 2 to Page 1, rapid search remains stable, and Hard Reload preserves URL filters. |

```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance"
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "06_record_attendance/record_attendance_all.spec.js"
```
