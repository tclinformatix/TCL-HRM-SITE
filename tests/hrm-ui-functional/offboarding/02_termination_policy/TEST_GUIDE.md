# Termination Policy — Simple Test Guide (26 Tests)

**Module:** Employee Offboarding › Termination Policy (`/offboarding/termination-policy`)  
**Unified Test File:** [termination_policy.spec.js](tests/hrm-ui-functional/offboarding/02_termination_policy/termination_policy.spec.js)  
**Design Doc:** [TEST_DESIGN.md](tests/hrm-ui-functional/offboarding/02_termination_policy/TEST_DESIGN.md)  
**Total Tests:** 26 (10 Feature/API/CRUD + 16 Edge Cases, RBAC, 404/401, XSS/Bounds & 14-Device Responsive)

---

## Single-Line Test Summary (Easy Reference)

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :-: | :--- | :--- |
| 1 | `TC-TP-001` | Verifies `"Termination Policy"` heading, minimized Filters default, and initial `GET /utils/` + `GET /fetch/` calls. |
| 2 | `TC-TP-002` | Verifies Company (`*`) pre-selection, dropdown search, and switching Company hitting `GET /fetch/?company_id=2`. |
| 3 | `TC-TP-003` | Verifies Feature Audit History opens modal, hits `GET /model-history/`, exercises Search & Reset controls, and closes cleanly. |
| 4 | `TC-TP-004` | Verifies Create Termination Policy marks mandatory (`*`) vs optional fields, checks keyboard focus, blocks empty/whitespace names, and dismisses cleanly via Cancel, `Esc`, and `×`. |
| 5 | `TC-TP-005` | Verifies Create Termination Policy blocks negative days, accepts `0` days, sends exact `POST /create/` payload, and redirects to Details (`/205`). |
| 6 | `TC-TP-006` | Verifies count (`25 records`), all 7 columns including `Created At`, badges, debounced Search, Page 2, Rows-per-page `50`, and Row Actions (`View Details`, `Record Audit History`). |
| 7 | `TC-TP-007` | Verifies clicking a policy row opens Details (`/201`), displays Policy Specifications, 30-day duration, linked terminations, description, and returns to list via Back. |
| 8 | `TC-TP-008` | Verifies Details `Actions → Edit` opens pre-filled Edit Termination Policy and saves updated values via `PATCH /201/update/`. |
| 9 | `TC-TP-009` | Verifies Details `Record Audit History` (`GET /201/history/`) and `Delete` (Cancel aborts, Confirm calls `DELETE /201/delete/` and returns to list). |
| 10 | `TC-TP-010` | Verifies zero-day Immediate Dismissal Details (`/202`) renders `0 Days` and clean empty description fallback. |
| 11 | `TC-TP-V3-001` | Verifies empty policy list (`results: []`) renders a clean empty-state message without crashing. |
| 12 | `TC-TP-V3-002` | Verifies HTTP `500` on fetch, HTTP `400` on create, and aborted network request stay crash-free. |
| 13 | `TC-TP-V3-003` | Verifies loading spinners/skeletons appear while list & details API calls are pending and clear once resolved. |
| 14 | `TC-TP-V3-004` | Verifies unauthenticated user accessing `/offboarding/termination-policy` redirects to `/auth/sign-in`. |
| 15 | `TC-TP-V3-005` | Verifies user with `company-termination-policy-settings: view=false` sees Access Denied and zero rows. |
| 16 | `TC-TP-V3-006` | Verifies read-only user (`view=true` only) sees list & details while Create, Audit History, Edit, and Delete stay hidden. |
| 17 | `TC-TP-V3-007` | Verifies table card renders a single visible table with valid header (`"Termination Policies"` / `"All Records"`). |
| 18 | `TC-TP-V3-008` | Verifies Create modal preserves typed values on HTTP `400` and double-submit lock prevents duplicate `POST` calls. |
| 19 | `TC-TP-V3-009` | Verifies Search resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and `Edit → Create` has zero stale state. |
| 20 | `TC-TP-V3-010` | Verifies zero horizontal overflow across Mobile & Tablet viewports (`360px`–`1024px`). |
| 21 | `TC-TP-V3-011` | Verifies zero horizontal overflow across 12"–16" Laptop screens. |
| 22 | `TC-TP-V3-012` | Verifies zero horizontal overflow across 24" FHD – 32" 4K Desktop Monitors. |
| 23 | `TC-TP-V3-013` | Verifies zero critical console or runtime errors across full Termination Policy flows. |
| 24 | `TC-TP-V3-014` | Verifies HTTP `400` on Edit `PATCH /201/update/` preserves typed values and HTTP `500` on Delete stays crash-free. |
| 25 | `TC-TP-V3-015` | Verifies invalid detail ID (`/999999` → HTTP `404`) and mid-session HTTP `401` expiry degrade safely without crashing. |
| 26 | `TC-TP-V3-016` | Verifies XSS payload, Bengali Unicode, quotes, and boundary descriptions submit safely with zero script injection. |

---

## How to Run Only Termination Policy Tests

```powershell
cd "the repository root "

# Old Stable Baseline (:3000)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3000 --feature=02_termination_policy

# New Refactored Frontend (:3001)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3001 --feature=02_termination_policy
```
