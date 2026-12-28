# Termination Policy — Manual & Automation Test Design

**Module:** Employee Offboarding › Termination Policy  
**Routes:** `/offboarding/termination-policy` & `/offboarding/termination-policy/[id]`  
**Permission Slug:** `company-termination-policy-settings` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`)  
**Unified Automation Suite:** [termination_policy.spec.js](tests/hrm-ui-functional/offboarding/02_termination_policy/termination_policy.spec.js) (`26` Tests)

---

## 1. Strict API Contract Matrix

| Method | Endpoint | Purpose | Key Query / Body Fields |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employee/employee/company-termination-policy-settings/utils/` | Fetch accessible companies | `static=true` |
| `GET` | `/api/employee/employee/company-termination-policy-settings/fetch/` | Fetch paginated termination policies | `company_id`, `search`, `page`, `page_size` |
| `GET` | `/api/employee/employee/company-termination-policy-settings/{id}/details/` | Fetch full policy details | Path `{id}` |
| `POST` | `/api/employee/employee/company-termination-policy-settings/create/` | Create termination policy | `company`, `notice_period_name`, `notice_period_days`, `description` (`""` OLD / `null` NEW when blank) |
| `PATCH` | `/api/employee/employee/company-termination-policy-settings/{id}/update/` | Update termination policy | `notice_period_name`, `notice_period_days`, `description` (+ `company` on NEW) |
| `DELETE` | `/api/employee/employee/company-termination-policy-settings/{id}/delete/` | Permanently delete policy | Path `{id}` |
| `GET` | `/api/employee/employee/company-termination-policy-settings/{id}/history/` | Record audit history | Path `{id}` |
| `GET` | `/api/employee/employee/company-termination-policy-settings/model-history/` | Feature audit history | `start_date`, `end_date`, `search`, `page` |

---

## 2. Old vs. New Architecture Parity Notes
- **Dedicated Details Page on Both:** Both OLD and NEW navigate to `/offboarding/termination-policy/[id]` on row click and after creation, keeping `Edit`, `Record Audit History`, and `Delete` on the Details page (`Row Actions` shows `View Details` and `Record Audit History`).
- **Dropped Column Parity Regression (NEW):** OLD list table renders **7 columns** including `Created At`; NEW `useTerminationPolicyTableConfig.js` dropped `Created At` (6 columns). Kept **strict** in `TC-TP-006`.
- **Payload Diffs:** OLD sends `description: ""` when blank and omits `company` on `PATCH /update/`; NEW sends `description: null` and includes `company: Number(...)`.
- **Error State Fix (NEW vs OLD):** OLD `[id]/page.jsx` renders an infinite spinner when `/details/` returns 404 (`!details` stays in loading branch); NEW `DetailsStateGuard` renders `RecordNotFoundCard`.

---

## 3. Test Coverage Breakdown (26 Automated Tests)

### Suite 1 — Feature, Filters, Modals, CRUD & Details Flows (10 Tests: `TC-TP-001`..`TC-TP-010`)
- **Layout, Company Filter & Feature Audit (`TC-TP-001`..`TC-TP-003`):** `"Termination Policy"` heading, minimized Filters default, Company (`*`) pre-select/search/switch (`company_id=2`), Feature Audit History modal (`GET /model-history/` + Search/Reset controls).
- **Create Modal & Domain Validation (`TC-TP-004`..`TC-TP-005`):** Mandatory (`*`) vs optional labels, keyboard accessibility, empty/whitespace block, negative notice days block, `0`-day immediate dismissal allowed, `Cancel`/`Esc`/`×` dismiss, exact `POST /create/` payload & redirect to `/offboarding/termination-policy/205`.
- **Table, Row Actions, Details, Edit & Delete (`TC-TP-006`..`TC-TP-010`):** `25 records` count badge, all 7 columns (`#`, `Notice Period Name`, `Notice Period`, `Linked Terminations`, `Description`, `Created At`, `Actions`), badges, debounced Search, Page 2, Rows-per-page `50`, Row Actions (`View Details`, `Record Audit History`), Details `/201` (`Policy Specifications`, `30 Days`, `3 Records`, Back to list), Details `Edit` (`PATCH /201/update/`), Details `Record Audit History` (`GET /201/history/`) & `Delete` (Cancel aborts + Confirm `DELETE /201/delete/` → list), and zero-day Immediate Dismissal policy (`/202`).

### Suite 2 — Edge Cases, Auth, RBAC, 404/401, XSS/Bounds & 14-Device Responsive (16 Tests: `TC-TP-V3-001`..`TC-TP-V3-016`)
- **Resilience (`TC-TP-V3-001`..`003`, `014`, `015`):** Empty state, HTTP `500`/`400` + abort resilience, delayed list & details loading indicators, Edit `400` preservation & Delete `500` resilience, invalid detail ID (`/999999` → HTTP `404`), and mid-session HTTP `401` expiry.
- **Auth & RBAC (`TC-TP-V3-004`..`006`):** Unauthenticated redirect to `/auth/sign-in`, `view=false` Access Denied (0 rows), Read-Only (`view=true` only hides Create/Audit/Edit/Delete on both list and details).
- **State Guards & Security (`TC-TP-V3-007`..`009`, `016`):** Single visible table card, HTTP `400` input preservation + double-submit lock, Search resetting Page 2 → Page 1, Hard Reload (`F5`), Browser Back, `Edit → Create` zero stale state, and XSS/Bengali/quotes/length boundary safety.
- **Responsive & Console Hygiene (`TC-TP-V3-010`..`013`):** 14-device viewport matrix (Mobile/Tablet, 12"–16" Laptops, 24"–4K Monitors) and zero critical console/runtime errors.
