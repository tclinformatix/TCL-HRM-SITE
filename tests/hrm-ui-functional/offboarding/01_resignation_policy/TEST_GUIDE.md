# Resignation Policy — Simple Test Guide (26 Tests)

**Module:** Employee Offboarding › Resignation Policy (`/offboarding/resignation-policy`)  
**Unified Test File:** [resignation_policy.spec.js](tests/hrm-ui-functional/offboarding/01_resignation_policy/resignation_policy.spec.js)  
**Design Doc:** [TEST_DESIGN.md](tests/hrm-ui-functional/offboarding/01_resignation_policy/TEST_DESIGN.md)  
**Total Tests:** 26 (10 Feature/API/CRUD + 16 Edge Cases, RBAC, 404/401, XSS/Bounds & 14-Device Responsive)

---

## Single-Line Test Summary (Easy Reference)

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :-: | :--- | :--- |
| 1 | `TC-RP-001` | Verifies `"Resignation Policy"` heading, minimized-by-default Filters, and initial `GET /utils/` + `GET /fetch/` calls. |
| 2 | `TC-RP-002` | Verifies Company (`*`) pre-selection, multi-company search, and switching Company hitting `GET /fetch/?company_id=2`. |
| 3 | `TC-RP-003` | Verifies Feature Audit History opens modal, calls `GET /model-history/`, exercises Search & Reset controls, and closes cleanly. |
| 4 | `TC-RP-004` | Verifies Create Resignation Policy marks mandatory (`*`) vs optional fields, verifies keyboard focus, blocks empty/whitespace names, and dismisses cleanly via Cancel, `Esc`, and `×`. |
| 5 | `TC-RP-005` | Verifies Create Resignation Policy blocks negative notice days, accepts `0` days, sends exact `POST /create/` payload (`description: null` when blank), and completes cleanly. |
| 6 | `TC-RP-006` | Verifies table count (`25 records`), all 6 columns, Notice Period & Linked Resignations badges, debounced Search, Page 2, and Rows-per-page `50`. |
| 7 | `TC-RP-007` | Verifies clicking a policy row opens Details (Modal on Old or `/resignation-policy/101` on New) displaying Policy Specifications, Notice Duration, Linked Count, and Policy Notes. |
| 8 | `TC-RP-008` | Verifies Edit Resignation Policy opens pre-filled with existing values and saves updated fields via `PATCH /101/update/`. |
| 9 | `TC-RP-009` | Verifies Record Audit History (`GET /101/history/` + Expand/Collapse/Refresh) and Delete confirmation (Cancel aborts, Confirm calls `DELETE /101/delete/`). |
| 10 | `TC-RP-010` | Verifies zero-linked policy with blank description (`id=103`) displays `0` linked resignations and a clean empty-notes fallback. |
| 11 | `TC-RP-V3-001` | Verifies empty policy list (`results: []`) renders a clean empty-state message without crashing. |
| 12 | `TC-RP-V3-002` | Verifies HTTP `500` on fetch, HTTP `400` on create, and network abort stay crash-free. |
| 13 | `TC-RP-V3-003` | Verifies loading spinners/skeletons appear during delayed fetch/details API calls and clear once resolved. |
| 14 | `TC-RP-V3-004` | Verifies unauthenticated user accessing `/offboarding/resignation-policy` redirects to `/auth/sign-in`. |
| 15 | `TC-RP-V3-005` | Verifies user with `company-resignation-policy-settings: view=false` sees Access Denied and zero table rows. |
| 16 | `TC-RP-V3-006` | Verifies read-only user (`view=true` only) sees list while Create, Feature Audit History, Edit, and Delete stay hidden. |
| 17 | `TC-RP-V3-007` | Verifies table card renders a single visible table with valid header (`"Resignation Policies"` / `"All Records"`). |
| 18 | `TC-RP-V3-008` | Verifies Create modal preserves typed data on HTTP `400` and double-submit lock prevents duplicate `POST` calls. |
| 19 | `TC-RP-V3-009` | Verifies Search resets Page 2 to Page 1, Hard Reload preserves list, and `Edit → Cancel → Create New` has zero stale state. |
| 20 | `TC-RP-V3-010` | Verifies zero horizontal overflow across Mobile & Tablet viewports (`360px`–`1024px`). |
| 21 | `TC-RP-V3-011` | Verifies zero horizontal overflow across 12"–16" Laptop viewports. |
| 22 | `TC-RP-V3-012` | Verifies zero horizontal overflow across 24" FHD – 32" 4K Desktop Monitors. |
| 23 | `TC-RP-V3-013` | Verifies zero critical console or runtime errors across full Resignation Policy flows. |
| 24 | `TC-RP-V3-014` | Verifies HTTP `400` on Edit `PATCH /101/update/` preserves typed input and HTTP `500` on Delete stays crash-free. |
| 25 | `TC-RP-V3-015` | Verifies invalid detail ID (`/999999` → HTTP `404`) and mid-session HTTP `401` expiry degrade gracefully. |
| 26 | `TC-RP-V3-016` | Verifies XSS payload, Bengali Unicode, quotes, and boundary inputs submit safely with zero script injection. |

---

## How to Run Only Resignation Policy Tests

```powershell
cd "the repository root "

# Old Stable Baseline (:3000)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3000 --feature=01_resignation_policy

# New Refactored Frontend (:3001)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3001 --feature=01_resignation_policy
```
