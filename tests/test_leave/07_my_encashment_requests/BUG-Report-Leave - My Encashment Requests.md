# Bug Report — Leave Management (My Encashment Requests)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → My Encashment Requests` (`07_my_encashment_requests`)  
**Summary (Latest Run):** 28 Total Tests | **26 Passed** | **2 Failed** | **0 Skipped** | **Pass Rate: 92.9%**  

---

## Bug List (Latest Run — 2 of 28 Failed)

### 1. BUG-Leave - My Encashment Requests - Test 2
- **Test Serial:** `Test #2` (out of 28)
- **Test ID:** `TC-MER-002`
- **Spec File:** `my_encashment_requests_all.spec.js`
- **Expected Result:** Ineligible encashable state should show "Policy Ineligible", open request alert link, Encashment Conditions list, and disable "Request Encashment".
- **Actual Result:** A button stayed active (clickable) when it should have been disabled.

---

### 2. BUG-Leave - My Encashment Requests - Test 12
- **Test Serial:** `Test #12` (out of 28)
- **Test ID:** `TC-MER-012`
- **Spec File:** `my_encashment_requests_all.spec.js`
- **Expected Result:** When annual encashment quota is exhausted (requests_remaining=0) or max_encashable_days=0, the banner should show Policy Ineligible and disable Request Encashment.
- **Actual Result:** A button stayed active (clickable) when it should have been disabled.

---

