# Employee Resignation Management — Manual & Automated Test Design (UI Automation)

**Module:** Employee Offboarding → Employee Resignation Management  
**Routes:**
- List: `/offboarding/employee-resignation-management`
- Details: `/offboarding/employee-resignation-management/[id]`  
**RBAC Feature Slug:** `employee-resignation-management` (`view`, `create`, `update`, `cancel`, `submit`, `audit-view`, `audit-view-model`)  
**API Base:** `/api/employee/employee/employee-resignation-management` + HRM Signatory `/api/signatory/*`  
**Total Automated Tests:** **29** (`TC-ERM-001..013` Functional + `TC-ERM-V3-001..016` UI Automation Resilience, RBAC, Security & 14-Device Responsive)

---

## 1. Old Stable Baseline (`:3000`) vs. New `@/core` (`:3001`) Parity Audit

| Surface / Contract | Old Stable (`nexora-hrm-frontend`) | New Architecture (`TCL-HRM-SITE-TEST`) | Test Handling |
|---|---|---|---|
| **List Page Shell** | Custom `PageTitle` + `ResignationFilters` + `SmartTableSection` | Universal `CrudListPage` (`useCrudList` + `CrudFilterPanel`) | Dual heading & filter assertions |
| **Toolbar Buttons** | `Reset`, `Model History`, `Create Resignation` | `Reset`, `Feature Audit History`, `Create Resignation Request` | Dual regex matchers |
| **Search Placeholder** | `"Search by name, employee id..."` | `"Search by employee name or ID..."` | Dual regex assertion |
| **Filter Keys & Params** | `company_id`, `employee_id`, `notice_period_type`, `status` | `filterKeys: ['employee', 'notice_period_type', 'status']` | **STRICT:** Verifies `employee_id`, `notice_period_type`, `status` all filter cleanly! *(Flags any missing `dropdownRegistry` mapping for `notice_period_type` as a real regression.)* |
| **Create Modal Policy Default** | Auto-selects first policy (`policies[0]`) | Starts blank; user must select policy | Test explicitly picks policy so both behave deterministically |
| **Notice Start Date `min`** | No `min="today"` on Create | `min="today"` enforced on Create | Test selects future date (valid on both) |
| **Reason Details Visibility** | Always visible textarea; required when `"Other"` | Conditionally rendered `RHFTextInput` only when `"Other"` | Test selects `"Other"` and verifies conditional requirement on both |
| **Payment in Lieu Conditional** | Shown when policy is `payment_in_lieu` or name contains `"lieu"` | Same (`isLieuOption` + `RHFCurrencyInput`) | Verified end-to-end in `TC-ERM-006` |
| **Multipart FormData Payload** | `employee`, `resignation_reason`, `notice_period_type`, `actual_notice_period_days`, `notice_period_start_date`, `last_working_day`, `payment_in_lieu_amount`, `reason_details`, `employee_comments`, `resignation_letter` | Same + `company` | `parseMultipartBody()` verifies exact FormData fields + uploaded PDF filename |
| **Cancel Workflow** | Standalone `Cancel` button → `ActionConfirmModal` (no reason) → `PATCH /{id}/cancel/` | Inside `Actions` dropdown → `WorkflowActionModal` (**requires Reason `*`**) → `resignationApi.cancel(id)` (discards 2nd arg — known NEW quirk) | `clickDetailsAction` + `confirmActionModal` fills reason if prompted and verifies `PATCH /301/cancel/` |
| **Signatory Approvals** | Standalone `Signatory Approvals` button → `<SignatoryCard asModal isHrm />` | Same via `DetailsHeader` | Full 4-action verification (`Approve`, `Reject`, `Override Approve`, `Override Reject`) + mandatory comment validation |
| **Delete Action** | Not supported (`includeDelete: false`) | Not supported (`includeDelete: false`) | Verified absent |

---

## 2. Strict API Contract Whitelist (11 Endpoints)

| # | Method | Path | Purpose |
|---|---|---|---|
| 1 | `GET` | `/api/employee/employee/employee-resignation-management/utils/` | Static lookups (`static=true`), company resignation policies (`resignation_policy=true`), remote employee search (`employee=true`) |
| 2 | `GET` | `/api/employee/employee/employee-resignation-management/fetch/` | Paginated, filtered, and searched resignation list |
| 3 | `POST` | `/api/employee/employee/employee-resignation-management/create/` | Multipart FormData creation (with optional `resignation_letter` file) |
| 4 | `GET` | `/api/employee/employee/employee-resignation-management/{id}/details/` | Record details including `employee_details`, `signatory_details`, and workflow flags |
| 5 | `PATCH` | `/api/employee/employee/employee-resignation-management/{id}/update/` | Multipart FormData update |
| 6 | `POST` | `/api/employee/employee/employee-resignation-management/{id}/submit/` | Submit draft resignation into signatory workflow |
| 7 | `PATCH` | `/api/employee/employee/employee-resignation-management/{id}/cancel/` | Cancel active resignation |
| 8 | `GET` | `/api/employee/employee/employee-resignation-management/{id}/history/` | Record-level audit history |
| 9 | `GET` | `/api/employee/employee/employee-resignation-management/model-history/` | Feature-level audit history |
| 10 | `POST` | `/api/signatory/{pk}/approve/` & `/api/signatory/{pk}/reject/` | Layer signatory approve / reject (comment mandatory on reject) |
| 11 | `POST` | `/api/signatory/override-approve/` & `/api/signatory/override-reject/` | Executive override approve / reject (comment mandatory on override reject) |

---

## 3. Automated Test Matrix (29 Tests)

| Group | Test IDs | Coverage Highlights |
|---|---|---|
| **Core Functional (13)** | `TC-ERM-001` – `TC-ERM-013` | Initial load & minimized filters, Company switch, Employee/Notice Policy/Status filters + Reset + collapsed chip `(x)` + cascade reset, Feature Audit History, Create validation + live LWD & Exit Date calculation + clean dismiss, Conditional `"Other"` Reason Details + `"Payment in Lieu"` + multipart PDF upload -> Details, 8-col Table + Search + Page 2 + Rows-per-page 50 + Row Actions, Details 3 cards + letter download + Back, Edit multipart PATCH, Submit workflow, Cancel workflow, Signatory Approvals 4 actions + comment guards, Record Audit History + finalized record hiding mutation actions |
| **UI Automation V3 (16)** | `TC-ERM-V3-001` – `TC-ERM-V3-016` | Empty state, HTTP 500/400/Abort crash-free resilience, List & Details loading indicators, Unauthenticated redirect, Permission Denied (`view=false`), Read-Only RBAC (`view=true` only), Single visible table, HTTP 400 data preservation & double-submit POST lock, Filter resets Page 2→1 + Hard Reload + Browser Back + Edit→Create zero stale state, 14-device Responsive Matrix (Mobile/Tablet, Laptop, Desktop Monitor), Zero critical console errors, Edit 400 + Submit/Cancel 500 resilience, Invalid ID 404 & mid-session 401 expiry, XSS/Bengali/Quotes/500+ char boundary security |
