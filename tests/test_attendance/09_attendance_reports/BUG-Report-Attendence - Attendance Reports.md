# Bug Report — Attendance (Attendance Reports)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Attendance Reports` (`09_attendance_reports`)  
**Summary (Latest Run):** 22 Total Tests | **20 Passed** | **2 Failed** | **0 Skipped** | **Pass Rate: 90.9%**  

---

## Bug List (Latest Run — 2 of 22 Failed)

### 1. BUG-Attendance - Attendance Reports - Test 1
- **Test Serial:** `Test #1` (out of 22)
- **Test ID:** `TC-AR-001`
- **Spec File:** `attendance_reports_all.spec.js`
- **Expected Result:** When opening Attendance Reports, the "Attendance Reports" and "Report Catalogue" headings, exact 3 groups, and 3 clickable report cards should load via /catalogue/list/ and /catalogue/utils/.
- **Actual Result:** The page opened, but the main "Attendance Reports" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Attendance Reports - Test 17
- **Test Serial:** `Test #17` (out of 22)
- **Test ID:** `TC-AR-V3-008`
- **Spec File:** `attendance_reports_all.spec.js`
- **Expected Result:** Attendance Reports should strictly display "Attendance Reports", "Report Catalogue", exact 3 report cards, and the active report title heading.
- **Actual Result:** The page opened, but the main "Attendance Reports" heading did not appear at the top of the page.

---

