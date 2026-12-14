# Company Holiday — Automation Test Guide (42 Tests)

Plain-English summary of every automated test in [`company_holiday_all.spec.js`](./company_holiday_all.spec.js).

## Suite 1 — Complete Feature, Modals, CRUD & API Contracts (17 Tests)

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 1 | `TC-CH-001` | Opens `/attendance/holiday`, verifies `"Holiday Management"` heading, exactly 2 hub tabs (`Company Holiday` active, `Employee Specific Holiday` inactive), minimized-by-default Filters panel, and initial `GET /utils/` + `GET /fetch-all/` API hits. |
| 2 | `TC-CH-002` | Verifies Company (`*`) filter pre-selects user company, lists & searches companies, and switching company calls `GET /fetch-all/?company_id=2` to reload holidays. |
| 3 | `TC-CH-003` | Verifies Location filter loads company locations via `GET /utils/?location=true`, supports Load More & dropdown Search, and filters holidays via `GET /fetch-all/?...location_id=11`. |
| 4 | `TC-CH-004` | Verifies Reset button is disabled by default, enables after selecting a Location, and clears the Location filter back to the full company holiday list. |
| 5 | `TC-CH-005` | Verifies clicking Feature Audit History opens the history modal, hits `GET /company-holiday/model-history/`, displays the Company Holiday change log (`2026`), and closes cleanly. |
| 6 | `TC-CH-006` | Verifies Add Holiday modal displays all required fields (`*`), pre-filled Company, default `"All Locations"`, Cancel closes cleanly, and empty submit is blocked with required-field errors without calling `POST /create/`. |
| 7 | `TC-CH-007` | Verifies selecting a specific Location inside Add Holiday modal (`Head Office - Dhaka`), blocking `End Date < Start Date`, and submitting a valid Yearly holiday via `POST /company-holiday/create/` with `location: 10`. |
| 8 | `TC-CH-008` | Verifies checking `Weekly` hides date fields, shows `Non-working Days *` pills, enforces mutual exclusivity with Monthly/Yearly, blocks empty weekday submit, and submits `POST /create/` with `is_recurring_weekly: true`. |
| 9 | `TC-CH-009` | Verifies table displays total count (`25 records`), all 8 columns, `One-time` / `Weekly` / `Monthly` / `Yearly` badges, `All Locations` fallback, weekday subtitle, formatted dates, truncated descriptions (`...`), and debounced Search hitting `GET /fetch-all/?...search=...`. |
| 10 | `TC-CH-010` | Verifies clicking a holiday row opens `"Holiday Details"` modal, hits `GET /company-holiday/101/details/`, displays full holiday details including `Date Range:` and Description, and closes cleanly. |
| 11 | `TC-CH-011` | Verifies row Actions menu displays `View`, `Edit`, `Record Audit History`, and `Delete`, and clicking `View` opens `"Holiday Details"` modal (`GET /101/details/`). |
| 12 | `TC-CH-012` | Verifies row Actions → `Edit` opens `"Edit Company Holiday"` pre-populated via `GET /101/details/`, Cancel aborts cleanly, empty Holiday Name is blocked, and updating Location (`Head Office - Dhaka`), Name, and Description saves via `PATCH /101/update/`. |
| 13 | `TC-CH-013` | Verifies row Actions → `Record Audit History` opens the record history modal, hits `GET /company-holiday/101/history/`, and renders actor (`Super Admin`), summary, and change count (`1 change`). |
| 14 | `TC-CH-014` | Verifies row Actions → `Delete` opens confirmation modal, Cancel aborts with zero API calls, and Confirm deletes via `DELETE /company-holiday/101/delete/`. |
| 15 | `TC-CH-015` | Verifies clicking Page `2` hits `GET /fetch-all/?...page=2` and changing the `Rows per page:` dropdown to `50` hits `GET /fetch-all/?...page_size=50`. |
| 16 | `TC-CH-016` | Verifies removing the collapsed Location filter chip (`×`) clears the Location filter cleanly, and switching Company cascade-clears an active Location filter without sending stale `location_id`. |
| 17 | `TC-CH-017` | Verifies creating both **One-time (Default)** and **Monthly** recurring holidays sends exact recurrence flags via `POST /company-holiday/create/`. |

## Suite 2 — Edge Cases, Auth, RBAC, Tabs, Strict Title, UX & 14-Device Responsiveness (18 Tests)

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 18 | `TC-CH-V3-001` | Verifies an empty holiday list (`results: []`) renders a clean empty-state message without crashing. |
| 19 | `TC-CH-V3-002` | Verifies HTTP `500` on `fetch-all` and HTTP `400` validation error on `create` are handled gracefully without a white screen. |
| 20 | `TC-CH-V3-003` | Verifies an unauthenticated user accessing `/attendance/holiday` is redirected to `/auth/sign-in`. |
| 21 | `TC-CH-V3-004` | Verifies a read-only user (`holiday: view`, `company-holiday: view` only) sees holidays while the unauthorized `Employee Specific Holiday` tab, `Add Holiday` button, and row `Edit`/`Delete` actions remain hidden. |
| 22 | `TC-CH-V3-005` | Verifies viewing a Weekly holiday shows `Non-Working Days: Friday, Saturday` and editing it pre-selects the weekday pills and submits toggled weekday updates via `PATCH /102/update/`. |
| 23 | `TC-CH-V3-006` | Verifies the table card header strictly displays `"Company Holidays List"` and renders exactly 1 visible data table. |
| 24 | `TC-CH-V3-007` | Verifies zero horizontal overflow and visible content across all Mobile & Tablet viewports (`360px` to `1024px`). |
| 25 | `TC-CH-V3-008` | Verifies zero horizontal overflow and visible content across 12", 13", 14", 15", and 16" Laptop screens. |
| 26 | `TC-CH-V3-009` | Verifies zero horizontal overflow and visible content across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors. |
| 27 | `TC-CH-V3-010` | Verifies clicking between `"Company Holiday"` and `"Employee Specific Holiday"` hub tabs switches active tab state, updates `?tab=` URL param, preserves `company_id=1`, and reloads Company Holiday cleanly on return. |
| 28 | `TC-CH-V3-011` | Verifies Create Holiday modal enforces `maxLength` caps (`150` chars on Holiday Name, `500` chars on Description) via both attributes and live keyboard input. |
| 29 | `TC-CH-V3-012` | Verifies Add Holiday and View Details modals close cleanly via both keyboard `Escape` key and the header close (`×`) button without sending unintended API calls. |
| 30 | `TC-CH-V3-013` | Verifies loading spinners appear cleanly while `fetch-all` and `details` API requests are pending and clear automatically once data resolves. |
| 31 | `TC-CH-V3-014` | Verifies Edit Holiday converts Dated (`Yearly`) → `Weekly` (`date: null, end_date: null`) and `Weekly` → Dated (`One-time`) with dynamic fields and validation. |
| 32 | `TC-CH-V3-015` | Verifies HTTP `400` on `PATCH /update/` and HTTP `500` on `DELETE /delete/` are handled gracefully without white-screen crash. |
| 33 | `TC-CH-V3-016` | Verifies an authenticated user with `view=false` sees `Access Denied` and zero holiday rows are rendered. |
| 34 | `TC-CH-V3-017` | Verifies clearing a saved Location (`Head Office - Dhaka`) in Edit modal restores `"All Locations"` placeholder and sends `location: null` via `PATCH /102/update/`. |
| 35 | `TC-CH-V3-018` | Verifies double-submit lock, Edit→Create zero stale state leak, whitespace-only Name rejection, HTTP `400` data preservation, and filter resetting Page 2 to Page 1. |

## Suite 3 — Employee Specific Holiday Tab Complete Suite (7 Tests)

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 36 | `TC-CH-ESH-001` | Verifies Employee Specific Holiday tab loads utils & list APIs, displays all columns & day badges, and keeps Filters minimized by default. |
| 37 | `TC-CH-ESH-002` | Verifies Employee Specific Holiday Location filter, Search, and Reset hit exact list API query params. |
| 38 | `TC-CH-ESH-003` | Verifies Add Employee Specific Holiday modal validates required `Employee *` & `Holiday Days *` and submits `POST /create-employee-specific-holidays/`. |
| 39 | `TC-CH-ESH-004` | Verifies Employee Specific Holiday Row Actions execute View, Edit (`PATCH`), Record Audit History (`GET`), and Delete (`DELETE`). |
| 40 | `TC-CH-ESH-005` | Verifies Employee Specific Holiday Bulk Update modal loads employees, selects days, and submits `POST /bulk-update/`. |
| 41 | `TC-CH-ESH-006` | Verifies Employee Specific Holiday Feature Audit History, empty state, and HTTP `500` error resilience work cleanly. |
| 42 | `TC-CH-ESH-007` | Verifies Employee Specific Holiday enforces strict API whitelist and blocks unauthorized `view=false` user with zero rows exposed. |

---

## How to Run
```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance"

# Run against Old Baseline (localhost:3000)
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3000" -Feature "04_company_holiday/company_holiday_all.spec.js"

# Run against Refactored Frontend (localhost:3001)
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "04_company_holiday/company_holiday_all.spec.js"
```
