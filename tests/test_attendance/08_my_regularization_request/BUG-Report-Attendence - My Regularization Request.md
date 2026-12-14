# Bug Report — Attendance (My Regularization Request)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → My Regularization Request` (`08_my_regularization_request`)  
**Summary (Latest Run):** 27 Total Tests | **23 Passed** | **4 Failed** | **0 Skipped** | **Pass Rate: 85.2%**  

---

## Bug List (Latest Run — 4 of 27 Failed)

### 1. BUG-Attendance - My Regularization Request - Test 1
- **Test Serial:** `Test #1` (out of 27)
- **Test ID:** `TC-MR-001`
- **Spec File:** `my_regularization_request_all.spec.js`
- **Expected Result:** When opening My Regularization Request, the "My Regularization Request" heading should appear, Filters should start minimized (closed) with an expand toggle, and initial utils and list APIs should load.
- **Actual Result:** The page opened, but the main "My Regularization Request" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - My Regularization Request - Test 8
- **Test Serial:** `Test #8` (out of 27)
- **Test ID:** `TC-MR-008`
- **Spec File:** `my_regularization_request_all.spec.js`
- **Expected Result:** In New Regularization Request, a 404 attendance lookup should show a danger alert, empty required fields should block submit, and valid submission should hit POST /create/ with exact payload and redirect to details.
- **Actual Result:** A button stayed active (clickable) when it should have been disabled.

---

### 3. BUG-Attendance - My Regularization Request - Test 21
- **Test Serial:** `Test #21` (out of 27)
- **Test ID:** `TC-MR-V3-007`
- **Spec File:** `my_regularization_request_all.spec.js`
- **Expected Result:** On My Regularization Request, the table card header should strictly display "My Regularization Request List" with exactly 1 visible table.
- **Actual Result:** Expected "My Regularization Request List" to appear on the screen, but it was not visible.

---

### 4. BUG-Attendance - My Regularization Request - Test 22
- **Test Serial:** `Test #22` (out of 27)
- **Test ID:** `TC-MR-V3-008`
- **Spec File:** `my_regularization_request_all.spec.js`
- **Expected Result:** On My Regularization Request Details, the heading "Regularization Request Details" and all 3 section cards should appear for an approved record.
- **Actual Result:** The page opened, but the main "Regularization Request Details" heading did not appear at the top of the page.

---

