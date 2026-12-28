# My Resignation Requests — Manual & Automated Test Design (UI Automation)

**Module:** Employee Offboarding → My Resignation Requests (Self-Service)  
**Routes:**
- List: `/offboarding/my-resignation-requests`
- Details: `/offboarding/my-resignation-requests/[id]`  
**RBAC Feature Slug:** `employee-resignation-request` *(singular!)* (`view`, `create`, `update`, `cancel`, `submit` — NO delete, NO audit history)  
**API Base:** `/api/employee/employee/employee-resignation-requests` (+ `/api/system_manager/common-properties/my-profile/` on NEW, optional `/api/employee/employee/company-resignation-policy-settings/fetch/` fallback on OLD, and `/api/signatory/*`)  
**Total Automated Tests:** **26** (`TC-MRR-001..010` Functional + `TC-MRR-V3-001..016` UI Automation Resilience, RBAC, Security & 14-Device Responsive)

---

## 1. Old Stable Baseline (`:3000`) vs. New `@/core` (`:3001`) Parity Audit & Regressions

| Surface / Contract | Old Stable (`nexora-hrm-frontend`) | New Architecture (`TCL-HRM-SITE-TEST`) | Test Handling |
|---|---|---|---|
| **Self-Service Scope** | No Company filter, no Audit History, no Delete | Same (`requireCompany: false`, `filterKeys: ['status']`) | Strictly verified in `TC-MRR-001` |
| **Table Column 3 Header** | `Notice Period Type` | `Notice Type` | Dual matcher `/Notice( Period)? Type/i` |
| **List Search Bar** | Absent on Old | Added (`"Search resignation requests..."`) | Table test checks 7 columns, Page 2, Rows-per-page 50, and Row Action `View Details` only |
| **Create Modal `Notice Period (Days)`** | **`disabled` & `readOnly`** (policy-locked so employees cannot self-reduce notice!) | **REGRESSION:** Editable `<RHFNumberInput>` without `disabled`/`readOnly`! | **STRICT (`TC-MRR-004`):** Asserts `Notice Period (Days)` is locked (`disabled` or `readOnly`) |
| **Edit Modal `Notice Period (Days)` & `min="today"`** | **`disabled` & `readOnly`** + `min="today"` past-date lock | **REGRESSION:** Editable days + dropped `min="today"` on Edit! | **STRICT (`TC-MRR-008`):** Asserts both policy lock and past-date calendar lock on Edit |
| **Modal Submit Labels** | Create: `Create Request` / Edit: `Save Changes` | Create: `Create Resignation` / Edit: `Update Resignation` | Dual regex matchers |
| **Multipart Payload** | Omits `employee` and `company` (self-service derived server-side) | Same | Explicitly asserts `fields.employee` and `fields.company` are absent |
| **Cancel Workflow** | Standalone `Cancel` -> `ActionConfirmModal` -> `PATCH /401/cancel/` | `Actions` dropdown -> `WorkflowActionModal` (requires Reason) -> `myResignationRequestApi.cancel(id)` (discards 2nd arg — known NEW quirk) | `clickDetailsAction` + `confirmActionModal` verifies `PATCH /401/cancel/` |
| **HTTP 404 Details Page** | Infinite `<LoadingComponent />` spinner (known OLD defect) | Clean `RecordNotFoundCard` with Back button | Verified via `assertInvalidDetailIdResilience` in `TC-MRR-V3-015` |

---

## 2. Strict API Contract Whitelist (9 Endpoints)

| # | Method | Path | Purpose |
|---|---|---|---|
| 1 | `GET` | `/api/employee/employee/employee-resignation-requests/utils/` | Static lookups (`resignation_reason`, `status`) & company `resignation_policy` |
| 2 | `GET` | `/api/employee/employee/employee-resignation-requests/fetch/` | Paginated, status-filtered self-service list |
| 3 | `POST` | `/api/employee/employee/employee-resignation-requests/create/` | Multipart FormData self-service resignation creation |
| 4 | `GET` | `/api/employee/employee/employee-resignation-requests/{id}/details/` | Request details including `signatory_details` & workflow flags |
| 5 | `PATCH` | `/api/employee/employee/employee-resignation-requests/{id}/update/` | Multipart FormData self-service update |
| 6 | `POST` | `/api/employee/employee/employee-resignation-requests/{id}/submit/` | Submit draft resignation request |
| 7 | `PATCH` | `/api/employee/employee/employee-resignation-requests/{id}/cancel/` | Cancel active resignation request |
| 8 | `GET` | `/api/employee/employee/company-resignation-policy-settings/fetch/` | Legacy OLD policy fallback if utils policy fetch returns empty |
| 9 | `POST` | `/api/signatory/*` | Signatory workflow viewing (employee read-only view on self-service) |

---

## 3. Automated Test Matrix (26 Tests)

| Group | Test IDs | Coverage Highlights |
|---|---|---|
| **Core Functional (10)** | `TC-MRR-001` – `TC-MRR-010` | Initial load + minimized Status-only filter (no Company/Audit), Status filter + Reset + collapsed chip `(x)`, Create labels/focus/empty block/live LWD/clean dismiss, **STRICT policy-locked Notice Period Days + `min="today"` past-date lock**, Conditional `"Other"` + `"Payment in Lieu"` + multipart PDF upload (omitting `employee`/`company`) -> Details, 7-column table + Page 2 + Rows-per-page 50 + View-only Row Action, Details cards + Letter download + Signatory Approvals modal + Back, **STRICT Edit policy lock + `min="today"`** + multipart PATCH `/401/update/`, Submit & Cancel workflows, Finalized `/402` hiding Edit/Submit/Cancel |
| **UI Automation V3 (16)** | `TC-MRR-V3-001` – `TC-MRR-V3-016` | Empty state, HTTP 500/400/Abort resilience, List & Details loading indicators, Unauthenticated redirect, Permission Denied (`employee-resignation-request: view=false`), Read-Only RBAC (`view=true` only), Single visible table, HTTP 400 data preservation & double-submit lock, Status filter resets Page 2→1 + Hard Reload + Browser Back + Edit→Create zero stale state, 14-device Responsive Matrix, Zero critical console errors, Edit 400 + Submit/Cancel 500 resilience, Invalid ID 404 & mid-session 401 expiry, XSS/Bengali/Quotes/500+ char boundary security |
