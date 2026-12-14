# My Regularization Request — Automation Test Guide (27 Tests)

Plain-English summary of every automated test in [`my_regularization_request_all.spec.js`](./my_regularization_request_all.spec.js).

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 1 | `TC-MR-001` | Verifies `"My Regularization Request"` heading, minimized-by-default Filters with expand toggle, and initial `GET /utils/` + `GET /fetch-all/`. |
| 2 | `TC-MR-002` | Verifies Company (`*`) pre-selection, multi-company dropdown search, and switching company hitting `GET /fetch-all/?company_id=2`. |
| 3 | `TC-MR-003` | Verifies Requested Status & Status dropdown filters load from `/utils/` and filter table via `requested_status` & `status` query params. |
| 4 | `TC-MR-004` | Verifies Start Date & End Date pickers select valid past dates and pass `start_date` & `end_date` to `GET /fetch-all/`. |
| 5 | `TC-MR-005` | Verifies Reset button disabled/enabled lifecycle, collapsed filter chip (`×`) removal, and Company switch cascading filter reset. |
| 6 | `TC-MR-006` | Verifies Feature Audit History button opens modal, hits `GET /model-history/`, displays audit entries, and closes cleanly. |
| 7 | `TC-MR-007` | Verifies `New Request` disables Submit before Date, fetches attendance (`GET /fetch-attendance/`), excludes `on_leave`/`half_day`, checks placeholders, and closes via `Esc`/`×`. |
| 8 | `TC-MR-008` | Verifies `New Request` handles `404` attendance error, blocks empty required fields, submits exact `POST /create/` payload, and redirects to details. |
| 9 | `TC-MR-009` | Verifies table count (`25 records`), all 8 columns, status badges, `Casual Leave` display, Page `2` (`page=2`), and `Rows per page: 50` (`page_size=50`). |
| 10 | `TC-MR-010` | Verifies Row Actions shows `Delete` ONLY on `can_delete=true` Draft row (hidden on Approved), executes `DELETE /401/delete/`, and opens `Record Audit History`. |
| 11 | `TC-MR-011` | Verifies clicking a Draft row navigates to `/attendance/my-regularization-request/401`, renders both cards including `Reason`, and Back returns to list. |
| 12 | `TC-MR-012` | Verifies Details page `Edit` opens pre-filled `"Edit Regularization Request"`, closes via `Esc`, validates empty `Reason`, and updates via `PATCH /401/update/`. |
| 13 | `TC-MR-013` | Verifies Details page `Submit` confirmation cancels without `PATCH` and confirms via `PATCH /401/submit/`. |
| 14 | `TC-MR-014` | Verifies Approved Details (`id=402`) displays `"Approval & Review Details"` card (`Reviewed By`, `Reviewer Comments`) and hides `Submit`, `Edit`, and `Delete`. |
| 15 | `TC-MR-V3-001` | Verifies empty list (`results: []`) renders a clean empty-state message without crashing. |
| 16 | `TC-MR-V3-002` | Verifies HTTP `500` on list fetch and HTTP `400` on `POST /create/` are handled gracefully without crashing. |
| 17 | `TC-MR-V3-003` | Verifies loading spinners appear under delayed `fetch-all` and `details` API responses and clear once loaded. |
| 18 | `TC-MR-V3-004` | Verifies unauthenticated user visiting `/attendance/my-regularization-request` redirects to `/auth/sign-in`. |
| 19 | `TC-MR-V3-005` | Verifies authenticated user with `view=false` sees `Access Denied` and zero rows are exposed. |
| 20 | `TC-MR-V3-006` | Verifies read-only user (`view=true` only) sees list & details while `New Request`, `Feature Audit History`, and Details `Submit`/`Edit`/`Delete` are hidden. |
| 21 | `TC-MR-V3-007` | Verifies list table card header strictly displays `"My Regularization Request List"` with exactly 1 visible table. |
| 22 | `TC-MR-V3-008` | Verifies details page displays `"Regularization Request Details"` heading and all 3 section cards for an approved record. |
| 23 | `TC-MR-V3-009` | Verifies zero horizontal overflow across all Mobile & Tablet viewports (`360px`–`1024px`). |
| 24 | `TC-MR-V3-010` | Verifies zero horizontal overflow across 12", 13", 14", 15", and 16" Laptop screens. |
| 25 | `TC-MR-V3-011` | Verifies zero horizontal overflow across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors. |
| 26 | `TC-MR-V3-012` | Verifies Pending Details opens Signatory Approvals modal and Draft Details Delete removes record and redirects back to list. |
| 27 | `TC-MR-V3-013` | Verifies whitespace-only Reason rejection, HTTP `400` preserves typed Reason, Hard Reload preserves list, and Browser Back returns from Details. |

```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance"
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "08_my_regularization_request/my_regularization_request_all.spec.js"
```
