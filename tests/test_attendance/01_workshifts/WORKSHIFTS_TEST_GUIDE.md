# WorkShifts — Simple Test Guide

**Module:** Attendance › Work Shifts (`/attendance/workshifts`)  
**Unified Test File:** [workshifts_all.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/01_workshifts/workshifts_all.spec.js)  
**Total Tests:** 40 (8 Baseline + 14 Feature/API V1 + 18 Deep Edge Cases & 14-Device Responsive V3)  

---

## Single-Line Test Summary (Easy Reference)

| Test ID | What This Test Is About | What It Covers (Simple Idea) |
| :--- | :--- | :--- |
| **TC-WS-001** | WorkShifts table shows correct shift list | Checks that the table columns appear and display shift name, company name, and shift time (`09:00 AM`). |
| **TC-WS-002** | Create modal opens and marks required fields | Opens the "Create Work Shift" popup, checks red `*` stars on Company, Location, Department, Shift Name, Start Time, and End Time, and closes with `Esc`. |
| **TC-WS-003** | Empty form cannot be submitted | Opens the Create popup without filling anything and verifies the system blocks submission (button stays disabled or shows errors without sending data). |
| **TC-WS-004** | Negative numbers are not allowed for Break/Grace time | Enters a negative number (`-15`) in Break Duration and checks that the form rejects it with an error message. |
| **TC-WS-005** | Filling valid shift details works properly | Types a valid Shift Name into the Create popup, confirms the input accepts the value, and checks the create API contract when submitted. |
| **TC-WS-006** | Edit popup loads existing shift information | Clicks Edit on an existing shift row and verifies the popup opens with the current shift name already filled in. |
| **TC-WS-007** | Delete asks for confirmation first | Clicks Delete on a shift row and verifies a "Confirm / Are you sure?" warning popup appears before anything is deleted. |
| **TC-WS-008** | Page runs cleanly with no hidden errors | Checks the browser console to make sure there are zero JavaScript crashes or critical errors on the WorkShifts page. |
| **TC-WS-V1-001** | Page title & minimized Filters by default | Verifies `"Work Shifts"` heading and Filters starts collapsed with expand toggle. |
| **TC-WS-V1-002** | Company (`*`) filter auto-select & dropdown search | Checks Company pre-selection, full company list, and dropdown search filtering. |
| **TC-WS-V1-003** | Location filter Search & Load More pagination | Verifies Company locations load dynamically with both Search and Load More (`locations_page=2`). |
| **TC-WS-V1-004** | Department filter reloads table via API | Picks Department filter and verifies `GET /workshifts/fetch-all/` query parameters. |
| **TC-WS-V1-005** | Reset button disabled/enabled lifecycle | Confirms Reset is disabled when no extra filter is active and enables once a filter is selected. |
| **TC-WS-V1-006** | Feature Audit History modal & API hit | Clicks Feature Audit History and verifies `GET /workshifts/model-history/`. |
| **TC-WS-V1-007** | Create modal 11 fields, Cancel & POST API | Checks all 11 Create fields, Cancel dismiss, and valid `POST /workshifts/create/`. |
| **TC-WS-V1-008** | List header count, Search & all 10 columns | Verifies table title, record count, debounced Search hitting API, and all 10 table columns. |
| **TC-WS-V1-009** | Row click opens Work Shift Details page | Clicks shift row and confirms navigation to `/attendance/workshifts/:id` + `GET /details/`. |
| **TC-WS-V1-010** | Row Actions menu triggers View, History & Delete | Opens row Actions menu and verifies View, Record Audit History, and Delete APIs. |
| **TC-WS-V1-011** | Details page 11 specifications & Back button | Verifies Details title, all 11 shift specifications, and Back returning to list. |
| **TC-WS-V1-012** | Details Actions menu (Edit, History & Delete) | Checks Details Actions opens Edit, Record Audit History, and Delete hitting exact APIs. |
| **TC-WS-V1-013** | Details Assigned Employees table, Search & Pagination | Verifies Assigned Employees title, count, 5 columns, search API, and pagination API. |
| **TC-WS-V1-014** | Main list Page 2 pagination & zero console errors | Clicks Page `2` (`page=2`) and confirms page 2 loads cleanly with zero console errors. |
| **TC-WS-V3-001** | Empty shift list renders clean empty state | Mocks `results: []` and confirms clean empty-state message without crashing. |
| **TC-WS-V3-002** | HTTP 500 fetch & HTTP 400 create error handling | Simulates server `500` on load and `400` on create and verifies graceful UI stability. |
| **TC-WS-V3-003** | Unauthenticated user redirect to `/auth/sign-in` | Visits `/attendance/workshifts` without auth session and verifies redirect to Sign-In. |
| **TC-WS-V3-004** | Read-only user RBAC hides Create button | Logs in as view-only non-superuser and confirms list renders while Create is hidden. |
| **TC-WS-V3-005** | Mobile & Tablet responsive check | Verifies `375x812` and `768x1024` viewports render cleanly with zero horizontal overflow. |
| **TC-WS-V3-006** | Strict `"Workshifts List"` table title & 1 table | Verifies main list card header strictly shows `"Workshifts List"` and renders 1 visible table. |
| **TC-WS-V3-007** | Strict Details 2-card titles & 1 employees table | Verifies `"Work Shift Specifications"` and `"Assigned Employees"` card titles on Details page. |
| **TC-WS-V3-008** | Responsive check: all Mobile & Tablet sizes | Verifies `360px`–`1024px` Mobile & Tablet screens have zero horizontal overflow. |
| **TC-WS-V3-009** | Responsive check: 12" to 16" Laptop sizes | Verifies 12"–16" Laptop viewports have zero horizontal overflow. |
| **TC-WS-V3-010** | Responsive check: 24" to 4K Desktop Monitors | Verifies 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K monitors have zero horizontal overflow. |
| **TC-WS-V3-011** | Permission Denied (`view=false`) guard | Authenticated user without `view` sees `Access Denied` and zero workshift rows are exposed. |
| **TC-WS-V3-012** | Rows-per-page (`50`), chip `×` clear & Company cascade | Changes Rows per page (`page_size=50`), removes collapsed Location chip (`×`), and verifies switching Company cascade-clears stale `location_id`. |
| **TC-WS-V3-013** | Create modal placeholders & `Esc` / `×` dismiss | Verifies Shift Name placeholder and clean modal close via `Escape` key and header `×` button with zero `POST` calls. |
| **TC-WS-V3-014** | Loading spinners under delayed API responses | Holds `fetch-all` and `details` pending, verifies loading spinners appear, releases them, and confirms data renders cleanly. |
| **TC-WS-V3-015** | Night Shift toggle (`is_night_shift: true`) | Checks `Night Shift` in Create modal and verifies `POST /workshifts/create/` sends `is_night_shift: true, flexible_hours: false`. |
| **TC-WS-V3-016** | Details Edit (`PATCH 400`) & Delete (`DELETE 500`) resilience | Simulates HTTP `400` on Edit and HTTP `500` on Delete on the details page and confirms zero client-side crashes. |
| **TC-WS-V3-017** | Double-submit lock, `400` input preservation & whitespace guard | Prevents duplicate `POST` on slow save, keeps typed inputs on HTTP `400`, rejects whitespace-only Shift Name, and verifies feedback toast. |
| **TC-WS-V3-018** | Zero stale Edit→Create state, Page 2→1 reset, Reload & Back | Verifies clean Create form after Edit, filter resetting Page 2 to Page 1, Hard Reload (`F5`) preserving URL filters, and Browser Back returning from Details. |

---

## How to Run Only WorkShifts Tests

```powershell
cd 'e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance'
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3000" -Feature "01_workshifts"
```
