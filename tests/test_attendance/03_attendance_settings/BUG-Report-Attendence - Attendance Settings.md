# Bug Report — Attendance (Attendance Settings)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Attendance Settings` (`03_attendance_settings`)  
**Summary (Latest Run):** 31 Total Tests | **28 Passed** | **3 Failed** | **0 Skipped** | **Pass Rate: 90.3%**  

---

## Bug List (Latest Run — 3 of 31 Failed)

### 1. BUG-Attendance - Attendance Settings - Test 1
- **Test Serial:** `Test #1` (out of 31)
- **Test ID:** `TC-AS-001`
- **Spec File:** `attendance_settings_all.spec.js`
- **Expected Result:** When opening Attendance Settings, the main "Attendance Settings" heading should appear, the Filters section should start minimized (closed) with an expand option, and initial company settings and locations should load.
- **Actual Result:** The page opened, but the main "Attendance Settings" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Attendance Settings - Test 28
- **Test Serial:** `Test #28` (out of 31)
- **Test ID:** `TC-AS-V3-012`
- **Spec File:** `attendance_settings_all.spec.js`
- **Expected Result:** Pressing Escape or clicking the top-right close (x) button on Edit Settings or Location Override popups should close them cleanly without submitting.
- **Actual Result:** Tried to click a button or menu item on screen, but another element or closed drawer blocked the click.

---

### 3. BUG-Attendance - Attendance Settings - Test 31
- **Test Serial:** `Test #31` (out of 31)
- **Test ID:** `TC-AS-V3-015`
- **Spec File:** `attendance_settings_all.spec.js`
- **Expected Result:** Edit Settings should block double-submit, preserve edited values on HTTP 400, discard dirty fields after Cancel and Reopen, and preserve selected Company across Hard Reload.
- **Actual Result:** The expected screen element or response never appeared in time, so the action timed out.

---

