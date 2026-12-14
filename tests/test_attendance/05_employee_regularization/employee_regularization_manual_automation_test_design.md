# Employee Regularization — Manual & Automated Frontend Test Design

## 1. Module Overview
- **Module:** Attendance → **Employee Regularization**
- **Routes:**
  - List: `/attendance/employee-regularization` (`Employee Regularization Requests`)
  - Details: `/attendance/employee-regularization/[id]` (`Employee Regularization Details`)
- **RBAC Feature Key:** `attendance-regularization` (`view`, `update`, `audit-view`, `audit-view-model`)
- **Testing Standard:** 100% Mocked Frontend Playwright Automation following `ATTENDANCE_GOLD_STANDARD_CHECKLIST.md`.

## 2. Exact Baseline API Contract Whitelist (11 Endpoints)
| # | Method | Exact Path | Purpose |
| :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/service_attendance/employee-regularization/utils/` | Companies, attendance choices, status choices, and company leave types |
| 2 | `GET` | `/api/service_attendance/employee-regularization/fetch-all/` | Paginated/filtered/searched regularization requests |
| 3 | `GET` | `/api/service_attendance/employee-regularization/{id}/details/` | Full regularization, attendance, approval, and signatory details |
| 4 | `PATCH` | `/api/service_attendance/employee-regularization/{id}/update/` | Save HR/Manager review decision (Present / Late / Half Day / On Leave) |
| 5 | `DELETE` | `/api/service_attendance/employee-regularization/{id}/delete/` | Defined in API client (not exposed in UI) |
| 6 | `GET` | `/api/service_attendance/employee-regularization/{id}/history/` | Record Audit History |
| 7 | `GET` | `/api/service_attendance/employee-regularization/model-history/` | Feature Audit History |
| 8 | `POST` | `/api/signatory/{pk}/approve/` | Signatory layer Approve |
| 9 | `POST` | `/api/signatory/{pk}/reject/` | Signatory layer Reject (mandatory comment) |
| 10 | `POST` | `/api/signatory/override-approve/` | Signatory Override Approve |
| 11 | `POST` | `/api/signatory/override-reject/` | Signatory Override Reject (mandatory comment) |

## 3. Test Coverage Registry (26 Automated Tests)
- **Suite 1 (`TC-ER-001` to `TC-ER-015` — 15 Tests):** Heading, minimized Filters, Company/Requested Status/Status/Start Date/End Date filters, Reset + collapsed chip `×` + Company cascading reset, Feature Audit History, 8 table columns + badges + Search + Pagination + Rows-per-page `50`, Row Click → Details + Back, Row Actions (`View`, `Record Audit History`), Approved Details 3 cards (`can_edit: false`), Review Modal (Present + On Leave conditional Leave Type + placeholders + `Esc`/`×`), and Signatory Approvals (Approve, Reject mandatory comment, Override Approve, Override Reject, Signatory History).
- **Suite 2 (`TC-ER-V3-001` to `TC-ER-V3-011` — 11 Tests):** Empty state, HTTP `500`/`400` error resilience, Promise-gated loading spinners, Unauthenticated redirect, Permission Denied (`view=false`), Read-Only RBAC, Strict `"Employee Regularization List"` header + 1 table, Strict `"Employee Regularization Details"` heading + 3 cards, and 14-device responsive matrix.
