# Bug Report — Leave Management (My Leave Requests)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → My Leave Requests` (`05_my_leave_requests`)  
**Summary (Latest Run):** 33 Total Tests | **28 Passed** | **5 Failed** | **0 Skipped** | **Pass Rate: 84.8%**  

---

## Bug List (Latest Run — 5 of 33 Failed)

### 1. BUG-Leave - My Leave Requests - Test 8
- **Test Serial:** `Test #8` (out of 33)
- **Test ID:** `TC-MLR-008`
- **Spec File:** `my_leave_requests_all.spec.js`
- **Expected Result:** My Requests table should render all 7 columns, working search, Page 2 pagination, Rows per page 50, and Row Actions (View & Export PDF).
- **Actual Result:** Expected "Export PDF" to appear on the screen, but the page showed "View DetailsRecord Audit History" instead.

---

### 2. BUG-Leave - My Leave Requests - Test 10
- **Test Serial:** `Test #10` (out of 33)
- **Test ID:** `TC-MLR-010`
- **Spec File:** `my_leave_requests_all.spec.js`
- **Expected Result:** Clicking an image attachment on Details should open the lightbox preview modal with Download Original and close via Esc.
- **Actual Result:** An expected field, button, or section did not appear on the screen.

---

### 3. BUG-Leave - My Leave Requests - Test 16
- **Test Serial:** `Test #16` (out of 33)
- **Test ID:** `TC-MLR-016`
- **Spec File:** `my_leave_requests_all.spec.js`
- **Expected Result:** Attaching supporting documents in Apply for Leave & Edit Leave Request modals should allow file removal and submit multipart/form-data requests.
- **Actual Result:** The expected screen element or response never appeared in time, so the action timed out.

---

### 4. BUG-Leave - My Leave Requests - Test 17
- **Test Serial:** `Test #17` (out of 33)
- **Test ID:** `TC-MLR-017`
- **Spec File:** `my_leave_requests_all.spec.js`
- **Expected Result:** When a self-service leave range spans multiple years with a shortfall, Apply for Leave should display per-year split ledgers, show the blocking reason, and disable submission.
- **Actual Result:** Expected "Annual Leave" to appear on the screen, but it never showed up.

---

### 5. BUG-Leave - My Leave Requests - Test 18
- **Test Serial:** `Test #18` (out of 33)
- **Test ID:** `TC-MLR-V3-001`
- **Spec File:** `my_leave_requests_all.spec.js`
- **Expected Result:** When no self-service leave requests exist, a clean empty state should render without crashing.
- **Actual Result:** An expected field, button, or section did not appear on the screen.

---

