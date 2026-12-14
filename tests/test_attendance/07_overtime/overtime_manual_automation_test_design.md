# Overtime Management — Manual & Automated Frontend Test Design

## 1. Module Overview
- **Module:** Attendance → **Overtime Management** (`/attendance/overtime`) — Tabbed Hub hosting **Overtime Type** (`?tab=overtime-type`) and **Overtime Record** (`?tab=overtime-record`) + Details route `/attendance/overtime-record/[id]`.
- **RBAC Feature Keys:** Parent `overtime` (`view`) + `overtime-type` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`) + `overtime-record` (`view`, `create`, `update`, `delete`, `approve`, `audit-view`, `audit-view-model`).
- **Testing Standard:** 100% Mocked Frontend Playwright Automation following `ATTENDANCE_GOLD_STANDARD_CHECKLIST.md`.

## 2. Exact Baseline API Contract Whitelist (16 Endpoints)
- **Overtime Type (`/api/service_attendance/overtime-type/`):** `GET utils/`, `GET fetch-all/`, `POST create/`, `PATCH {id}/update/`, `DELETE {id}/delete/` (200 JSON), `GET {id}/history/`, `GET model-history/`.
- **Overtime Record (`/api/service_attendance/overtime-record/`):** `GET utils/`, `GET fetch-all/`, `GET {id}/detail/` *(singular!)*, `POST create/`, `PATCH {id}/update/`, `DELETE {id}/delete/` (200 JSON), `PATCH {id}/approve/`, `GET {id}/history/`, `GET model-history/`.

## 3. Test Case Registry (26 Automated Tests)
- **Suite 1 (`TC-OT-001` to `TC-OT-008` — 8 Tests):** Hub heading & 2 tabs, Overtime Type filters/Audit History, Create modal validation & placeholders & `Esc`/`×`, 8 columns + Search, View modal + Row Actions, Edit + Record History, Delete + Page 2 + Rows-per-page `50`, and Hub Tab Switching (`?tab=` + company preservation).
- **Suite 2 (`TC-OT-009` to `TC-OT-016` — 8 Tests):** Overtime Record filters + chip `×` + Audit History, 9 columns + currency + Search + Page 2, Add Overtime Record validation & POST, status-gated Delete (`PENDING` only) + History, Row Click → Details (`/detail/`) + Back, Details Edit (`PATCH`), Details Approve (`PATCH /approve/`), and Details Reject (mandatory remarks + `Action & Remarks Log` card).
- **Suite 3 (`TC-OT-V3-001` to `TC-OT-V3-010` — 10 Tests):** Empty states (both tabs), HTTP `500`/`400` error resilience, Promise-gated loading spinners, Unauthenticated redirect, Permission Denied (`view=false`), Read-Only RBAC (unauthorized tab hidden), Strict `"Overtime List"` header + 1 table, and 14-device responsive matrix.
