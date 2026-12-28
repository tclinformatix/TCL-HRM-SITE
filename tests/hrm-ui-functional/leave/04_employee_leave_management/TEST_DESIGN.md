# Employee Leave Management — Complete Manual & Automation Test Design

**Module:** Leave Management -> Employee Leave Management
**Routes:**
- List View: `/leave-management/employee-leave-management`
- Details View: `/leave-management/employee-leave-management/[id]`
**Permission Feature Slug:** `employee-leave-management` (`view`, `create`, `update`, `export`, `bulk`, `audit-view`, `audit-view-model`)
**Automation Spec:** `tests/hrm-ui-functional/leave/04_employee_leave_management/employee_leave_management.spec.js` (**33 Automated Tests**)

---

## 1. Architecture & API Contract Surface (20 Endpoints)

- `GET /utils/`, `GET /fetch/`, `GET /eligible-leave-policies/`, `GET /leave-policy-breakdown/`, `GET /leave-request-preview/`, `POST /create/`
- `GET /{id}/detail/`, `PATCH /{id}/update/`, `PATCH /{id}/cancel/`
- `POST /{id}/approve/`, `POST /{id}/reject/`, `POST /{id}/override-approve/`, `POST /{id}/override-reject/`, `POST /bulk-action/`
- `GET /{id}/leave-history/`, `GET /{id}/leave-availability/`, `GET /{id}/documents/{docId}/preview/`
- `GET /{id}/download_leave_request_pdf/`, `GET /download_leave_request_summary/`
- `GET /{id}/history/`, `GET /model-history/`

---

## 2. Complete Test Matrix (33 Tests)

### Part 1 — Feature & API Contract Suite (`TC-ELM-001` to `TC-ELM-017`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-ELM-001` | Page displays "Leave Management" heading, Filters starts minimized by default, and hits initial utils & fetch APIs | Cat 1 & 2 |
| `TC-ELM-002` | Company (*) filter pre-selects user company, supports search, and switching Company hits `GET /fetch/?company_id=2` | Cat 1 & 3 |
| `TC-ELM-003` | Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact query params; Reset, chip (x), and Company switch cascade reset work | Cat 3 |
| `TC-ELM-004` | Feature Audit History opens modal, hits `GET /model-history/`, displays audit logs, and closes cleanly | Cat 1 & 4 |
| `TC-ELM-005` | Create Leave Request modal loads eligible policies & breakdown, toggles Terms, blocks 0-usable policy, dismisses cleanly, and submits `POST /create/` -> Details | Cat 1 & 4 |
| `TC-ELM-006` | Create Leave Request blocks submission when `leave-request-preview` returns `can_submit=false` | Cat 4 |
| `TC-ELM-007` | Export Leave Summary modal disables date range when Specific Date is picked, supports location selection, and hits `GET /download_leave_request_summary/` | Cat 1 & 4 |
| `TC-ELM-008` | Table displays all 9 columns, search placeholder, Search API, Page 2, Rows-per-page 50, and Row Actions (View & History) | Cat 5 |
| `TC-ELM-009` | Multi-Select disables Cancelled rows, validates empty rejection comment, executes Bulk Approve & Bulk Reject (`POST /bulk-action/`) with Results modal | Cat 1, 4 & 5 |
| `TC-ELM-010` | Clicking row opens Details (`/701`), renders Employee Details, Leave Details, Documents, Leave History, and Availability (with Total footer) | Cat 1, 2 & 5 |
| `TC-ELM-011` | Details Supporting Document preview opens `LeaveDocumentPreviewModal`, fetches blob, shows Download, and closes via Esc | Cat 1 & 4 |
| `TC-ELM-012` | Details Signatory Approvals opens multi-layer flow, requires comment for Reject, and submits Approve, Reject, Override Approve & Override Reject | Cat 1 & 4 |
| `TC-ELM-013` | Details Actions -> Edit opens pre-filled `EditLeaveModal` (preview exclusion + existing docs) and submits `PATCH /701/update/` | Cat 1 & 4 |
| `TC-ELM-014` | Details Actions -> Cancel (`PATCH /cancel/`), Export PDF (`GET /download_leave_request_pdf/`), and Record Audit History (`GET /701/history/`) | Cat 1 & 4 |
| `TC-ELM-015` | Details Back returns to list and Cancelled record hides Edit & Signatory Approvals | Cat 2 & 5 |
| `TC-ELM-016` | Supporting Document File Upload (`FormData` / `multipart`) attaches PDF & PNG, removes one, submits multipart `POST /create/` and `PATCH /update/` | Cat 1 & 4 |
| `TC-ELM-017` | Cross-Year Leave Split Preview (`spans_multiple_years: true`) displays per-year day split ledgers, shortfall alert, and disables submission | Cat 4 |

### Part 2 — Edge Cases, Auth, RBAC, Titles & Responsive (`TC-ELM-V3-001` to `TC-ELM-V3-016`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-ELM-V3-001` | Empty leave requests list renders clean empty-state message without crashing | Cat 6 |
| `TC-ELM-V3-002` | HTTP 500 fetch, HTTP 400 create/update/bulk-action, and network abort stay crash-free | Cat 6 |
| `TC-ELM-V3-003` | Loading spinners appear while list and details API calls are pending and clear once resolved | Cat 6 |
| `TC-ELM-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | Cat 7 |
| `TC-ELM-V3-005` | Permission Denied (`view=false`) shows Access Denied and zero rows | Cat 7 |
| `TC-ELM-V3-006` | Read-only user sees list & details while Create, Export Summary, Multi-Select, Feature Audit History, Edit, and Export PDF are hidden | Cat 7 |
| `TC-ELM-V3-007` | Table card header strictly displays `"Leave Requests"` with exactly 1 visible table | Cat 2 |
| `TC-ELM-V3-008` | Create Leave Request preserves typed Reason on HTTP 400 and locks against duplicate POST on slow submit | Cat 4 |
| `TC-ELM-V3-009` | Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details | Cat 3 & 4 |
| `TC-ELM-V3-010` | Responsive Matrix — Mobile & Tablet (360px to 1024px) zero overflow | Cat 8 |
| `TC-ELM-V3-011` | Responsive Matrix — 12" to 16" Laptops zero overflow | Cat 8 |
| `TC-ELM-V3-012` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, 32" 4K Monitors zero overflow | Cat 8 |
| `TC-ELM-V3-013` | Zero critical console or runtime errors across Employee Leave Management flows | Cat 8 |
| `TC-ELM-V3-014` | Mutation Error Resilience — HTTP 400 on Edit `PATCH /701/update/` preserves typed Reason and HTTP 500 on Cancel stays crash-free | Cat 6 |
| `TC-ELM-V3-015` | Invalid Leave Request ID (`/999999` → HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing | Cat 6 & 7 |
| `TC-ELM-V3-016` | Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Leave Reason submit safely with zero script injection | Cat 4 & 6 |
