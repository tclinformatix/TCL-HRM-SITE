# Resignation Policy — Manual & Automation Test Design

**Module:** Employee Offboarding › Resignation Policy  
**Routes:** `/offboarding/resignation-policy` & `/offboarding/resignation-policy/[id]` *(NEW `@/core`; OLD uses Details Modal)*  
**Permission Slug:** `company-resignation-policy-settings` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`)  
**Unified Automation Suite:** [resignation_policy.spec.js](tests/hrm-ui-functional/offboarding/01_resignation_policy/resignation_policy.spec.js) (`26` Tests)

---

## 1. Strict API Contract Matrix

| Method | Endpoint | Purpose | Key Query / Body Fields |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employee/employee/company-resignation-policy-settings/utils/` | Fetch accessible companies | `static=true` |
| `GET` | `/api/employee/employee/company-resignation-policy-settings/fetch/` | Fetch paginated resignation policies | `company_id`, `search`, `page`, `page_size` |
| `GET` | `/api/employee/employee/company-resignation-policy-settings/{id}/details/` | Fetch full policy details *(NEW `[id]/page.jsx`)* | Path `{id}` |
| `POST` | `/api/employee/employee/company-resignation-policy-settings/create/` | Create resignation policy | `company`, `notice_period_name`, `notice_period_days`, `description` (`null` if blank) |
| `PATCH` | `/api/employee/employee/company-resignation-policy-settings/{id}/update/` | Update resignation policy | `company`, `notice_period_name`, `notice_period_days`, `description` (`null` if blank) |
| `DELETE` | `/api/employee/employee/company-resignation-policy-settings/{id}/delete/` | Permanently delete policy | Path `{id}` |
| `GET` | `/api/employee/employee/company-resignation-policy-settings/{id}/history/` | Record audit history | Path `{id}` |
| `GET` | `/api/employee/employee/company-resignation-policy-settings/model-history/` | Feature audit history | `start_date`, `end_date`, `search`, `page` |

---

## 2. Old vs. New Architecture Parity Notes
- **Details View:** OLD opens `ResignationPolicyDetailsModal` on row click and keeps `Edit Policy` / `Delete Policy` in List Row Actions; NEW navigates to `/offboarding/resignation-policy/[id]` (`CrudDetailsPage` with 3 KPI tiles + 2 collapsible cards) and moves `Edit Record` / `Delete Record` to Details `Actions`.
- **Company Field on Edit:** OLD exposes an editable Company dropdown; NEW locks Company with an immutable banner (`Company cannot be changed after creation`).
- **Validation:** NEW enforces `maxLength={30}` on `Notice Period Name` and strict Zod `0..365` numeric bounds; OLD omits `maxLength` and allows blank/`>365` in its client JS guard.
- **Known Watchlist:** NEW `Reset` button stays disabled on multi-company tenants when `filterKeys: []` even with active search; NEW `ActionConfirmModal` repeats `"This action cannot be undone."` twice on Delete; NEW removed the legacy `/offboarding/company-resignation-policy-settings` redirect stub.

---

## 3. Test Coverage Breakdown (26 Automated Tests)

### Suite 1 — Feature, Filters, Modals, CRUD & Audit History (10 Tests: `TC-RP-001`..`TC-RP-010`)
- **Layout, Company Filter & Feature Audit (`TC-RP-001`..`TC-RP-003`):** `"Resignation Policy"` heading (PageTitle / Topbar), minimized Filters default, Company (`*`) pre-selection, dropdown search & switch (`company_id=2`), Feature Audit History modal (`GET /model-history/` + Search/Reset controls).
- **Create Modal & Domain Validation (`TC-RP-004`..`TC-RP-005`):** Mandatory (`*`) vs optional (`Description (Optional)`) labels, keyboard focus, empty & whitespace-only name block, negative days block, `0`-day immediate policy allowed, `Cancel`/`Esc`/`×` dismiss, exact `POST /create/` payload (`description: null` when blank), dual post-create flow (list refresh on OLD vs Details redirect on NEW).
- **Table, Search, Pagination, Details, Edit & Delete (`TC-RP-006`..`TC-RP-010`):** `25 records` count badge, all 6 columns (`#`, `Notice Period Name`, `Notice Period`, `Linked Resignations`, `Description`, `Actions`), `30 Days` & `4 Requests` badges, debounced Search, Page 2, Rows-per-page `50`, Details modal/page specifications, Edit pre-fill & `PATCH /101/update/`, Record Audit History (`GET /101/history/` + Expand/Collapse/Refresh), Delete (Cancel aborts, Confirm `DELETE /101/delete/`), and zero-linked blank-description policy (`id=103`).

### Suite 2 — Edge Cases, Auth, RBAC, 404/401, XSS/Bounds & 14-Device Responsive (16 Tests: `TC-RP-V3-001`..`TC-RP-V3-016`)
- **Resilience (`TC-RP-V3-001`..`003`, `014`, `015`):** Empty state, HTTP `500`/`400` + abort crash-freedom, Promise-gated loading spinners/skeletons, Edit `400` input preservation & Delete `500` resilience, invalid detail ID (`/999999` → HTTP `404`), and mid-session HTTP `401` expiry.
- **Auth & RBAC (`TC-RP-V3-004`..`006`):** Unauthenticated redirect to `/auth/sign-in`, `view=false` Access Denied (0 rows), Read-Only (`view=true` only hides Create/Audit/Edit/Delete).
- **State Guards & Security (`TC-RP-V3-007`..`009`, `016`):** Single visible table card, HTTP `400` input preservation + double-submit lock on slow `POST`, Search resetting Page 2 → Page 1, Hard Reload (`F5`), `Edit → Cancel → Create New` zero stale state, and XSS/Bengali/quotes/length safety.
- **Responsive & Console Hygiene (`TC-RP-V3-010`..`013`):** 14-device viewport matrix (Mobile/Tablet `360px`–`1024px`, 12"–16" Laptops, 24"–4K Monitors) and zero critical console/runtime errors.
