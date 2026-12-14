# Bug Report — Attendance (Company Holiday)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Company Holiday` (`04_company_holiday`)  
**Summary (Latest Run):** 42 Total Tests | **36 Passed** | **6 Failed** | **0 Skipped** | **Pass Rate: 85.7%**  

---

## Bug List (Latest Run — 6 of 42 Failed)

### 1. BUG-Attendance - Company Holiday - Test 1
- **Test Serial:** `Test #1` (out of 42)
- **Test ID:** `TC-CH-001`
- **Spec File:** `company_holiday_all.spec.js`
- **Expected Result:** When opening Holiday Management, the main "Holiday Management" heading and exactly 2 tabs ("Company Holiday" active, "Employee Specific Holiday" inactive) should appear, Filters should start minimized (closed), and initial holiday data should load.
- **Actual Result:** The page opened, but the main "Holiday Management" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Company Holiday - Test 6
- **Test Serial:** `Test #6` (out of 42)
- **Test ID:** `TC-CH-006`
- **Spec File:** `company_holiday_all.spec.js`
- **Expected Result:** When clicking Add Holiday, the popup should show all required fields marked with (*), pre-filled Company, default "All Locations", Cancel should close it, and submitting an empty form should be blocked with required-field errors.
- **Actual Result:** Expected "dd\" to appear on the screen, but the page showed "Start Date*dd-mm-yyyy" instead.

---

### 3. BUG-Attendance - Company Holiday - Test 16
- **Test Serial:** `Test #16` (out of 42)
- **Test ID:** `TC-CH-016`
- **Spec File:** `company_holiday_all.spec.js`
- **Expected Result:** Removing a Location filter chip (x) when Filters is collapsed should clear the filter, and switching Company should automatically cascade-clear any active Location filter.
- **Actual Result:** The page did not navigate to the expected screen after the action.

---

### 4. BUG-Attendance - Company Holiday - Test 21
- **Test Serial:** `Test #21` (out of 42)
- **Test ID:** `TC-CH-V3-004`
- **Spec File:** `company_holiday_all.spec.js`
- **Expected Result:** When a read-only user opens Company Holiday, they should see the holiday list while the unauthorized Employee Specific Holiday tab, Add Holiday button, and row Edit/Delete actions remain hidden.
- **Actual Result:** Expected "Victory Day" to appear on the screen, but it was not visible.

---

### 5. BUG-Attendance - Company Holiday - Test 23
- **Test Serial:** `Test #23` (out of 42)
- **Test ID:** `TC-CH-V3-006`
- **Spec File:** `company_holiday_all.spec.js`
- **Expected Result:** On the Company Holiday tab, the table header should display the exact title "Company Holidays List" with 1 visible data table.
- **Actual Result:** Expected "Company Holidays List" to appear on the screen, but the page showed "All Records25 records" instead.

---

### 6. BUG-Attendance - Company Holiday - Test 35
- **Test Serial:** `Test #35` (out of 42)
- **Test ID:** `TC-CH-V3-018`
- **Spec File:** `company_holiday_all.spec.js`
- **Expected Result:** Add/Edit Holiday should block double-submit, clear stale state between Edit and Create, block whitespace-only Name, preserve input on HTTP 400, and reset Page 2 to Page 1 on filter change.
- **Actual Result:** The expected screen element or response never appeared in time, so the action timed out.

---

