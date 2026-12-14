# Bug Report — Attendance (Overtime)

**Batch / Run ID:** `BATCH-020 / RUN-396043`  
**Run Date & Time:** `2026-12-14 10:09:56`  
**Tested Target URL:** `http://localhost:3001`  
**Sub-Module:** `Attendance → Overtime` (`07_overtime`)  
**Summary (Latest Run):** 28 Total Tests | **24 Passed** | **4 Failed** | **0 Skipped** | **Pass Rate: 85.7%**  

---

## Bug List (Latest Run — 4 of 28 Failed)

### 1. BUG-Attendance - Overtime - Test 1
- **Test Serial:** `Test #1` (out of 28)
- **Test ID:** `TC-OT-001`
- **Spec File:** `overtime_all.spec.js`
- **Expected Result:** When opening Overtime Management, the heading and exact 2 tabs ("Overtime Type" active, "Overtime Record" inactive) should appear, Filters should start minimized, and initial APIs should load.
- **Actual Result:** The page opened, but the main "Overtime Management" heading did not appear at the top of the page.

---

### 2. BUG-Attendance - Overtime - Test 22
- **Test Serial:** `Test #22` (out of 28)
- **Test ID:** `TC-OT-V3-006`
- **Spec File:** `overtime_all.spec.js`
- **Expected Result:** When a read-only user opens Overtime Management, they should see Overtime Type rows while unauthorized Overtime Record tab and Add buttons stay hidden.
- **Actual Result:** The step did not work as expected (expect(locator).toHaveCount(expected) failed).

---

### 3. BUG-Attendance - Overtime - Test 23
- **Test Serial:** `Test #23` (out of 28)
- **Test ID:** `TC-OT-V3-007`
- **Spec File:** `overtime_all.spec.js`
- **Expected Result:** On Overtime Management, the table card header should strictly display "Overtime List" with exactly 1 visible table.
- **Actual Result:** Expected "Overtime List" to appear on the screen, but the page showed "All Records25 records" instead.

---

### 4. BUG-Attendance - Overtime - Test 28
- **Test Serial:** `Test #28` (out of 28)
- **Test ID:** `TC-OT-V3-012`
- **Spec File:** `overtime_all.spec.js`
- **Expected Result:** On Overtime, opening Edit then Create New should clear stale state, HTTP 400 should preserve typed data, slow POST should block double-submit, and Browser Back should return from Details.
- **Actual Result:** The expected screen element or response never appeared in time, so the action timed out.

---

