# Record Attendance — Manual & Automated Frontend Test Design

## 1. Module Overview
- **Module:** Attendance → **Attendance Records** (`/attendance/record-attendance`)
- **RBAC Feature Key:** `record-attendance` (`view`, `update`, `export`, `excel_export`, `lock_unlock_attendance`, `audit-view`, `audit-view-model`)
- **Base API Path:** `/api/service_attendance/attendance-records/` (**plural** `attendance-records`)
- **Testing Standard:** 100% Mocked Frontend Playwright Automation following `ATTENDANCE_GOLD_STANDARD_CHECKLIST.md`.

## 2. Whitelisted API Contracts
- `GET /utils/`, `GET /list-attendance-records/`, `GET /{id}/detail/`, `GET /analytics/`, `GET /ingest-health/`
- `POST /sync-biotime/`, `PATCH /lock-attendance/`, `PATCH /unlock-attendance/`
- `GET /employee-{daily|weekly|monthly}-report/`, `GET /employee-{daily|weekly|monthly|custom-range}-{pdf|excel}/`
- `GET /company-{daily|monthly-summary|monthly-calendar|custom-range}-{pdf|excel}/` (calendar Excel returns 202 queued JSON)
- `GET /{id}/history/`, `GET /model-history/`

## 3. Test Case Registry (25 Automated Tests)
- **Suite 1 (`TC-RA-001` to `TC-RA-015` — 15 Tests):** Heading, minimized Filters, Company/Location/Department/Status/Date filters, Reset + collapsed chip `×` + Company cascading reset, Show/Hide Analytics (6 KPI cards), Sync BioTime modal (`Esc`/`×`/POST), Lock & Unlock modals (`PATCH`), Company Export Reports (4 cards, Daily PDF + Monthly Calendar Excel 202), Feature Audit History, 10 table columns + Search + Pagination + Rows-per-page `50`, Punches/Remarks `NotesModal` (`GET /detail/`), Employee Reports (Daily + PDF + Monthly), Record Audit History, and Unhealthy Ingest Health Banner.
- **Suite 2 (`TC-RA-V3-001` to `TC-RA-V3-010` — 10 Tests):** Empty state, HTTP `500`/`400` error resilience, Promise-gated loading spinners, Unauthenticated redirect, Permission Denied (`view=false`), Read-Only RBAC, Strict `"Attendance Records"` header + 1 table, and 14-device responsive matrix.
