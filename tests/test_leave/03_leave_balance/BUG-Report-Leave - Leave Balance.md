# Bug Report — Leave Management (Leave Balance)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → Leave Balance` (`03_leave_balance`)  
**Summary (Latest Run):** 29 Total Tests | **28 Passed** | **1 Failed** | **0 Skipped** | **Pass Rate: 96.6%**  

---

## Bug List (Latest Run — 1 of 29 Failed)

### 1. BUG-Leave - Leave Balance - Test 8
- **Test Serial:** `Test #8` (out of 29)
- **Test ID:** `TC-LB-008`
- **Spec File:** `leave_balance_all.spec.js`
- **Expected Result:** Row Actions should show View Details, Carry Forward, and Record Audit History (no Delete); Carry Forward should hit POST /301/carry-forward/ and refresh.
- **Actual Result:** Expected "Carry Forward" to appear on the screen, but the page showed "View DetailsRecord Audit History" instead.

---

