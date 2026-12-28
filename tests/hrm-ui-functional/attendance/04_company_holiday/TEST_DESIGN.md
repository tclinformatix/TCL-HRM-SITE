# Company Holiday — Manual & Automated Frontend Test Design

## 1. Module Overview
- **Module:** Attendance → Holiday Management → **Company Holiday**
- **Route:** `/attendance/holiday` (default active tab: `Company Holiday`, `?tab=company-holiday`)
- **Primary Heading:** `Holiday Management` (with sub-tabs `Company Holiday` and `Employee Specific Holiday`)
- **Testing Strategy:** 100% Frontend-Mocked Playwright Automation (zero backend/database dependency). Tests are modeled strictly on the stable baseline frontend (`localhost:3000`) to detect UI, workflow, validation, RBAC, responsive, and API-contract regressions on the refactored frontend (`localhost:3001`).

---

## 2. Exact Baseline API Contract Whitelist (8 Endpoints)
Every request sent to `/api/service_attendance/*` while on the Company Holiday tab MUST strictly match one of these 8 contracts (with `Authorization: Bearer <token>`). Any unexpected path or wrong HTTP method fails the test immediately in `afterEach`.

| # | Method | Exact API Path | Purpose |
| :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/service_attendance/company-holiday/utils/` | Fetch companies (`static=true`) and company locations (`location=true&company_id=<id>`) |
| 2 | `GET` | `/api/service_attendance/company-holiday/fetch-all/` | Fetch paginated/filtered/searched Company Holidays list (`company_id`, `location_id`, `search`, `page`, `page_size`) |
| 3 | `POST` | `/api/service_attendance/company-holiday/create/` | Create a new Company Holiday (One-time, Weekly, Monthly, or Yearly) |
| 4 | `GET` | `/api/service_attendance/company-holiday/{id}/details/` | Fetch full details of a Company Holiday (for View Details modal & Edit modal hydration) |
| 5 | `PATCH` | `/api/service_attendance/company-holiday/{id}/update/` | Update an existing Company Holiday |
| 6 | `DELETE` | `/api/service_attendance/company-holiday/{id}/delete/` | Delete a Company Holiday (returns HTTP 200 JSON) |
| 7 | `GET` | `/api/service_attendance/company-holiday/{id}/history/` | Fetch Record Audit History for a specific holiday |
| 8 | `GET` | `/api/service_attendance/company-holiday/model-history/` | Fetch Feature Audit History for Company Holiday |

---

## 3. UI & Feature Test Scope

### A. Page Layout, Hub Tabs & Minimized Filters
1. Main heading `Holiday Management` is visible at the top of the page.
2. Tabs `Company Holiday` (active by default) and `Employee Specific Holiday` are rendered.
3. Filters panel starts **minimized (collapsed)** by default on first page load and expands cleanly on click.
4. Initial load hits `GET /utils/?static=true`, `GET /utils/?location=true&company_id=1`, and `GET /fetch-all/`.

### B. Filter Panel & Toolbar Actions
1. **Company (`*`)**: Auto-selects user's company, lists all companies, supports search inside dropdown, and reloads holidays via `GET /fetch-all/?company_id=2` when changed.
2. **Location**: Cascades from selected company, supports Load More pagination and dropdown Search, and filters holidays via `GET /fetch-all/?...location_id=<id>`.
3. **Reset**: Disabled when no optional filter is active; becomes enabled once Location is chosen; clicking Reset clears Location and restores the full company holiday list.
4. **Feature Audit History**: Opens the audit history modal and hits `GET /company-holiday/model-history/`.
5. **Add Holiday**: Primary button opening `"Add New Company Holiday"` modal.

### C. Create & Edit Modals, Recurrence Rules & Validation
1. **Modal Fields**: `Company *` (pre-selected), `Location` (optional, `"All Locations"`), `Holiday Name *` (max 150 chars), `Holiday Type` checkboxes (`Weekly`, `Monthly`, `Yearly`, plus `"One-time (Default)"`), conditional `Start Date *` & `End Date *` OR `Non-working Days *` weekday toggle pills (`Saturday`–`Friday`), and `Description` (max 500 chars).
2. **Empty Submit Validation**: Blocked without sending `POST /create/`; displays `Holiday name is required`, `Date is required`, `End Date is required`.
3. **Date Range Validation**: When `End Date < Start Date`, submit is blocked with `End date must be after start date`.
4. **Weekly Recurrence & Mutual Exclusivity**: Checking `Weekly` hides `Start Date` and `End Date` and displays `Non-working Days *` pills; checking `Monthly` or `Yearly` automatically unchecks the previous recurrence option; submitting `Weekly` with zero selected days is blocked with `Non-working days are required for weekly recurring holidays`.
5. **Valid Submit**: Creates One-time/Yearly holiday (`POST /create/` with `date` & `end_date`) and Weekly holiday (`POST /create/` with `is_recurring_weekly: true` & `non_working_days` CSV).
6. **Edit Modal**: Hydrates via `GET /{id}/details/`, pre-fills Name, Type, Dates / Non-working Days, and Description, and submits updates via `PATCH /{id}/update/`.

### D. Table, Search, View Modal, Row Actions & Pagination
1. **Table Header & Count**: Strictly displays table card title `"Company Holidays List"` with exactly 1 visible data table and total count badge (`25 records`).
2. **8 Columns**: `#`, `Holiday Name`, `Company`, `Location`, `Type`, `Date`, `Description`, `Actions`.
3. **Formatting**: Type badges (`One-time`, `Weekly`, `Monthly`, `Yearly`), `All Locations` fallback when `location` is null, weekly non-working days subtitle (`Friday, Saturday`), and debounced Search (`Search by holiday name...`).
4. **View Details Modal**: Triggered by clicking a row OR Actions → `View`; hits `GET /{id}/details/` and renders Holiday Name, Location, Holiday Type, Date Range (or Non-Working Days), and Description.
5. **Row Actions Menu**: `View`, `Edit`, `Record Audit History` (`GET /{id}/history/`), and `Delete` (confirmation modal with Cancel abort + Confirm `DELETE /{id}/delete/`).
6. **Pagination**: Clicking Page `2` hits `GET /fetch-all/?...page=2` and renders page 2 holidays.

### E. Edge Cases, Security, RBAC & 14-Device Responsiveness
1. **Empty State**: `results: []` displays `No company holidays found.` / `No records found.` cleanly.
2. **Error Handling**: Graceful handling of HTTP `500` on `fetch-all` and HTTP `400` on `create`.
3. **Auth Guard**: Unauthenticated access redirects to `/auth/sign-in`.
4. **RBAC Read-Only User**: User with `holiday: view=true` and `company-holiday: view=true` (create/update/delete/audit denied) sees table rows, while `Add Holiday` button and row `Edit`/`Delete` actions are hidden.
5. **Weekly Holiday View & Edit Edge Case**: Viewing a Weekly holiday displays `Non-Working Days: Friday, Saturday`, and editing it pre-selects `Friday` & `Saturday` pills and saves toggled weekday updates via `PATCH /{id}/update/`.
6. **14-Device Market Responsiveness**: Zero horizontal overflow across Mobile & Tablet (`360px`–`1024px`), 12"–16" Laptops (`1280px`–`1728px`), and 24"–32" 4K Monitors (`1920px`–`3840px`).

---

## 4. Test Case Registry (34 Automated Tests)
- **Suite 1 (Feature, Modals, Modal Dropdowns, Placeholders, Filter Chips, Cascading Reset, Full Recurrence Matrix, CRUD & API Contracts):** `TC-CH-001` through `TC-CH-017` (17 tests)
- **Suite 2 (Edge Cases, Auth, RBAC & Access Denied, Type Conversion Edit, Location Clear, PATCH/DELETE Resilience, Strict Title, 14-Device Responsive, Hub Tab Switching, `maxLength`, `Esc`/`×` Dismiss & Loading Spinners):** `TC-CH-V3-001` through `TC-CH-V3-017` (17 tests)
- **Unified Spec File:** `tests/hrm-ui-functional/attendance/04_company_holiday/company_holiday.spec.js`
