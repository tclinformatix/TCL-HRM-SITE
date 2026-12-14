# Attendance Settings — Simple Test Guide

**Module:** Attendance › Attendance Settings (`/attendance/attendance-settings`)  
**Unified Test File:** [attendance_settings_all.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/03_attendance_settings/attendance_settings_all.spec.js)  
**Design Doc:** [attendance_settings_manual_automation_test_design.md](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/03_attendance_settings/attendance_settings_manual_automation_test_design.md)  
**Total Tests:** 31 (100% Gold Standard Coverage — Dashboard + Modals + Location Overrides + Strict 5-Section Check + Deep Edge Cases + 14-Device Responsive)

---

## Single-Line Test Summary (Easy Reference)

| Test ID | What This Test Is About | What It Covers (Simple Idea) |
| :--- | :--- | :--- |
| **TC-AS-001** | Page title, minimized Filters & initial APIs | Verifies **Attendance Settings** heading, Filters starts minimized (collapsed) and expands on click, and hits `GET /utils/`, `GET /get-attendance-settings/`, and `GET /attendance-location-settings/list/`. |
| **TC-AS-002** | Company (`*`) filter search & company switching | Verifies mandatory `*`, auto-selected company, multi-company search inside dropdown, and re-fetching settings + locations when switching to another company. |
| **TC-AS-003** | Structured Dashboard displays all 4 cards | Checks **General & Shifts**, **Tracking & Access**, **Rules & Control**, and **Punch Window** cards show exact formatted values and Enabled/Disabled badges. |
| **TC-AS-004** | Unconfigured company empty / pending state | Mocks `404` for company settings and confirms **Pending Configuration** badge, **Initialize Attendance Settings** card, and **Configure Attendance Settings** button appear. |
| **TC-AS-005** | Create Attendance Settings modal & POST API | Opens Create modal, verifies pre-selected Company + all 4 tabs, checks Cancel closes it, fills fields across tabs, and confirms `POST /attendance-settings/create/` payload + Bearer token. |
| **TC-AS-006** | Edit Attendance Settings modal & PATCH API | Opens Edit modal, confirms existing data is pre-filled across all 4 tabs, edits settings, and verifies `PATCH /attendance-settings/501/update/` payload + Bearer token. |
| **TC-AS-007** | Auto Lock & Punch Window conditional toggles | Verifies toggling **Auto Lock Enabled** hides/shows **Lock Day of Month**, and toggling **Any time** off/on reveals/hides numeric punch minutes inputs. |
| **TC-AS-008** | Reset Settings confirmation & DELETE API | Clicks **Reset Settings**, confirms Cancel aborts without API hit, then confirms Delete hits `DELETE /attendance-settings/501/delete/` and returns to empty state. |
| **TC-AS-009** | Feature Audit History modal & API hit | Clicks **Feature Audit History**, confirms history popup opens, and verifies `GET /attendance-settings/model-history/`. |
| **TC-AS-010** | Record Audit History modal & API hit | Clicks **Record Audit History**, confirms record history popup opens, and verifies `GET /attendance-settings/501/history/`. |
| **TC-AS-011** | Punch Window by Location table & badges | Verifies **Punch Window by Location** title, all 6 columns, **Company default** vs **Location override** badges, and `Override` vs `Edit`/`Remove` buttons. |
| **TC-AS-012** | Create location punch window override (POST) | Clicks **Override** on a company-default location, disables **Any time**, enters custom minutes & day start time, and verifies `POST /attendance-location-settings/create/`. |
| **TC-AS-013** | Edit location punch window override (PATCH) | Clicks **Edit** on an overridden location, confirms pre-filled values, updates minutes/time, and verifies `PATCH /attendance-location-settings/901/update/`. |
| **TC-AS-014** | Remove location punch window override (DELETE) | Clicks **Remove** on an overridden location, verifies **Confirm Remove** modal, Cancel aborts, and Confirm hits `DELETE /attendance-location-settings/901/delete/`. |
| **TC-AS-015** | Numeric range validation constraints | Checks min/max bounds (`1–24` work hours, `1–31` lock day, `0–1440` punch minutes) reject out-of-range/negative inputs via validity constraints. |
| **TC-AS-016** | Zero critical console errors across page | Walks through dashboard, filters, and modals and confirms zero unhandled console or page runtime errors occur. |
| **TC-AS-V3-001** | Empty company locations list state | Mocks `[]` for location punch windows and confirms `"No locations for this company."` displays cleanly without crashing. |
| **TC-AS-V3-002** | Auto-lock OFF & 0/null punch limit formatting | Verifies **Lock Day of Month** hides when auto-lock is disabled, `0` minutes shows `"From shift start"` / `"Until shift end"`, and `null` shows `"Any time"`. |
| **TC-AS-V3-003** | HTTP 500 load error & 400 update error handling | Simulates server `500` on load and `400` on update and verifies graceful error alert/toast with zero white-screen crash. |
| **TC-AS-V3-004** | Unauthenticated user redirect to sign-in | Visits `/attendance/attendance-settings` with no session and confirms redirect to `/auth/sign-in`. |
| **TC-AS-V3-005** | Read-only user permission guard (RBAC) | Logs in with `view` only and confirms dashboard is readable while Edit, Reset, Override, and Remove controls are hidden. |
| **TC-AS-V3-006** | Mobile & Tablet responsive layout check | Checks Mobile (`375x812`) and Tablet (`768x1024`) viewports render cleanly with zero horizontal overflow. |
| **TC-AS-V3-007** | Responsive check: all Mobile & Tablet sizes | Verifies `360x800`, `375x812`, `414x896`, `768x1024`, and `1024x768` render cleanly with zero horizontal overflow. |
| **TC-AS-V3-008** | Responsive check: 12" to 16" Laptop sizes | Verifies 12" (`1280x720`), 13" (`1366x768`), 14" (`1440x900`), 15" (`1536x864`), and 16" (`1728x1117`) laptops fit cleanly. |
| **TC-AS-V3-009** | Responsive check: 24" to 4K Desktop Monitors | Verifies 24" FHD (`1920x1080`), 27" 2K (`2560x1440`), 34" Ultrawide (`3440x1440`), and 32" 4K (`3840x2160`) monitors fit cleanly. |
| **TC-AS-V3-010** | Strict 5-section titles & 1 visible table check | Verifies all 5 exact titles (`General & Shifts`, `Tracking & Access`, `Rules & Control`, `Punch Window`, and `Punch Window by Location`) with exactly 1 visible table. |
| **TC-AS-V3-011** | Permission Denied (`view=false`) guard | Authenticated user without `view` sees `Access Denied` and zero configuration cards or locations are exposed. |
| **TC-AS-V3-012** | Settings & Location Override `Esc` / `×` modal close | Verifies Edit Settings and Location Override modals close cleanly via `Escape` key and header `×` button without submitting. |
| **TC-AS-V3-013** | Loading spinner under delayed API response | Holds `GET /get-attendance-settings/` pending, verifies loading spinner appears, releases it, and verifies cards render cleanly. |
| **TC-AS-V3-014** | Override `400` & Reset `DELETE 500` error resilience | Simulates HTTP `400` on location override create and HTTP `500` on settings reset and confirms zero client-side crashes. |
| **TC-AS-V3-015** | Double-submit lock, `400` data preservation, Cancel reset & Reload | Prevents duplicate `PATCH` on slow submit, preserves edited values on HTTP `400`, resets dirty inputs on Cancel→Reopen, and preserves Company across Hard Reload. |

---

## How to Run Only Attendance Settings All-in-One Suite

```powershell
cd 'e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance'

# 1. Verify 22/22 pass on old stable baseline
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3000" -Feature "03_attendance_settings/attendance_settings_all.spec.js"

# 2. Run on refactored system to detect regressions & auto-update BUG-Report-Attendence - Attendance Settings.md
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "03_attendance_settings/attendance_settings_all.spec.js"
```
