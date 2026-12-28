# Manual Attendance — Manual & Automation Test Design

## 1. Page Header
- The top of the page must display the title **Manual Attendance**.

## 2. Filter Section
- The filter section must load correctly with an expand/collapse option.
- The search option inside filter dropdowns must work accurately.
- When a filter dropdown has a large dataset, a **Load More** option displaying the remaining/loaded count must be available.
- **Company (`*`) Filter:**
  - Must be marked as mandatory with `*`.
  - Must automatically select the user's company by default (or load via `?company=1`).
  - If multiple companies are available, the dropdown must list all available companies and support dropdown search.
- **Date Filter:**
  - Must default to today's date (Dhaka timezone) and cannot be cleared to empty (resets to today).
  - Changing the date must call `GET /api/service_attendance/manual-attendance/list-employees/` with the updated `date`.
- **Location Filter:**
  - Must load locations dynamically based on the selected company via `GET /api/service_attendance/manual-attendance/utils/`.
  - When the location list is large, a **Load More** option must load additional pages.
- **Department Filter:**
  - Must load departments dynamically based on the selected company (and optional location).
  - Selecting a department must call `GET /api/service_attendance/manual-attendance/list-employees/` with `department_id`.
- **Employee Filter:**
  - Must load employees dynamically based on company/location/department and support dropdown search and pagination.
- **Status Filter:**
  - Must list attendance statuses (`Present`, `Absent`, `Late`, `Half Day`, `On Leave`, `Exchanged Leave`, `Holiday`) and filter the employee grid via `status`.

## 3. Button Section
- Every button must call the exact expected API endpoint and HTTP method.
- **Reset Button:**
  - Must clear all active optional filters while preserving the mandatory **Date** (defaulting to today) and **Company**.
- **Feature Audit History Button:**
  - Must open the audit history modal and call:
    `GET /api/service_attendance/manual-attendance/model-history/`
- **Bulk Actions Dropdown:**
  - Clicking **Bulk Actions** must show:
    - **Bulk Update** (opens the **Bulk Update Attendance** modal)
    - **Bulk Upload** (opens the **Bulk Upload Attendance** modal for Excel / CSV / JSON)
    - **Upload History** (opens the **Attendance Bulk Upload History** modal)

## 4. Bulk Update Attendance Modal
- Clicking **Bulk Actions → Bulk Update** must open the **Bulk Update Attendance** modal containing:
  - **Company (`*`)** (pre-selected and disabled)
  - **Start Date (`*`)** date picker
  - **End Date (`*`)** date picker
  - **Location** dropdown (optional filter for employee checklist)
  - **Department** dropdown (optional filter for employee checklist)
  - **Select Employees (`*`)** searchable checkbox list with Select All and Load More support
  - **Status (`*`)** dropdown (`Present`, `Absent`, `Late`, `Half Day`, `On Leave`, `Exchanged Leave`, `Holiday`)
  - **Leave Type (`*`)** dropdown (dynamically shown when Status is `On Leave`, hitting `GET /utils/?...leave=true`)
  - **Check In Time (`*`)** & **Check Out Time (`*`)** time pickers (shown for Present/Late/Half Day; hidden for Absent/Holiday/On Leave)
  - **Check In Location** & **Check Out Location** text fields
  - **Remarks** textarea
  - **Cancel** button & **Bulk Update** submit button
- Empty / incomplete selection (no employee checked) must keep **Bulk Update** disabled or block submission without sending any API request.
- Valid submission must hit:
  `PATCH /api/service_attendance/manual-attendance/bulk-update/` with `employee_ids`, `start_date`, `end_date`, `status`, `check_in_time`, `check_out_time`, and `remarks`.

## 5. List, Table & Inline Editing Section
- The top of the table must display the table title, total record count, and client-side search box (`Search by employee name, id...`).
- Searching by employee name or employee ID must immediately filter visible table rows.
- The table must display all **10 required columns**:
  - `#`
  - `Employee` (Name + Employee ID)
  - `Designation & Department`
  - `Status`
  - `Leave Info`
  - `Check In / Out`
  - `Location In / Out`
  - `Hours / OT`
  - `Remarks *`
  - `Actions`
- **Inline Row Editing (Existing & New Attendance Records):**
  - Clicking a row (or its **Edit** action) must enable inline editing directly in the row without navigating away.
  - Inline edit must show **Status** dropdown, **Check In / Out** time pickers, **In / Out Location** inputs, mandatory **Remarks (`*`)** textarea, **Save** button, and **Cancel** button.
  - Inline **Save** must stay disabled when **Remarks (`*`)** is empty or unchanged.
  - Clicking **Cancel** (or pressing `Escape`) must exit inline edit mode without calling any API.
  - Saving an **existing** attendance record must call `PATCH /api/service_attendance/manual-attendance/update/`.
  - Saving an employee with **no existing** record (`absent` / new entry) must call `POST /api/service_attendance/manual-attendance/create/`.
- **Row Actions Menu:**
  - Clicking **Actions** on an existing record must display **Edit** and **Record Audit History** (or **History**).
  - Clicking **Record Audit History** must open the history modal and call:
    `GET /api/service_attendance/manual-attendance/{id}/history/`
- **Pagination:**
  - Clicking Page `2` must call `GET /api/service_attendance/manual-attendance/list-employees/?...page=2...` and display page 2 employees.

## 6. Edge Cases, Error Handling, Auth & Responsive Checks
- **Empty State:** When `/list-employees/` returns `results: []`, display a clean empty-state message without crashing.
- **API Error Handling:** Gracefully handle HTTP `500` on list fetch and HTTP `400` on inline update / bulk update without white-screening or losing user context.
- **Authentication Guard:** Unauthenticated users accessing `/attendance/manual-attendance` must be redirected to `/auth/sign-in`.
- **Permission Guard:** Read-only users (`view: true`, `create: false`, `update: false`, `bulk-upload: false`) see the employee attendance grid but cannot perform Bulk Update / Bulk Upload or inline editing.
- **Responsive Layout:** Page renders cleanly on Mobile (`375x812`) and Tablet (`768x1024`) with no horizontal overflow and zero critical browser console errors.
