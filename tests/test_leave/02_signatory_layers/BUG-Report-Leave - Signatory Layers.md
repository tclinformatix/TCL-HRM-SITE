# Bug Report — Leave Management (Signatory Layers)

**Batch / Run ID:** `BATCH-018 / RUN-100102`  
**Run Date & Time:** `2026-12-13 16:18:20`  
**Tested Target URL:** `http://localhost:3011`  
**Sub-Module:** `Leave Management → Signatory Layers` (`02_signatory_layers`)  
**Summary (Latest Run):** 29 Total Tests | **26 Passed** | **3 Failed** | **0 Skipped** | **Pass Rate: 89.7%**  

---

## Bug List (Latest Run — 3 of 29 Failed)

### 1. BUG-Leave - Signatory Layers - Test 9
- **Test Serial:** `Test #9` (out of 29)
- **Test ID:** `TC-SL-009`
- **Spec File:** `signatory_layers_all.spec.js`
- **Expected Result:** Bulk Create Signatory Layers modal should validate policies and layers, add/remove Layer 2 dynamically, and submit POST /bulk-create/.
- **Actual Result:** Expected "Annual Leave" to appear on the screen, but it was not visible.

---

### 2. BUG-Leave - Signatory Layers - Test 10
- **Test Serial:** `Test #10` (out of 29)
- **Test ID:** `TC-SL-010`
- **Spec File:** `signatory_layers_all.spec.js`
- **Expected Result:** Step 3 Row Actions should show View Details, Edit, Record Audit History, and Delete; Edit should load GET /201/detail/ and save via PATCH /201/update/.
- **Actual Result:** An expected field, button, or section did not appear on the screen.

---

### 3. BUG-Leave - Signatory Layers - Test 12
- **Test Serial:** `Test #12` (out of 29)
- **Test ID:** `TC-SL-012`
- **Spec File:** `signatory_layers_all.spec.js`
- **Expected Result:** Signatory Layer Details should display the title, "Signatory Layer Configuration", 7-column "Assigned Signatories" table, and Back should reconstruct the Step 3 URL.
- **Actual Result:** Expected "\" to appear on the screen, but the page showed "http://localhost:3011/leave-management/signatory-layers" instead.

---

