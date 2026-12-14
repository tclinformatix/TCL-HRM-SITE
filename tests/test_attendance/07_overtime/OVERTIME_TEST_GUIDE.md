# Overtime Management — Automation Test Guide (28 Tests)

Plain-English summary of every automated test in [`overtime_all.spec.js`](./overtime_all.spec.js).

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :--- | :--- | :--- |
| 1 | `TC-OT-001` | Verifies `"Overtime Management"` heading, exact 2 tabs (`Overtime Type` active, `Overtime Record` inactive), minimized Filters, and initial `GET /overtime-type/` APIs. |
| 2 | `TC-OT-002` | Verifies Overtime Type Company (`*`) switch (`company_id=2`) and Feature Audit History modal (`GET /overtime-type/model-history/`). |
| 3 | `TC-OT-003` | Verifies Add Overtime Type modal fields, placeholders, `Esc`/`×` dismiss, empty & `rate_multiplier > 10` validation, and `POST /overtime-type/create/`. |
| 4 | `TC-OT-004` | Verifies Overtime Type count (`25 records`), all 8 columns, calculation badges, multiplier, Active/Inactive badges, and Search hitting `GET /overtime-type/fetch-all/`. |
| 5 | `TC-OT-005` | Verifies clicking Overtime Type row opens `"Overtime Type Details"` modal and Row Actions shows `View`, `Edit`, `Record Audit History`, and `Delete`. |
| 6 | `TC-OT-006` | Verifies Overtime Type Row Actions → `Edit` submits `PATCH /11/update/` and `Record Audit History` hits `GET /11/history/`. |
| 7 | `TC-OT-007` | Verifies Overtime Type Delete (Cancel aborts + Confirm `DELETE /11/delete/`), Page `2`, and `Rows per page: 50`. |
| 8 | `TC-OT-008` | Verifies switching between `"Overtime Type"` and `"Overtime Record"` hub tabs updates `?tab=`, swaps active state, and loads both tables. |
| 9 | `TC-OT-009` | Verifies Overtime Record minimized Filters, Status filter, collapsed chip (`×`) removal, and Feature Audit History (`GET /overtime-record/model-history/`). |
| 10 | `TC-OT-010` | Verifies Overtime Record count (`25 records`), all 9 columns, currency formatting, status badges, Search, and Page `2`. |
| 11 | `TC-OT-011` | Verifies Add Overtime Record required fields, `hours_worked > 24` validation, Employee/Type/Pay Period selection, and `POST /overtime-record/create/`. |
| 12 | `TC-OT-012` | Verifies Overtime Record `Delete` is hidden on `APPROVED` rows, executes `DELETE /601/delete/` on `PENDING` rows, and opens Record Audit History (`GET /601/history/`). |
| 13 | `TC-OT-013` | Verifies clicking Overtime Record row opens `/attendance/overtime-record/601`, hits `GET /601/detail/`, renders cards, and Back returns to hub. |
| 14 | `TC-OT-014` | Verifies Overtime Record Details `Edit` opens modal with disabled employee field and updates via `PATCH /601/update/`. |
| 15 | `TC-OT-015` | Verifies Overtime Record Details `Approve` opens modal and submits `{ status: 'APPROVED', remarks }` via `PATCH /601/approve/`. |
| 16 | `TC-OT-016` | Verifies Overtime Record Details `Reject` requires mandatory remarks (`PATCH /601/approve/`) and Approved record renders `"Action & Remarks Log"` card. |
| 17 | `TC-OT-V3-001` | Verifies empty lists on both Overtime Type and Overtime Record tabs render cleanly. |
| 18 | `TC-OT-V3-002` | Verifies HTTP `500` on list and HTTP `400` on Create are handled gracefully without crashing. |
| 19 | `TC-OT-V3-003` | Verifies loading spinners appear under delayed list & detail API responses and clear once loaded. |
| 20 | `TC-OT-V3-004` | Verifies unauthenticated user visiting `/attendance/overtime` redirects to `/auth/sign-in`. |
| 21 | `TC-OT-V3-005` | Verifies authenticated user with `overtime: view=false` sees `Access Denied` and zero rows. |
| 22 | `TC-OT-V3-006` | Verifies read-only user sees Overtime Type rows while unauthorized `Overtime Record` tab and `Add Overtime Type` button are hidden. |
| 23 | `TC-OT-V3-007` | Verifies table card header strictly displays `"Overtime List"` with exactly 1 visible table. |
| 24 | `TC-OT-V3-008` | Verifies zero horizontal overflow across Mobile & Tablet viewports (`360px`–`1024px`). |
| 25 | `TC-OT-V3-009` | Verifies zero horizontal overflow across 12", 13", 14", 15", and 16" Laptop screens. |
| 26 | `TC-OT-V3-010` | Verifies zero horizontal overflow across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors. |
| 27 | `TC-OT-V3-011` | Verifies Overtime Record Details blocks whitespace-only Reject remarks and stays stable on `PATCH 400` Approve error. |
| 28 | `TC-OT-V3-012` | Verifies Edit→Create zero stale state leak, HTTP `400` data preservation, double-submit lock, and Browser Back from Details to Hub. |

```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance"
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "07_overtime/overtime_all.spec.js"
```
