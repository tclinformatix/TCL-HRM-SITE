# My Regularization Request — Manual & Automated Frontend Test Design (Gold Standard)

- **Module:** Attendance → My Regularization Request (`08_my_regularization_request`)
- **Routes:**
  - List: `/attendance/my-regularization-request`
  - Details: `/attendance/my-regularization-request/[id]`
- **RBAC Feature Key:** `attendance-regularization-request` (`view`, `create`, `update`, `delete`, `submit`, `audit-view`, `audit-view-model`)
- **Spec File:** [`my_regularization_request_all.spec.js`](./my_regularization_request_all.spec.js) (**25 Automated Tests**, 100% Mocked)

---

## 1. Strict API Contract Whitelist (Singular Base Path)

All frontend calls must match ONLY the exact singular `/api/service_attendance/my-regularization-request/` contracts below (any mismatch or plural path fails `afterEach`):

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/service_attendance/my-regularization-request/utils/` | Companies, attendance choices, status options, and leave types |
| `GET` | `/api/service_attendance/my-regularization-request/fetch-all/` | Paginated list with `company_id`, `page`, `page_size`, `requested_status`, `status`, `start_date`, `end_date` |
| `GET` | `/api/service_attendance/my-regularization-request/fetch-attendance/` | Lookup employee's attendance record for selected `company_id` & `date` inside Create modal |
| `GET` | `/api/service_attendance/my-regularization-request/{id}/details/` | Single request detail view (nested `employee_details`, `attendance_details`, `regularization_details`, `approval_details`) |
| `POST` | `/api/service_attendance/my-regularization-request/create/` | Submit new regularization request (`attendance_record_id`, `date`, `reason`, `requested_status`, times) |
| `PATCH` | `/api/service_attendance/my-regularization-request/{id}/update/` | Update Draft request from Details page (`requested_status`, times, `reason`) |
| `PATCH` | `/api/service_attendance/my-regularization-request/{id}/submit/` | Submit Draft request for approval from Details page |
| `DELETE` | `/api/service_attendance/my-regularization-request/{id}/delete/` | Delete Draft request (only when `can_delete === true`) |
| `GET` | `/api/service_attendance/my-regularization-request/{id}/history/` | Record-level audit history modal |
| `GET` | `/api/service_attendance/my-regularization-request/model-history/` | Feature-level audit history modal |

---

## 2. Complete Test Case Matrix (25 Tests)

| # | Test ID | Category | Coverage Scope |
| :--- | :--- | :--- | :--- |
| 1 | `TC-MR-001` | Page & Filters | `"My Regularization Request"` heading, Filters minimized by default + expand toggle, initial `GET /utils/` & `GET /fetch-all/` with Bearer auth. |
| 2 | `TC-MR-002` | Company Filter | Company (`*`) pre-selection, multi-company dropdown search, switching to Company 2 hitting `fetch-all/?company_id=2`. |
| 3 | `TC-MR-003` | Status Filters | `Requested Status` & `Status` options from `/utils/` and exact query params (`requested_status`, `status`). |
| 4 | `TC-MR-004` | Date Filters | `Start Date` & `End Date` pickers selecting valid past dates and passing `start_date` & `end_date`. |
| 5 | `TC-MR-005` | Reset & Chips | Reset button disabled/enabled lifecycle, collapsed filter chip (`×`) removal, and Company switch cascading filter reset. |
| 6 | `TC-MR-006` | Feature History | `Feature Audit History` modal hits `GET /model-history/`, displays entries, and closes cleanly. |
| 7 | `TC-MR-007` | Create Modal UI | `New Request` disables Submit before Date, hits `GET /fetch-attendance/`, renders `"Current Attendance"` banner, excludes `on_leave`/`half_day`, checks placeholders, closes via `Esc`/`×`/Cancel. |
| 8 | `TC-MR-008` | Create Flow | Handles `404` attendance lookup alert, enforces required Status & Reason, submits exact `POST /create/` payload, and redirects to `/attendance/my-regularization-request/499`. |
| 9 | `TC-MR-009` | Table & Paging | Record count (`25 records`), all 8 columns (`#`, `Employee`, `Date`, `Current Attendance`, `Requested Attendance`, `Requested On`, `Status`, `Actions`), status badges, `Casual Leave`, Page `2`, and `Rows per page: 50`. |
| 10 | `TC-MR-010` | Row Actions | `Delete` shown ONLY on `can_delete: true` Draft row (hidden on Approved), Delete Cancel/Confirm (`DELETE /401/delete/`), and `Record Audit History` (`GET /401/history/`). |
| 11 | `TC-MR-011` | Details View | Row click navigates to `/attendance/my-regularization-request/401`, renders `"Employee & Current Attendance"` & `"Requested Changes"` (including `Reason`), and `Back` returns to list. |
| 12 | `TC-MR-012` | Details Edit | Draft Details `Edit` opens pre-filled `"Edit Regularization Request"`, closes via `Esc`, validates empty `Reason`, and submits `PATCH /401/update/`. |
| 13 | `TC-MR-013` | Details Submit | Draft Details standalone `Submit` confirmation cancels cleanly without `PATCH` and confirms via `PATCH /401/submit/`. |
| 14 | `TC-MR-014` | Approved View | Approved Details (`id=402`) renders `"Approval & Review Details"` card (`Reviewed By`, `Reviewer Comments`) and hides `Submit`, `Edit`, and `Delete`. |
| 15 | `TC-MR-V3-001` | Empty State | Empty `results: []` displays clean empty-state message with zero crash. |
| 16 | `TC-MR-V3-002` | Error Resilience | HTTP `500` on list fetch & HTTP `400` on `POST /create/` keep UI stable without white-screen crash. |
| 17 | `TC-MR-V3-003` | Loading States | Promise-gated spinners appear under delayed `fetch-all` and `details` API responses and clear once loaded. |
| 18 | `TC-MR-V3-004` | Auth Guard | Unauthenticated visit redirects to `/auth/sign-in`. |
| 19 | `TC-MR-V3-005` | RBAC View Guard | `view=false` renders `Access Denied` with zero rows exposed. |
| 20 | `TC-MR-V3-006` | RBAC Read-Only | `view=true` only sees list & details while `New Request`, `Feature Audit History`, and Details `Submit`/`Edit`/`Delete` stay hidden. |
| 21 | `TC-MR-V3-007` | Strict Title | Table card header strictly displays `"My Regularization Request List"` with exactly `1` visible table. |
| 22 | `TC-MR-V3-008` | Strict Details | Details page displays `"Regularization Request Details"` heading and all `3` cards for an approved record. |
| 23 | `TC-MR-V3-009` | Responsive | Mobile & Tablet viewports (`360px`–`1024px`) — zero horizontal overflow. |
| 24 | `TC-MR-V3-010` | Responsive | Laptop viewports (`12"`–`16"`) — zero horizontal overflow. |
| 25 | `TC-MR-V3-011` | Responsive | Desktop Monitor viewports (`24"` FHD – `32"` 4K) — zero horizontal overflow. |
