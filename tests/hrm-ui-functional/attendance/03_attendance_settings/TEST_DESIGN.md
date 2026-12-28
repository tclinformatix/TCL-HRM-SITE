# Attendance Settings — Manual & Automation Test Design

## 1. Page Header
- The top of the page must display the main heading **Attendance Settings**.

## 2. Filter & Company Context Section
- On first page load, the **Filters** section must start **minimized (collapsed)** by default and expand cleanly when clicking the **Filters** header.
- **Company (`*`) Filter:**
  - Must be marked as mandatory with `*`.
  - Must automatically select the user's company by default and hit:
    - `GET /api/service_attendance/attendance-settings/utils/?static=true`
    - `GET /api/service_attendance/attendance-settings/get-attendance-settings/?company_id={id}`
    - `GET /api/service_attendance/attendance-location-settings/list/?company_id={id}`
  - If multiple companies are available, the dropdown must list all companies, support dropdown search, and re-fetch settings + location punch windows when switching companies.

## 3. Action Buttons Section
- Every action button must trigger the exact expected UI modal and backend API contract:
  - **Edit Settings:** Opens the **Edit Attendance Settings** modal pre-populated with current company settings.
  - **Reset Settings:** Opens the **Confirm Delete** confirmation modal; Cancel closes without API hit; Confirm hits `DELETE /api/service_attendance/attendance-settings/{id}/delete/`.
  - **Record Audit History:** Opens the record history modal and hits `GET /api/service_attendance/attendance-settings/{id}/history/`.
  - **Feature Audit History:** Opens the model audit history modal and hits `GET /api/service_attendance/attendance-settings/model-history/`.
  - On unconfigured companies (404 / empty settings), displays **Pending Configuration** badge and **Configure Attendance Settings** button.

## 4. Structured Settings Dashboard (4 Configuration Cards)
When company attendance settings exist, all 4 structured cards must render accurate formatted values:
- **General & Shifts:**
  - `Standard Work Hours` (e.g., `8.00 hrs` / `8 hrs`)
  - `Week Start Date` (e.g., `Sunday` / `Monday`)
  - `Working Days` (e.g., `5 Days (Sunday, Monday, Tuesday, Wednesday, Thursday)`)
- **Tracking & Access:**
  - `Geolocation Required` (`Enabled` / `Disabled` badge)
  - `Strict Attendance` (`Enabled` / `Disabled` badge)
  - `Tracking Methods` (e.g., `Biometric, Web Portal`)
- **Rules & Control:**
  - `Overtime Enabled` (`Enabled` / `Disabled` badge)
  - `Auto Lock Enabled` (`Enabled` / `Disabled` badge)
  - `Lock Day of Month` (e.g., `Day 5` — visible when `auto_lock_enabled` is `true`, hidden when `false`)
- **Punch Window:**
  - `Before Shift Start` (`Any time`, `From shift start`, or `{h/m} before shift`)
  - `After Shift End` (`Any time`, `Until shift end`, or `{h/m} after shift`)
  - `Day Starts At` (`HH:mm`, e.g., `04:00` or `00:00`)

## 5. Create & Edit Attendance Settings Modals (4 Tabs)
Both **Create Attendance Settings** and **Edit Attendance Settings** modals must display:
- Disabled pre-selected **Company (`*`)** selector
- **Tab 1 — General Settings:**
  - `Standard Work Hours` numeric input (`min=1`, `max=24`, `step=0.5`)
  - `Week Start Date` / `Week Start Day` dropdown
- **Tab 2 — Working Days & Tracking:**
  - `Working Days` checkboxes (all 7 days from `day_choices`)
  - `Tracking Methods` checkboxes (all choices from `tracking_methods`)
- **Tab 3 — Validation & Locking:**
  - Switches: `Overtime Enabled`, `Geolocation Required`, `Strict Attendance`, `Auto Lock Enabled`
  - Conditional `Lock Day of Month` numeric input (`min=1`, `max=31`) shown only when `Auto Lock Enabled` is ON
- **Tab 4 — Punch Window:**
  - `Accept punches before shift start` (`Any time` switch; turning OFF reveals minutes input `min=0`, `max=1440`, `step=5`)
  - `Accept punches after shift end` (`Any time` switch; turning OFF reveals minutes input `min=0`, `max=1440`, `step=5`)
  - `Day starts at` time input (`HH:mm`)
- **Create Submit:** Hits `POST /api/service_attendance/attendance-settings/create/` with exact payload & Bearer token.
- **Edit Submit:** Hits `PATCH /api/service_attendance/attendance-settings/{id}/update/` with exact payload & Bearer token.
- **Cancel / Escape:** Closes modal cleanly without firing any mutation API.

## 6. Punch Window by Location Card & Overrides CRUD
- Card title: **Punch Window by Location**
- Table columns (6): `Location`, `Before shift`, `After shift`, `Day starts at`, `Source`, `Actions`
- Locations without override show `Company default` badge and **Override** button.
- Locations with override show `Location override` badge and **Edit** + **Remove** buttons.
- **Create Override:** Clicking **Override** opens `Punch Window — {Location Name}` modal; saving hits `POST /api/service_attendance/attendance-location-settings/create/` with `{ company, location, punch_before_shift_minutes, punch_after_shift_minutes, day_start_time }`.
- **Edit Override:** Clicking **Edit** opens pre-populated `Punch Window — {Location Name}` modal; saving hits `PATCH /api/service_attendance/attendance-location-settings/{id}/update/`.
- **Remove Override:** Clicking **Remove** opens **Confirm Remove** modal; Cancel aborts; Confirm hits `DELETE /api/service_attendance/attendance-location-settings/{id}/delete/`.

## 7. Edge Cases, Error Handling, Auth, RBAC & Responsive Checks
- **Empty Locations List:** When `/attendance-location-settings/list/` returns `[]`, displays `No locations for this company.` cleanly.
- **Conditional Display & Formatting Edge Cases:** When `auto_lock_enabled: false`, `Lock Day of Month` row is hidden; `0` punch minutes display `From shift start` / `Until shift end`; `null` displays `Any time`.
- **Server Error Handling:** Gracefully handles HTTP `500` on settings load and HTTP `400` on update without white-screening or crashing.
- **Authentication Guard:** Unauthenticated users accessing `/attendance/attendance-settings` are redirected to `/auth/sign-in`.
- **Read-Only Permission Guard:** Users with `view: true` only see all Settings cards & location table, while `Edit Settings`, `Reset Settings`, `Configure Attendance Settings`, `Override`, `Edit`, and `Remove` are hidden.
- **Responsive Layout:** Mobile (`375x812`) and Tablet (`768x1024`) viewports render cleanly with zero horizontal overflow (`<= 16px`).
- **Strict API Monitor:** Zero unexpected/wrong `/api/service_attendance/*` URLs or HTTP methods and zero critical console errors across the entire suite.
