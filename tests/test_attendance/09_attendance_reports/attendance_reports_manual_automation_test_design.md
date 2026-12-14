# Attendance Reports — Manual & Automated Frontend Test Design (Gold Standard)

- **Module:** Attendance → Attendance Reports (`09_attendance_reports`)
- **Route:** `/attendance/attendance-reports` (`?company=<id>&report=<slug>`)
- **Architecture:** Section-Spec Report Hub (`ReportCatalogue` → `ReportFilterPanel` → `ReportPreview` → `ReportExportBar`)
- **RBAC Feature Key:** `attendance-reports` (`view`, `export`)
- **Spec File:** [`attendance_reports_all.spec.js`](./attendance_reports_all.spec.js) (**20 Automated Tests**, 100% Mocked)

---

## 1. Strict API Contract Whitelist

All frontend requests must match ONLY the exact `/api/service_attendance/reports/` contracts below (plus the Next.js `/api/pdf-preview` proxy POST for `View PDF`):

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/service_attendance/reports/catalogue/list/` | Returns 3 report groups (`Registers`, `Position & Balance`, `Control & Exception`) and report filter schemas |
| `GET` | `/api/service_attendance/reports/catalogue/utils/` | Returns companies and company-scoped dropdown sources (`locations`, `departments`, `designations`, `exception_types`, `late_thresholds`) |
| `GET` | `/api/service_attendance/reports/attendance-register/preview/` | Section-spec preview payload for Daily Attendance Register (`cards`, `info`, grouped `table`, `note`, pagination) |
| `GET` | `/api/service_attendance/reports/attendance-summary/preview/` | Section-spec preview payload for Per-Employee Attendance Summary (`cards`, `info`, `breakdown`, 18-col `table`, `note`) |
| `GET` | `/api/service_attendance/reports/attendance-exception/preview/` | Section-spec preview payload for Attendance Exceptions (`cards`, `info`, `breakdown` with auto `Share` col, `table`, `note`) |
| `GET` | `/api/service_attendance/reports/<slug>/excel/` | Binary `.xlsx` workbook download with Bearer token & active filter params |
| `POST` | `/api/pdf-preview` | Next.js PDF proxy posting `path=/api/service_attendance/reports/<slug>/pdf/`, active `query`, and `token` into a new tab |

---

## 2. Complete Test Case Matrix (20 Tests)

| # | Test ID | Category | Coverage Scope |
| :--- | :--- | :--- | :--- |
| 1 | `TC-AR-001` | Report Catalogue | `"Attendance Reports"` & `"Report Catalogue"` headings, exact 3 groups & 3 clickable `.report-card` cards, `GET /catalogue/list/` & `GET /catalogue/utils/`. |
| 2 | `TC-AR-002` | Attendance Register | Opens `?report=attendance-register`, renders 7 KPI cards, `Report Parameters`, grouped 11-column `Daily Attendance` table (banner, subtotal, footer), `How to read this` note, `Back` returns to Catalogue. |
| 3 | `TC-AR-003` | Attendance Summary | Opens `?report=attendance-summary`, renders 7 KPI cards, `By Department` & `By Location` breakdowns, 18-column `Attendance by Employee` table, and note. |
| 4 | `TC-AR-004` | Attendance Exceptions | Opens `?report=attendance-exception` with default `late_threshold=1`, renders 6 KPI cards, `By Exception Type` (with auto `Share` column), `By Department`, 8-column `Exceptions` table, `Days Never Recorded`, and default active chip. |
| 5 | `TC-AR-005` | Filter Panel & Placeholders | Filters start minimized (collapsed) by default, expand showing Company, Location, Department, Designation, Employee Search (`Name or employee ID`), From Date (`DD-MM-YYYY`), and To Date (`DD-MM-YYYY`). |
| 6 | `TC-AR-006` | Filter Queries & Chips | Applying Location, Department, Employee Search, and From/To Dates hits `/preview/` with exact query params (`location`, `department`, `search`, `date_from`, `date_to`); collapsing and clicking chip (`×`) clears filter. |
| 7 | `TC-AR-007` | Exception Filters & Company | Filtering by `Exception Type` & `Late From (minutes)` sends `exception_type` & `late_threshold=15`; Company switch reloads `/catalogue/utils/?company_id=2` & `/preview/?company_id=2`. |
| 8 | `TC-AR-008` | Server Pagination | Clicking Next & Prev buttons on detail table pager hits `/preview/?...page=2` and `page=1` and updates visible rows. |
| 9 | `TC-AR-009` | Excel & PDF Export | `Download Excel` hits `GET /reports/attendance-register/excel/` with Bearer token; `View PDF` opens popup posting to `/api/pdf-preview` with `path=/api/service_attendance/reports/attendance-register/pdf/`. |
| 10 | `TC-AR-V3-001` | Empty State | Empty detail rows render `"No records match the selected filters."` cleanly. |
| 11 | `TC-AR-V3-002` | Error Resilience | HTTP `500` on `/preview/` shows `.alert-danger` error banner; HTTP `500` on Excel export stays stable without crashing. |
| 12 | `TC-AR-V3-003` | Loading Spinner | Promise-gated `/preview/` renders `"Building the report…"` spinner and clears once data loads. |
| 13 | `TC-AR-V3-004` | Invalid Date Input | Impossible date (`31-02-2026`) reverts cleanly on blur without sending invalid `date_from` to API. |
| 14 | `TC-AR-V3-005` | Auth Guard | Unauthenticated visit redirects to `/auth/sign-in`. |
| 15 | `TC-AR-V3-006` | RBAC View Guard | `attendance-reports: view=false` displays `Access Denied` with zero report cards. |
| 16 | `TC-AR-V3-007` | RBAC Export Guard | Read-only user (`view=true`, `export=false`) views Catalogue & Preview while BOTH `View PDF` and `Download Excel` buttons are hidden. |
| 17 | `TC-AR-V3-008` | Strict Headings | Enforces `"Attendance Reports"`, `"Report Catalogue"`, exact 3 cards, and active report title heading. |
| 18 | `TC-AR-V3-009` | Responsive | Mobile & Tablet viewports (`360px`–`1024px`) — zero horizontal overflow on both Catalogue and Report Preview. |
| 19 | `TC-AR-V3-010` | Responsive | Laptop viewports (`12"`–`16"`) — zero horizontal overflow. |
| 20 | `TC-AR-V3-011` | Responsive | Desktop Monitor viewports (`24"` FHD – `32"` 4K) — zero horizontal overflow. |
