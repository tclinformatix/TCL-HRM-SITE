# Bug Report — Attendance (Work Shifts)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Work Shifts` (`01_workshifts`)  
**Summary (Latest Run):** 40 Total Tests | **36 Passed** | **4 Failed** | **0 Skipped** | **Pass Rate: 90.0%**  

---

## Bug List (Latest Run — 4 of 40 Failed)

### 1. BUG-Attendance - Workshift - Test 9
- **Test Serial:** `Test #9` (out of 40)
- **Test ID:** `TC-WS-V1-001`
- **Spec File:** `workshifts_all.spec.js`
- **Expected Result:** When opening the Work Shifts page, the main "Work Shifts" heading should be visible at the top and the Filters section should start minimized (closed) with an option to expand it.
- **Actual Result:** The page opened, but the main "Work Shifts" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Workshift - Test 28
- **Test Serial:** `Test #28` (out of 40)
- **Test ID:** `TC-WS-V3-006`
- **Spec File:** `workshifts_all.spec.js`
- **Expected Result:** On the Work Shifts list page, the table header should display the exact title "Workshifts List" with 1 visible table.
- **Actual Result:** Expected "Workshifts List" to appear on the screen, but the page showed "All Records12 records" instead.

---

### 3. BUG-Attendance - Workshift - Test 34
- **Test Serial:** `Test #34` (out of 40)
- **Test ID:** `TC-WS-V3-012`
- **Spec File:** `workshifts_all.spec.js`
- **Expected Result:** Changing Rows per page to 50 should pass page_size=50, clicking a collapsed Location filter chip (x) should clear it, and switching Company should cascade-clear active Location filters.
- **Actual Result:** The page did not navigate to the expected screen after the action.

---

### 4. BUG-Attendance - Workshift - Test 39
- **Test Serial:** `Test #39` (out of 40)
- **Test ID:** `TC-WS-V3-017`
- **Spec File:** `workshifts_all.spec.js`
- **Expected Result:** Create Work Shift should block double-submit on slow POST, preserve typed input on HTTP 400, block whitespace-only Shift Name, and show feedback.
- **Actual Result:** The expected screen element or response never appeared in time, so the action timed out.

---

