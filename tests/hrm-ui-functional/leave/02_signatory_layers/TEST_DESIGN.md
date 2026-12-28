# Signatory Layers — Complete Manual & Automation Test Design

**Module:** Leave Management -> Signatory Layers
**Routes:**
- List / 3-Step Progressive Drill-Down: `/leave-management/signatory-layers`
- Details View: `/leave-management/signatory-layers/[id]`
**Permission Feature Slug:** `leave-signatory-layers` (`view`, `create`, `update`, `delete`, `audit-view`, `audit-view-model`)
**Automation Spec:** `tests/hrm-ui-functional/leave/02_signatory_layers/signatory_layers.spec.js` (**29 Automated Tests**)

---

## 1. Architecture & API Contract Surface (12 Endpoints)

| # | Method | Endpoint | Trigger |
|---|---|---|---|
| 1 | `GET` | `/api/service_leave_management/leave-signatory-layers/fetch-companies/` | Step 1 Companies list (`page`, `page_size`, `search`) |
| 2 | `GET` | `/api/service_leave_management/leave-signatory-layers/fetch-locations/` | Step 2 Locations list (`company_id`, `page`, `page_size`, `search`) |
| 3 | `GET` | `/api/service_leave_management/leave-signatory-layers/fetch-leave-types/` | Step 3 Leave Types accordion (`company_id`, `location_id`, `page`, `page_size`, `search`) |
| 4 | `GET` | `/api/service_leave_management/leave-signatory-layers/fetch/` | Expanding a Leave Type accordion (`company_id`, `location_id`, `policy_id`) |
| 5 | `GET` | `/api/service_leave_management/leave-signatory-layers/utils/` | Breadcrumb name resolution & modal dropdowns (`companies`, `locations`, `departments`, `leave`, `employees`) |
| 6 | `GET` | `/api/service_leave_management/leave-signatory-layers/{id}/detail/` | Details page load & Edit modal hydration |
| 7 | `POST` | `/api/service_leave_management/leave-signatory-layers/create/` | Create Signatory Layer modal submit |
| 8 | `POST` | `/api/service_leave_management/leave-signatory-layers/bulk-create/` | Bulk Create Signatory Layers modal submit |
| 9 | `PATCH` | `/api/service_leave_management/leave-signatory-layers/{id}/update/` | Edit Signatory Layer modal submit |
| 10 | `DELETE` | `/api/service_leave_management/leave-signatory-layers/{id}/delete/` | Delete confirmation (Step 3 row or Details) |
| 11 | `GET` | `/api/service_leave_management/leave-signatory-layers/{id}/history/` | Record Audit History modal |
| 12 | `GET` | `/api/service_leave_management/leave-signatory-layers/model-history/` | Feature Audit History modal |

---

## 2. Complete Test Matrix (29 Tests)

### Part 1 — Feature & API Contract Suite (`TC-SL-001` to `TC-SL-013`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-SL-001` | Step 1 renders "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and hits `GET /fetch-companies/` | Cat 1 & 2 |
| `TC-SL-002` | Step 1 Companies search (`"Search by company name"`), Page 2 pagination, and rows-per-page (`page_size=50`) send exact query params | Cat 3 & 5 |
| `TC-SL-003` | Step 1 -> Step 2 drill-down hits `GET /fetch-locations/?company_id=1`, displays `"Locations — <company>"`, and supports search & pagination | Cat 1, 2 & 5 |
| `TC-SL-004` | Step 2 -> Step 3 drill-down hits `GET /fetch-leave-types/`, renders `"Leave Types & Approval Workflows"` accordion, and breadcrumb/Back navigates cleanly | Cat 1 & 2 |
| `TC-SL-005` | Step 3 accordion expand/collapse, Expand All / Collapse All toggle, empty policy state (`"Add First Layer"`), and 6-column inner layers table | Cat 1 & 5 |
| `TC-SL-006` | Clicking signatory chip or `"+1 more"` badge opens `SignatoryListModal` with 5-column breakdown and closes via Close/Esc | Cat 4 & 5 |
| `TC-SL-007` | Feature Audit History opens modal, hits `GET /model-history/`, displays audit log, and closes cleanly | Cat 1 & 4 |
| `TC-SL-008` | Create Signatory Layer modal pre-selects context, validates empty signatories, dismisses via Cancel/Esc/(x), and submits `POST /create/` -> Details | Cat 1 & 4 |
| `TC-SL-009` | Bulk Create Signatory Layers modal validates policies & layers, adds/removes Layer 2 dynamically, and submits `POST /bulk-create/` | Cat 1 & 4 |
| `TC-SL-010` | Step 3 Row Actions shows View Details, Edit, Record Audit History, Delete; Edit modal loads `GET /201/detail/` & saves `PATCH /201/update/` | Cat 1, 4 & 5 |
| `TC-SL-011` | Step 3 Row Actions -> Record Audit History (`GET /201/history/`) and Delete (Cancel + Confirm `DELETE /201/delete/`) | Cat 1, 4 & 5 |
| `TC-SL-012` | Details page (`/201`) renders title, `"Signatory Layer Configuration"` & `"Assigned Signatories"` (7-col table), and Back reconstructs Step 3 URL | Cat 1, 2 & 5 |
| `TC-SL-013` | Details page Actions -> Edit (`PATCH /201/update/`), Record Audit History (`GET /201/history/`), and Delete (Cancel + Confirm -> Step 3) | Cat 1 & 4 |

### Part 2 — Edge Cases, Auth, RBAC, Titles & Responsive (`TC-SL-V3-001` to `TC-SL-V3-016`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-SL-V3-001` | Empty states at Step 1 (No companies), Step 2 (No locations), and Step 3 (No Leave Types Found) render cleanly | Cat 6 |
| `TC-SL-V3-002` | HTTP 500 on fetch, HTTP 400 on create/update, and network abort stay crash-free | Cat 6 |
| `TC-SL-V3-003` | Loading spinners appear cleanly while Step 1, Step 3, policy layers, and Details calls are pending and clear once loaded | Cat 6 |
| `TC-SL-V3-004` | Unauthenticated user accessing `/leave-management/signatory-layers` redirects to `/auth/sign-in` | Cat 7 |
| `TC-SL-V3-005` | Permission Denied (`leave-signatory-layers: view=false`) displays Access Denied and exposes zero rows | Cat 7 |
| `TC-SL-V3-006` | Read-only user (`view=true` only) drills down to Step 3 & Details while Bulk Create, Add Layer, Feature Audit History, Edit, and Delete are hidden | Cat 7 |
| `TC-SL-V3-007` | Step 1 & Step 2 table headers strictly display `"Companies"` and `"Locations — <company>"` and render exactly 1 visible table | Cat 2 |
| `TC-SL-V3-008` | Create modal preserves selected signatories on HTTP 400 and double-submit lock prevents duplicate POST on slow submit | Cat 4 |
| `TC-SL-V3-009` | Hard Reload preserves Step 3 URL, Browser Back returns Step 3 -> Step 2 -> Step 1, and Edit->Create has zero stale state | Cat 3 & 4 |
| `TC-SL-V3-010` | Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow | Cat 8 |
| `TC-SL-V3-011` | Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow | Cat 8 |
| `TC-SL-V3-012` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow | Cat 8 |
| `TC-SL-V3-013` | Zero critical console or runtime errors across full Signatory Layers drill-down, modals, and details flows | Cat 8 |
| `TC-SL-V3-014` | Mutation Error Resilience — HTTP 400 on Edit `PATCH /201/update/` and HTTP 500 on Delete `DELETE /201/delete/` stay crash-free | Cat 6 |
| `TC-SL-V3-015` | Invalid Signatory Layer ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing | Cat 6 & 7 |
| `TC-SL-V3-016` | Security & Special Character Search Safety — XSS/quote/Bengali search queries execute safely with zero script injection | Cat 4 & 6 |
