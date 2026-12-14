# Bug Report — Leave Management (Leave Policy)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → Leave Policy` (`01_leave_policy`)  
**Summary (Latest Run):** 31 Total Tests | **30 Passed** | **1 Failed** | **0 Skipped** | **Pass Rate: 96.8%**  

---

## Bug List (Latest Run — 1 of 31 Failed)

### 1. BUG-Leave - Leave Policy - Test 5
- **Test Serial:** `Test #5` (out of 31)
- **Test ID:** `TC-LP-005`
- **Spec File:** `leave_policy_all.spec.js`
- **Expected Result:** Create Leave Policy should mark mandatory fields with (*), block empty or whitespace-only Leave Type submission, and close cleanly via Cancel, Escape, and (x).
- **Actual Result:** Tried to click a button or menu item on screen, but another element or closed drawer blocked the click.

---

