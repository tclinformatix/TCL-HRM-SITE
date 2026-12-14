# Nexora Attendance Frontend Automation — Test Plan

**Document Version:** 1.0.0  
**Project:** TCL Nexora HRM Frontend (`TCL-HRM-SITE-TEST`)  
**Scope:** All 9 Attendance Submodules (100% Mocked Network — Zero Backend/Database Dependency)  
**Execution Runner:** `tests/test_attendance/attendance_test_runner.js` / `run_attendance_tests.ps1`  
**Execution History:** [ATTENDANCE_TEST_EXECUTION_RESULTS.md](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_attendance/ATTENDANCE_TEST_EXECUTION_RESULTS.md)  
**Checklist Standards:** [frontend_automation_checklist.html](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/document/frontend_automation_checklist.html)  

---

## 📋 Master Test Plan & Execution Matrix

| Test ID | Test File | What This Test Does (1 Single Line) | Last Run Status |
| :--- | :--- | :--- | :--- |
| **TC-WS-001** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Verifies WorkShifts table headers, column visibility, and baseline shift data rendering. | ❌ Failed (`toBeVisible()` on headers) |
| **TC-WS-002** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Opens Create WorkShift modal and validates red asterisks (*) on all mandatory fields. | ❌ Failed (Timeout waiting for Create btn) |
| **TC-WS-003** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Submits empty form, asserting POST request is blocked and validation errors display. | ❌ Failed (Timeout waiting for Create btn) |
| **TC-WS-004** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Tests negative minute input constraints on break duration and grace period fields. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-WS-005** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Submits valid workshift form, asserting correct API POST payload contract and modal closure. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-WS-006** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Opens Edit WorkShift modal and verifies that existing record values pre-populate correctly. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-WS-007** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Verifies destructive Delete action prompts a confirmation dialog before making API call. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-WS-008** | `tests/test_attendance/01_workshifts/workshifts.spec.js` | Monitors browser console to guarantee zero unhandled runtime crashes or React exceptions. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-MA-001** | `tests/test_attendance/02_manual_attendance/manual_attendance.spec.js` | Verifies company/date filter controls and employee manual attendance table rendering. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-MA-002** | `tests/test_attendance/02_manual_attendance/manual_attendance.spec.js` | Opens Create Manual Attendance modal and verifies mandatory employee and status fields. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-MA-003** | `tests/test_attendance/02_manual_attendance/manual_attendance.spec.js` | Validates that submitting missing or invalid attendance fields blocks API transmission. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-MA-004** | `tests/test_attendance/02_manual_attendance/manual_attendance.spec.js` | Tests Bulk Attendance Upload modal accepts valid Excel/CSV templates and shows upload UI. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-MA-005** | `tests/test_attendance/02_manual_attendance/manual_attendance.spec.js` | Monitors browser console on Manual Attendance screen to assert zero runtime errors. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-AS-001** | `tests/test_attendance/03_attendance_settings/attendance_settings.spec.js` | Verifies Attendance Settings dashboard cards, policy overview, and action toolbar render. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-AS-002** | `tests/test_attendance/03_attendance_settings/attendance_settings.spec.js` | Opens Settings configuration modal and tests tabbed navigation between policy sections. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-AS-003** | `tests/test_attendance/03_attendance_settings/attendance_settings.spec.js` | Tests Location Punch Windows modal for configuring geofenced punch radius and IP locks. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-AS-004** | `tests/test_attendance/03_attendance_settings/attendance_settings.spec.js` | Monitors browser console on Attendance Settings screen to assert zero uncaught errors. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-CH-001** | `tests/test_attendance/04_company_holiday/company_holiday.spec.js` | Verifies company holiday table displays holiday titles, dates, and active calendar years. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-CH-002** | `tests/test_attendance/04_company_holiday/company_holiday.spec.js` | Opens Create Holiday modal and validates required holiday name, date boundaries, and types. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-CH-003** | `tests/test_attendance/04_company_holiday/company_holiday.spec.js` | Monitors browser console on Holiday management screen to assert zero runtime crashes. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-ER-001** | `tests/test_attendance/05_employee_regularization/employee_regularization.spec.js` | Verifies employee regularization requests table displays employee IDs, dates, and status. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-ER-002** | `tests/test_attendance/05_employee_regularization/employee_regularization.spec.js` | Validates that Approve and Reject action buttons are active only for pending requests. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-ER-003** | `tests/test_attendance/05_employee_regularization/employee_regularization.spec.js` | Tests that rejecting a regularization request enforces entering a mandatory rejection reason. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-ER-004** | `tests/test_attendance/05_employee_regularization/employee_regularization.spec.js` | Monitors browser console on Employee Regularization screen to assert zero console errors. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-RA-001** | `tests/test_attendance/06_record_attendance/record_attendance.spec.js` | Verifies Attendance Records analytics widgets, summary counts, and date filter controls. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-RA-002** | `tests/test_attendance/06_record_attendance/record_attendance.spec.js` | Opens Export modal and validates clean report generation options without frontend errors. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-RA-003** | `tests/test_attendance/06_record_attendance/record_attendance.spec.js` | Monitors browser console on Record Attendance screen to assert zero runtime exceptions. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-OT-001** | `tests/test_attendance/07_overtime/overtime.spec.js` | Verifies Overtime records listing displays employee names, logged hours, and approval status. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-OT-002** | `tests/test_attendance/07_overtime/overtime.spec.js` | Opens Create Overtime modal and enforces mandatory employee selection and positive hours. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-OT-003** | `tests/test_attendance/07_overtime/overtime.spec.js` | Monitors browser console on Overtime screen to assert zero unhandled React/JS errors. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-MR-001** | `tests/test_attendance/08_my_regularization_request/my_regularization_request.spec.js` | Verifies personal regularization requests table displays submitted dates, reasons, and status. | ✅ Passed (`RUN-832022`) |
| **TC-MR-002** | `tests/test_attendance/08_my_regularization_request/my_regularization_request.spec.js` | Opens New Request modal, enforces mandatory reason & date asterisks, and blocks empty save. | ✅ Passed (`RUN-832022`) |
| **TC-MR-003** | `tests/test_attendance/08_my_regularization_request/my_regularization_request.spec.js` | Monitors browser console on My Regularization page to assert zero runtime errors. | ✅ Passed (`RUN-832022`) |
| **TC-RP-001** | `tests/test_attendance/09_attendance_reports/attendance_reports.spec.js` | Verifies Attendance Reports hub renders monthly summary, daily punch, and report cards. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-RP-002** | `tests/test_attendance/09_attendance_reports/attendance_reports.spec.js` | Verifies report configuration controls (date range, format selection, company) are accessible. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |
| **TC-RP-003** | `tests/test_attendance/09_attendance_reports/attendance_reports.spec.js` | Monitors browser console on Attendance Reports hub to assert zero runtime errors. | ❌ Failed (`net::ERR_CONNECTION_REFUSED`) |

---

## 🔍 Root Cause of Last Run Failures & Fix Status

1. **Superuser Property Mismatch in Mock JWT**:
   - *Cause:* `src/utils/secureTokenManager.js` checks `payload.super_user === true`. The test mock JWT previously carried `"is_superuser": true`. This caused `<ModuleGuard>` to block UI access with `<AccessDeniedCard />`, making headers and Create buttons invisible.
   - *Fix Status:* ✅ **RESOLVED** — `VALID_MOCK_JWT` and `.auth/user.json` now include both `"super_user": true` and `"is_superuser": true`.
2. **Next.js Dev Server Disconnection (`ERR_CONNECTION_REFUSED`)**:
   - *Cause:* After tests 2 and 3 timed out waiting for access-denied buttons, the Next.js dev server on port 3000 went down / was closed, causing all subsequent tests to fail with `ERR_CONNECTION_REFUSED`.
   - *Fix Status:* ✅ **RESOLVED** — `playwright.config.js` is updated with dynamic `process.env.BASE_URL` and `webServer` auto-boot support.

---

## 🚀 Execution Instructions

Run full suite:
```powershell
cd 'e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_attendance'
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3000"
```

Run single feature:
```powershell
.\run_attendance_tests.ps1 -TargetUrl "http://localhost:3000" -Feature "01_workshifts"
```
