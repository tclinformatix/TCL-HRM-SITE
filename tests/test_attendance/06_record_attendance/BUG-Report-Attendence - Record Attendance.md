# Bug Report — Attendance (Record Attendance)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Record Attendance` (`06_record_attendance`)  
**Summary (Latest Run):** 28 Total Tests | **25 Passed** | **3 Failed** | **0 Skipped** | **Pass Rate: 89.3%**  

---

## Bug List (Latest Run — 3 of 28 Failed)

### 1. BUG-Attendance - Record Attendance - Test 1
- **Test Serial:** `Test #1` (out of 28)
- **Test ID:** `TC-RA-001`
- **Spec File:** `record_attendance_all.spec.js`
- **Expected Result:** When opening Record Attendance, the "Attendance Records" heading should appear, Filters should start minimized (closed) with an expand option, and initial utils, records, and ingest-health APIs should load.
- **Actual Result:** The page opened, but the main "Attendance Records" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Record Attendance - Test 4
- **Test Serial:** `Test #4` (out of 28)
- **Test ID:** `TC-RA-004`
- **Spec File:** `record_attendance_all.spec.js`
- **Expected Result:** Changing the Date filter should reload records, Reset and collapsed chip (x) removal should clear extra filters, and switching Company should cascade-clear Location.
- **Actual Result:** The page did not navigate to the expected screen after the action.

---

### 3. BUG-Attendance - Record Attendance - Test 22
- **Test Serial:** `Test #22` (out of 28)
- **Test ID:** `TC-RA-V3-007`
- **Spec File:** `record_attendance_all.spec.js`
- **Expected Result:** On Record Attendance, the table card header should strictly display "Attendance Records" with exactly 1 visible table.
- **Actual Result:** Expected "Attendance Records" to appear on the screen, but the page showed "All Records25 records" instead.

---

