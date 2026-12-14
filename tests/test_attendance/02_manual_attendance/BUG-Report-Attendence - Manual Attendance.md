# Bug Report — Attendance (Manual Attendance)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Manual Attendance` (`02_manual_attendance`)  
**Summary (Latest Run):** 33 Total Tests | **28 Passed** | **5 Failed** | **0 Skipped** | **Pass Rate: 84.8%**  

---

## Bug List (Latest Run — 5 of 33 Failed)

### 1. BUG-Attendance - Manual Attendance - Test 1
- **Test Serial:** `Test #1` (out of 33)
- **Test ID:** `TC-MA-001`
- **Spec File:** `manual_attendance_all.spec.js`
- **Expected Result:** When opening the Manual Attendance page, the main "Manual Attendance" heading, filter section, and employee attendance table should be clearly visible.
- **Actual Result:** The page opened, but the main "Manual Attendance" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Manual Attendance - Test 20
- **Test Serial:** `Test #20` (out of 33)
- **Test ID:** `TC-MA-V3-006`
- **Spec File:** `manual_attendance_all.spec.js`
- **Expected Result:** When first opening the Manual Attendance page, the Filters section should start minimized (closed) and open only when the user clicks it.
- **Actual Result:** When first opening the page, the Filters section was already expanded (open) instead of starting minimized.

---

### 3. BUG-Attendance - Manual Attendance - Test 21
- **Test Serial:** `Test #21` (out of 33)
- **Test ID:** `TC-MA-V3-007`
- **Spec File:** `manual_attendance_all.spec.js`
- **Expected Result:** On the Manual Attendance page, the table header should display the exact title "Manual Attendance List" with 1 visible table.
- **Actual Result:** Expected "Manual Attendance List" to appear on the screen, but the page showed "All Records25 records" instead.

---

### 4. BUG-Attendance - Manual Attendance - Test 26
- **Test Serial:** `Test #26` (out of 33)
- **Test ID:** `TC-MA-V3-012`
- **Spec File:** `manual_attendance_all.spec.js`
- **Expected Result:** Changing Rows per page to 50 should pass page_size=50, clicking a collapsed Department filter chip (x) should clear it, and switching Company should cascade-clear active Department filters.
- **Actual Result:** The page did not navigate to the expected screen after the action.

---

### 5. BUG-Attendance - Manual Attendance - Test 28
- **Test Serial:** `Test #28` (out of 33)
- **Test ID:** `TC-MA-V3-014`
- **Spec File:** `manual_attendance_all.spec.js`
- **Expected Result:** While employee attendance records are loading from the server, a loading indicator should appear and clear once loaded.
- **Actual Result:** An expected field, button, or section did not appear on the screen.

---

