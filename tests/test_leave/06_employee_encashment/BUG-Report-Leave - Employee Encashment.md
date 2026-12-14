# Bug Report — Leave Management (Employee Encashment Management)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → Employee Encashment Management` (`06_employee_encashment`)  
**Summary (Latest Run):** 29 Total Tests | **27 Passed** | **2 Failed** | **0 Skipped** | **Pass Rate: 93.1%**  

---

## Bug List (Latest Run — 2 of 29 Failed)

### 1. BUG-Leave - Employee Encashment - Test 7
- **Test Serial:** `Test #7` (out of 29)
- **Test ID:** `TC-EE-007`
- **Spec File:** `employee_encashment_all.spec.js`
- **Expected Result:** Employee Encashment table should render all 9 columns, Origin badges, working search, Page 2 pagination, and Rows per page 50.
- **Actual Result:** The step did not work as expected (Expected column "Request ID").

---

### 2. BUG-Leave - Employee Encashment - Test 28
- **Test Serial:** `Test #28` (out of 29)
- **Test ID:** `TC-EE-V3-015`
- **Spec File:** `employee_encashment_all.spec.js`
- **Expected Result:** Visiting an invalid HR Encashment ID (HTTP 404) or encountering mid-session HTTP 401 expiry should degrade gracefully without crashing.
- **Actual Result:** The step did not work as expected (expect(received).toBe(expected) // Object.is equality).

---

