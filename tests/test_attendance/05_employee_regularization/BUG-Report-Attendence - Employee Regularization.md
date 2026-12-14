# Bug Report — Attendance (Employee Regularization)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Employee Regularization` (`05_employee_regularization`)  
**Summary (Latest Run):** 28 Total Tests | **25 Passed** | **3 Failed** | **0 Skipped** | **Pass Rate: 89.3%**  

---

## Bug List (Latest Run — 3 of 28 Failed)

### 1. BUG-Attendance - Employee Regularization - Test 1
- **Test Serial:** `Test #1` (out of 28)
- **Test ID:** `TC-ER-001`
- **Spec File:** `employee_regularization_all.spec.js`
- **Expected Result:** When opening Employee Regularization, the "Employee Regularization Requests" heading should appear, Filters should start minimized (closed) with an expand option, and initial utils and list data should load.
- **Actual Result:** The page opened, but the main "Employee Regularization Requests" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Employee Regularization - Test 22
- **Test Serial:** `Test #22` (out of 28)
- **Test ID:** `TC-ER-V3-007`
- **Spec File:** `employee_regularization_all.spec.js`
- **Expected Result:** On Employee Regularization, the table card header should strictly display "Employee Regularization List" with exactly 1 visible table.
- **Actual Result:** Expected "Employee Regularization List" to appear on the screen, but the page showed "All Records25 records" instead.

---

### 3. BUG-Attendance - Employee Regularization - Test 23
- **Test Serial:** `Test #23` (out of 28)
- **Test ID:** `TC-ER-V3-008`
- **Spec File:** `employee_regularization_all.spec.js`
- **Expected Result:** On Employee Regularization Details, the heading "Employee Regularization Details" and all 3 section cards should appear for an approved record.
- **Actual Result:** The page opened, but the main "Employee Regularization Details" heading did not appear at the top of the page.

---

