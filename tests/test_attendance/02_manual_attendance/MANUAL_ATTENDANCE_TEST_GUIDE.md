# Manual Attendance — Simple Test Guide

**Module:** Attendance › Manual Attendance (`/attendance/manual-attendance`)  
**Unified Test File:** [manual_attendance_all.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/02_manual_attendance/manual_attendance_all.spec.js)  
**Design Doc:** [manual_attendance_manual_automation_test_design.md](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/02_manual_attendance/manual_attendance_manual_automation_test_design.md)  
**Total Tests:** 33 (100% Gold Standard Coverage — Feature/API V1 + Deep Edge Cases V3 + 14-Device Responsive)

---

## Single-Line Test Summary (Easy Reference)

| Test ID | What This Test Is About | What It Covers (Simple Idea) |
| :--- | :--- | :--- |
| **TC-MA-001** | Page header, filters, and employee grid load | Verifies **Manual Attendance** title, Company & Date filters, table headers, and employee rows (`Farhan Rahman`, `TCL10001`). |
| **TC-MA-002** | Company (`*`) filter auto-select & search | Expands filters, verifies mandatory `*`, auto-selected company, multi-company list, dropdown search, and `GET /utils/` + `GET /list-employees/`. |
| **TC-MA-003** | Location filter + Search + Load More | Opens Location dropdown, verifies company locations, clicks **Load More** (`locations_page=2`), and verifies Location search hits `GET /utils/`. |
| **TC-MA-004** | Department & Status filters hit list API | Selects Department and Status filters and confirms `GET /list-employees/` is called with `department_id` and `status`. |
| **TC-MA-005** | Reset button clears filters & keeps Date | Selects a filter, clicks **Reset**, verifies filter clears while mandatory Date & employee list remain intact. |
| **TC-MA-006** | Feature Audit History modal & API hit | Clicks **Feature Audit History**, confirms history modal opens, and verifies `GET /manual-attendance/model-history/`. |
| **TC-MA-007** | Bulk Actions menu opens all 3 modals | Opens **Bulk Actions** dropdown and checks **Bulk Update**, **Bulk Upload**, and **Upload History** modals open and close cleanly. |
| **TC-MA-008** | Bulk Update modal fields, validation & PATCH API | Checks all Bulk Update fields (`Start Date *`, `End Date *`, `Select Employees *`, `Status *`, times, locations, remarks), verifies empty submit blocked, selects employee, and verifies `PATCH /manual-attendance/bulk-update/` + payload. |
| **TC-MA-009** | Bulk Update status "On Leave" shows Leave Type | Changes status to **On Leave**, verifies time fields hide and **Leave Type (`*`)** dropdown appears and hits `GET /utils/?...leave=true`. |
| **TC-MA-010** | Table shows all 10 columns, count & search | Verifies total record count (`25 records`), all 10 exact columns (`#` through `Actions`), and live search filtering by employee name/ID. |
| **TC-MA-011** | Inline edit existing row & PATCH update API | Clicks existing employee row, checks inline controls & required Remarks `*`, enters remarks, clicks **Save**, and verifies `PATCH /manual-attendance/update/` + payload. |
| **TC-MA-012** | Inline edit new/absent row & POST create API | Clicks absent employee row (no existing record), enters remarks, clicks **Save**, and verifies `POST /manual-attendance/create/` + payload. |
| **TC-MA-013** | Row Actions menu & Record Audit History API | Opens row **Actions**, checks **Edit** & **Record Audit History**, clicks history, and verifies `GET /manual-attendance/501/history/`. |
| **TC-MA-014** | Table pagination hits page=2 & zero errors | Clicks Page `2`, verifies `GET /list-employees/?...page=2`, displays page 2 employee, and confirms zero critical console errors. |
| **TC-MA-V3-001** | Empty employee list renders empty state | Mocks `results: []` and confirms clean empty-state message renders without crashing. |
| **TC-MA-V3-002** | API 500 fetch & 400 update error handling | Simulates HTTP `500` on list fetch and HTTP `400` on inline update and confirms graceful error feedback with no crash. |
| **TC-MA-V3-003** | Unauthenticated user redirects to sign-in | Visits `/attendance/manual-attendance` with no auth session and verifies redirect to `/auth/sign-in`. |
| **TC-MA-V3-004** | Read-only user blocked from edits/bulk update | Logs in as view-only non-superuser and verifies grid loads while unauthorized Bulk Update / inline edit are blocked. |
| **TC-MA-V3-005** | Mobile & Tablet responsive layout check | Checks Mobile (`375x812`) and Tablet (`768x1024`) viewports render cleanly with zero horizontal overflow. |
| **TC-MA-V3-006** | Filter section minimized by default on load | Verifies the **Filters** box starts minimized (collapsed) when first opening the page, and expands cleanly when clicked. |
| **TC-MA-V3-007** | Table header title & visible table count | Verifies the table header strictly shows **"Manual Attendance List"** and renders exactly 1 visible attendance table. |
| **TC-MA-V3-008** | Responsive check: all Mobile & Tablet sizes | Verifies `360x800`, `375x812`, `414x896`, `768x1024`, and `1024x768` render cleanly with zero horizontal overflow. |
| **TC-MA-V3-009** | Responsive check: 12" to 16" Laptop sizes | Verifies 12" (`1280x720`), 13" (`1366x768`), 14" (`1440x900`), 15" (`1536x864`), and 16" (`1728x1117`) laptops fit cleanly. |
| **TC-MA-V3-010** | Responsive check: 24" to 4K Desktop Monitors | Verifies 24" FHD (`1920x1080`), 27" 2K (`2560x1440`), 34" Ultrawide (`3440x1440`), and 32" 4K (`3840x2160`) monitors fit cleanly. |
| **TC-MA-V3-011** | Permission Denied (`view=false`) guard | Authenticated user without `view` sees `Access Denied` and zero employee attendance rows are exposed. |
| **TC-MA-V3-012** | Rows-per-page (`50`), chip `×` clear & Company cascade | Changes Rows per page (`page_size=50`), removes collapsed Department chip (`×`), and verifies switching Company cascade-clears stale `department_id`. |
| **TC-MA-V3-013** | Bulk Update placeholders & `Esc` / `×` modal close | Verifies table search & Bulk Update fields/placeholders and clean modal dismiss via `Escape` key and header `×` button with zero `PATCH` calls. |
| **TC-MA-V3-014** | Loading spinner under delayed API response | Holds `GET /list-employees/` pending, verifies loading spinner appears, releases it, and verifies rows load cleanly. |
| **TC-MA-V3-015** | Locked attendance record (`is_locked: true`) protection | Verifies locked rows hide `Edit Attendance` from Row Actions and ignore inline-edit clicks. |
| **TC-MA-V3-016** | Date filter change & Bulk Update `400` error resilience | Changes Date filter to a past date (`GET /list-employees/?date=...`) and confirms HTTP `400` on `PATCH /bulk-update/` keeps modal open without crashing. |
| **TC-MA-V3-017** | Bulk Upload CSV & Upload History modal APIs | Selects CSV in Bulk Upload, uploads file hitting `POST /bulk/upload/csv/`, and opens Upload History hitting `GET /bulk/history/` to render upload jobs. |
| **TC-MA-V3-018** | Bulk Update partial failure (`BulkAttendanceResultModal`) | Returns partial failures (`errors_count > 0`) on `PATCH /bulk-update/` and verifies `"Bulk Submission Summary"` modal shows counts, per-employee errors, and closes cleanly. |
| **TC-MA-V3-019** | Mid-session `401` expiry, network abort & rapid search race | Verifies `401` redirects cleanly to Sign-In, aborted network request stays crash-free, and rapid sequential search avoids stale results. |

---

## How to Run Only Manual Attendance All-in-One Suite

```powershell
cd 'e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance'
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "02_manual_attendance/manual_attendance_all.spec.js"
```
