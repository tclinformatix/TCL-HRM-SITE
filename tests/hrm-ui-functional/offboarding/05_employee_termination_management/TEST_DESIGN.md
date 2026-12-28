# Employee Termination Management — Manual & Automated Test Design (UI Automation)

**Module:** Employee Offboarding → Employee Termination Management  
**Routes:**
- List: `/offboarding/employee-termination-management`
- Details: `/offboarding/employee-termination-management/[id]`  
**RBAC Feature Slug:** `employee-termination-management` (`view`, `create`, `update`, `cancel`, `submit`, `audit-view`, `audit-view-model`)  
**API Base:** `/api/employee/employee/employee-termination-management` + HRM Signatory `/api/signatory/*`  
**Total Automated Tests:** **29** (`TC-ETM-001..013` Functional + `TC-ETM-V3-001..016` UI Automation Resilience, RBAC, Security & 14-Device Responsive)

---

## 1. Old Stable Baseline (`:3000`) vs. New `@/core` (`:3001`) Parity Audit

| Surface / Contract | Old Stable (`nexora-hrm-frontend`) | New Architecture (`TCL-HRM-SITE-TEST`) | Test Handling |
|---|---|---|---|
| **List Page Shell** | Custom `PageTitle` + `TerminationFilters` + `SmartTableSection` | Universal `CrudListPage` (`useCrudList` + `CrudFilterPanel`) | Dual heading & filter assertions |
| **Toolbar Buttons** | `Reset`, `Model History`, `Create Termination` | `Reset`, `Feature Audit History`, `Create Termination Record` | Dual regex matchers |
| **Filter Labels & Params** | `Company`, `Employee`, `Termination Type`, `Reason`, `Notice Type` (`notice_period_type`), `Status` | `Company`, `Employee`, `Termination Type`, `Termination Reason`, `Notice Period Policy` (`termination_policy`), `Status` | Dual label matchers + verifies exact query param (`notice_period_type` / `termination_policy`) |
| **Create Modal Title & Submit** | `"Create Employee Termination"` / `"Create Termination"` | `"Create Termination Record"` / `"Create Record"` | Dual regex matchers |
| **Mutual Agreement Conditional Fields** | Always visible; `Settlement Amount > 0` & `Employee Mutual Agreement Acknowledged` checkbox required when type is `mutual_agreement` / `early_retirement` / `voluntary_redundancy` | Conditionally mounted only when Mutual type selected; same required rules | Strictly verified end-to-end in `TC-ETM-007` |
| **Dual File Attachments** | `termination_letter` + `supporting_documents` (`Form.Control type="file"`) | Same via two `<RHFFileInput>` components | Both uploaded and verified in `parseMultipartBody()` (`TC-ETM-006`) |
| **Table Columns (10)** | `#`, `Employee`, `Termination Type`, `Reason`, `Initiated By`, `Initiation Date`, `Notice Type`, `Last Working Day`, `Status`, `Actions` | Identical 10 columns | Strict 10-column assertion in `TC-ETM-008` |
| **Details Page Cards (4)** | `Employee Profile`, `Termination Terms & Timeline`, `Financial & Agreement Overview`, `Statement, Comments & Documents` | Same 4 cards + 4 KPI tiles | Verified in `TC-ETM-009` including both document download buttons |
| **Cancel Workflow** | Standalone `Cancel` -> `ActionConfirmModal` -> `PATCH /501/cancel/` | `Actions` dropdown -> `WorkflowActionModal` (requires Reason `*`) -> `terminationApi.cancel(id)` (discards 2nd arg — known NEW quirk) | `clickDetailsAction` + `confirmActionModal` verifies `PATCH /501/cancel/` |
| **Signatory Approvals** | Standalone `Signatory Approvals` -> `<SignatoryCard asModal isHrm />` | Same via `DetailsHeader` | Full 4-action verification (`Approve`, `Reject`, `Override Approve`, `Override Reject`) + mandatory comment validation |

---

## 2. Strict API Contract Whitelist (11 Endpoints)

| # | Method | Path | Purpose |
|---|---|---|---|
| 1 | `GET` | `/api/employee/employee/employee-termination-management/utils/` | Static lookups (`termination_type`, `termination_reason`, `initiated_by`, `status`), `termination_policy`, and remote `employee` search |
| 2 | `GET` | `/api/employee/employee/employee-termination-management/fetch/` | Paginated, multi-filtered, and searched termination list |
| 3 | `POST` | `/api/employee/employee/employee-termination-management/create/` | Multipart FormData creation (with dual `termination_letter` + `supporting_documents`) |
| 4 | `GET` | `/api/employee/employee/employee-termination-management/{id}/details/` | Full termination details with financial overview, dual attachments, & `signatory_details` |
| 5 | `PATCH` | `/api/employee/employee/employee-termination-management/{id}/update/` | Multipart FormData update |
| 6 | `POST` | `/api/employee/employee/employee-termination-management/{id}/submit/` | Submit draft termination into signatory workflow |
| 7 | `PATCH` | `/api/employee/employee/employee-termination-management/{id}/cancel/` | Cancel active termination record |
| 8 | `GET` | `/api/employee/employee/employee-termination-management/{id}/history/` | Record-level audit history |
| 9 | `GET` | `/api/employee/employee/employee-termination-management/model-history/` | Feature-level audit history |
| 10 | `POST` | `/api/signatory/{pk}/approve/` & `/api/signatory/{pk}/reject/` | Layer signatory approve / reject (comment mandatory on reject) |
| 11 | `POST` | `/api/signatory/override-approve/` & `/api/signatory/override-reject/` | Executive override approve / reject (comment mandatory on override reject) |

---

## 3. Automated Test Matrix (29 Tests)

| Group | Test IDs | Coverage Highlights |
|---|---|---|
| **Core Functional (13)** | `TC-ETM-001` – `TC-ETM-013` | Initial load & minimized filters, Company switch, All 5 dependent filters + Reset + collapsed chip `(x)` + Company cascade reset, Feature Audit History, Create labels/focus/empty block/live LWD & Becomes Terminated On/clean dismiss, Standard Company Termination with dual multipart file uploads (`termination_letter` + `supporting_documents`), Mutual Agreement conditional validation (`Settlement Amount > 0` + checkbox) & `"Other"` Reason Details, 10-column Table + Search + Page 2 + Rows-per-page 50 + Row Actions, Details 4 cards + dual document downloads + Back, Edit multipart PATCH, Submit & Cancel workflows, Signatory Approvals 4 actions + comment guards, Record Audit History + finalized `/502` hiding mutations |
| **UI Automation V3 (16)** | `TC-ETM-V3-001` – `TC-ETM-V3-016` | Empty state, HTTP 500/400/Abort resilience, List & Details loading indicators, Unauthenticated redirect, Permission Denied (`view=false`), Read-Only RBAC (`view=true` only), Single visible table, HTTP 400 data preservation & double-submit lock, Filter resets Page 2→1 + Hard Reload + Browser Back + Edit→Create zero stale state, 14-device Responsive Matrix, Zero critical console errors, Edit 400 + Submit/Cancel 500 resilience, Invalid ID 404 & mid-session 401 expiry, XSS/Bengali/Quotes/500+ char boundary security |
