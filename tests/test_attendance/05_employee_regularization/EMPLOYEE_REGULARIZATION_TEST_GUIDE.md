# Employee Regularization — Automation Test Guide (28 Tests)

Plain-English summary of every automated test in [`employee_regularization_all.spec.js`](./employee_regularization_all.spec.js).

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 1 | `TC-ER-001` | Verifies `"Employee Regularization Requests"` heading, minimized-by-default Filters with expand toggle, and initial `GET /utils/` + `GET /fetch-all/`. |
| 2 | `TC-ER-002` | Verifies Company (`*`) filter pre-selection, multi-company list, dropdown search, and switching company hitting `GET /fetch-all/?company_id=2`. |
| 3 | `TC-ER-003` | Verifies Requested Status & Status filters load options from `/utils/` and filter table via `requested_status` & `status` query params. |
| 4 | `TC-ER-004` | Verifies Start Date & End Date pickers select valid past dates and pass `start_date` & `end_date` to `GET /fetch-all/`. |
| 5 | `TC-ER-005` | Verifies Reset button disabled/enabled lifecycle, collapsed filter chip (`×`) clear, and Company switch cascading filter reset. |
| 6 | `TC-ER-006` | Verifies Feature Audit History button opens modal, hits `GET /model-history/`, renders audit data, and closes cleanly. |
| 7 | `TC-ER-007` | Verifies table count (`25 records`), all 8 columns, status badges, `On Leave` leave type, search placeholder, and Search hitting `GET /fetch-all/?...search=...`. |
| 8 | `TC-ER-008` | Verifies Pagination Page `2` (`page=2`) and `Rows per page: 50` (`page_size=50`) hit `GET /fetch-all/` and render Page 2. |
| 9 | `TC-ER-009` | Verifies clicking a table row navigates to `/attendance/employee-regularization/301`, hits `GET /301/details/`, displays details cards, and Back returns to list. |
| 10 | `TC-ER-010` | Verifies Row Actions menu displays `View` & `Record Audit History` (no Delete) and Record History modal hits `GET /301/history/` and renders audit entry details. |
| 11 | `TC-ER-011` | Verifies Approved Details (`id=302`, `can_edit: false`) renders all 3 cards including `Approval & Review Details`, hides Edit, and promotes Record Audit History. |
| 12 | `TC-ER-012` | Verifies Review modal placeholders, `Esc`/`×` dismiss without `PATCH`, and submitting Present decision hits `PATCH /301/update/` with exact payload. |
| 13 | `TC-ER-013` | Verifies Review modal switching Approved Status to `On Leave` hides time inputs, requires `Leave Type *`, and submits leave payload via `PATCH /301/update/`. |
| 14 | `TC-ER-014` | Verifies Signatory Approvals modal expands Layer 1, blocks Reject without comment, and submits Reject & Approve hitting `/api/signatory/501/reject/` & `/approve/`. |
| 15 | `TC-ER-015` | Verifies Signatory Override Approve, Override Reject, and Signatory History modal hit `/api/signatory/override-approve/` & `/override-reject/`. |
| 16 | `TC-ER-V3-001` | Verifies empty list (`results: []`) renders a clean empty-state message without crashing. |
| 17 | `TC-ER-V3-002` | Verifies HTTP `500` on list fetch and HTTP `400` on `PATCH /update/` are handled gracefully with zero white-screen crash. |
| 18 | `TC-ER-V3-003` | Verifies loading spinners appear under delayed `fetch-all` and `details` API responses and clear once loaded. |
| 19 | `TC-ER-V3-004` | Verifies unauthenticated user visiting `/attendance/employee-regularization` redirects to `/auth/sign-in`. |
| 20 | `TC-ER-V3-005` | Verifies authenticated user with `view=false` sees `Access Denied` and zero rows are exposed. |
| 21 | `TC-ER-V3-006` | Verifies read-only user (`view=true` only) sees list & details while Feature Audit History and Edit actions are hidden. |
| 22 | `TC-ER-V3-007` | Verifies list table card header strictly displays `"Employee Regularization List"` with exactly 1 visible table. |
| 23 | `TC-ER-V3-008` | Verifies details page displays `"Employee Regularization Details"` heading and all 3 section cards for an approved record. |
| 24 | `TC-ER-V3-009` | Verifies zero horizontal overflow across all Mobile & Tablet viewports (`360px`–`1024px`). |
| 25 | `TC-ER-V3-010` | Verifies zero horizontal overflow across 12", 13", 14", 15", and 16" Laptop screens. |
| 26 | `TC-ER-V3-011` | Verifies zero horizontal overflow across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors. |
| 27 | `TC-ER-V3-012` | Verifies HR override review (`can_hr_edit: true`) enables Edit and populated `signatory_history` renders timeline entries. |
| 28 | `TC-ER-V3-013` | Verifies filter resets Page 2 to Page 1, Hard Reload preserves URL filters, Browser Back returns from Details, and network abort stays crash-free. |

```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance"
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "05_employee_regularization/employee_regularization_all.spec.js"
```
