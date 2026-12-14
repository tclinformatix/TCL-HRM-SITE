# Bug Report — Leave Management (Employee Leave Management)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → Employee Leave Management` (`04_employee_leave_management`)  
**Summary (Latest Run):** 33 Total Tests | **29 Passed** | **4 Failed** | **0 Skipped** | **Pass Rate: 87.9%**  

---

## Bug List (Latest Run — 4 of 33 Failed)

### 1. BUG-Leave - Employee Leave Management - Test 11
- **Test Serial:** `Test #11` (out of 33)
- **Test ID:** `TC-ELM-011`
- **Spec File:** `employee_leave_management_all.spec.js`
- **Expected Result:** Clicking a supporting document on Details should open LeaveDocumentPreviewModal, load the blob preview, show Download, and close via Esc.
- **Actual Result:** Expected "Download" to appear on the screen, but it was not visible.

---

### 2. BUG-Leave - Employee Leave Management - Test 19
- **Test Serial:** `Test #19` (out of 33)
- **Test ID:** `TC-ELM-V3-002`
- **Spec File:** `employee_leave_management_all.spec.js`
- **Expected Result:** HTTP 500 fetch errors, HTTP 400 create/update/bulk-action errors, and network aborts should keep the page crash-free.
- **Actual Result:** Expected "Multi-Select" to appear on the screen, but it was not visible.

---

### 3. BUG-Leave - Employee Leave Management - Test 20
- **Test Serial:** `Test #20` (out of 33)
- **Test ID:** `TC-ELM-V3-003`
- **Spec File:** `employee_leave_management_all.spec.js`
- **Expected Result:** Loading spinners should appear while list and details API calls are pending and clear once loaded.
- **Actual Result:** Expected "Employee Details" to appear on the screen, but it was not visible.

---

### 4. BUG-Leave - Employee Leave Management - Test 23
- **Test Serial:** `Test #23` (out of 33)
- **Test ID:** `TC-ELM-V3-006`
- **Spec File:** `employee_leave_management_all.spec.js`
- **Expected Result:** Read-only users should see list and details while Create, Export Summary, Multi-Select, Feature Audit History, Edit, and Export PDF remain hidden.
- **Actual Result:** Expected "Employee Details" to appear on the screen, but it was not visible.

---

