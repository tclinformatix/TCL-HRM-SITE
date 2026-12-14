# Leave Policy — Manual & Automation Test Design

**Module:** Leave Management › Leave Policy  
**Routes:** `/leave-management/leave-policy` & `/leave-management/leave-policy/[id]`  
**Permission Slug:** `leave-policy` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`)  
**Unified Automation Suite:** [leave_policy_all.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_leave/01_leave_policy/leave_policy_all.spec.js) (`31` Tests)

---

## 1. Strict API Contract Matrix

| Method | Endpoint | Purpose | Key Query / Body Fields |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/service_leave_management/leave-policies/utils/` | Fetch accessible companies | `static=true` |
| `GET` | `/api/service_leave_management/leave-policies/fetch/` | Fetch paginated policy list | `company_id`, `is_active`, `search`, `page`, `page_size` |
| `GET` | `/api/service_leave_management/leave-policies/{id}/detail/` | Fetch full policy specifications | Path `{id}` |
| `POST` | `/api/service_leave_management/leave-policies/create/` | Create leave policy | `company`, `leave_type`, `leave_days_per_year`, `max_carry_forward_days`, `is_paid`, `is_active`, `is_special_leave`, `include_earned_leave`, `employee_eligibilty`, `max_earned_leave_balance`, `encashment_requests_per_year`, `encashment_policy`, `number_of_days`, `leave_earned_for_number_of_days`, workflow booleans |
| `PATCH` | `/api/service_leave_management/leave-policies/{id}/update/` | Update leave policy (no `company`) | Same fields without `company` |
| `DELETE` | `/api/service_leave_management/leave-policies/{id}/delete/` | Permanently delete policy | Path `{id}` |
| `GET` | `/api/service_leave_management/leave-policies/{id}/history/` | Record audit history | Path `{id}` |
| `GET` | `/api/service_leave_management/leave-policies/model-history/` | Feature audit history | — |

---

## 2. Test Coverage Breakdown (31 Automated Tests)

### Suite 1 — Feature, Filters, Modals, Earned Leave, Workflow, CRUD & Edit Rules (15 Tests)
- **Layout & Filters (`TC-LP-001`..`TC-LP-004`):** Main `"Leave Policies"` heading, minimized Filters by default, Company (`*`) auto-select & switch (`company_id=2`), Status (`Active`/`Inactive`), Reset disabled/enabled lifecycle, collapsed chip `(×)` clear, Company cascading reset, and Feature Audit History modal (including internal Search & Reset controls).
- **Create & Edit Modal Domain Rules (`TC-LP-005`..`TC-LP-008`, `TC-LP-014`..`TC-LP-015`):** Mandatory `*` vs optional (no `*`) validation, keyboard accessibility, empty & whitespace-only rejection, `Cancel`/`Esc`/`×` dismiss, standard Paid policy creation + redirect to Details, `Earned Leave` vs `Special Leave` mutual exclusivity + 6 conditional earned-leave fields, `Approval Workflow Configuration` multi-level switches & conditional skip checkboxes, and `max_earned_leave_balance === 0` client-side validation block on both Create and Edit modals.
- **Table, Row Actions & Details (`TC-LP-009`..`TC-LP-013`):** 25 records count badge, all 6 exact columns (`#`, `Leave Type`, `Days / Year`, `Status`, `Created At`, `Actions`), Paid/Unpaid/Special/Earned badges, debounced Search (`"search by leave type"`), Page 2 & Rows-per-page `50`, row navigation to Details (`General Policy Configuration`, `Terms and Conditions`, `Earned Leave & Encashment Settings` + Accrual Ratio, read-only Workflow, Back), Row Actions (`View Details`, `Record Audit History` with Expand/Collapse/Refresh controls, `Delete Policy`), Details Edit (`PATCH /update/` omitting `company`), Details History & Delete.

### Suite 2 — Edge Cases, Auth, RBAC, 404/401, XSS/Bounds & 14-Device Responsive (16 Tests)
- **Resilience (`TC-LP-V3-001`..`TC-LP-V3-003`, `TC-LP-V3-015`):** Empty state, HTTP `500`/`400` + network abort resilience, Promise-gated loading spinners/skeletons, invalid detail ID (`/999999` → HTTP `404`), and mid-session HTTP `401` expiry resilience.
- **Auth & RBAC (`TC-LP-V3-004`..`TC-LP-V3-006`):** Unauthenticated redirect to `/auth/sign-in`, `view=false` Access Denied (0 rows), Read-Only (`view=true` hides Create/Audit/Edit/Delete).
- **Strict Layout, Security & State Guards (`TC-LP-V3-007`..`TC-LP-V3-010`, `TC-LP-V3-016`):** Strict `"Leave Policies"` table title (catches `"All Records"` fallback), hiding optional cards on standard policy, HTTP `400` input preservation + double-submit lock, Page 2 → Filter reset to Page 1, Hard Reload (`F5`), Browser Back, `Edit → Cancel → Create New` zero stale state leak, and XSS/Bengali/500+ char + `min="0"` boundary safety.
- **Responsive & Hygiene (`TC-LP-V3-011`..`TC-LP-V3-014`):** 14-device viewport matrix (Mobile/Tablet `360px`–`1024px`, 12"–16" Laptops, 24"–4K Monitors) and zero console/runtime errors.
