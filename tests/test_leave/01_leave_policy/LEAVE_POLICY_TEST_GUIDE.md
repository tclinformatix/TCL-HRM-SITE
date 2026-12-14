# Leave Policy — Simple Test Guide (31 Tests)

**Module:** Leave Management › Leave Policy (`/leave-management/leave-policy`)  
**Unified Test File:** [leave_policy_all.spec.js](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_leave/01_leave_policy/leave_policy_all.spec.js)  
**Design Doc:** [leave_policy_manual_automation_test_design.md](file:///e:/TCL%20info%20project/TCL-HRM-SITE-TEST/tests/test_leave/01_leave_policy/leave_policy_manual_automation_test_design.md)  
**Total Tests:** 31 (15 Feature/API/CRUD/Edit Rules + 16 Edge Cases, RBAC, 404/401, XSS/Bounds & 14-Device Responsive)

---

## Single-Line Test Summary (Easy Reference)

| # | Test ID | What This Test Verifies (Single-Line Summary) |
| :-: | :--- | :--- |
| 1 | `TC-LP-001` | Verifies `"Leave Policies"` heading, minimized-by-default Filters with expand toggle, and initial `GET /utils/` + `GET /fetch/` API hits. |
| 2 | `TC-LP-002` | Verifies Company (`*`) pre-selection, multi-company dropdown search, and switching company hitting `GET /fetch/?company_id=2`. |
| 3 | `TC-LP-003` | Verifies Status (`Active`/`Inactive`) filter (`is_active`), Reset lifecycle, collapsed filter chip (`×`) clear, and Company switch cascading reset. |
| 4 | `TC-LP-004` | Verifies Feature Audit History opens modal, hits `GET /leave-policies/model-history/`, renders audit entries, and closes cleanly. |
| 5 | `TC-LP-005` | Verifies Create Leave Policy marks mandatory fields (`*`), blocks empty & whitespace-only submit, and closes cleanly via Cancel, `Esc`, and `×`. |
| 6 | `TC-LP-006` | Verifies submitting a valid Paid Leave Policy sends exact `POST /leave-policies/create/` payload and redirects to its Details page. |
| 7 | `TC-LP-007` | Verifies `Special Leave` vs `Earned Leave` mutual exclusivity, disabling Days/Carry Forward, and submitting all 6 Earned Leave & Encashment fields. |
| 8 | `TC-LP-008` | Verifies `Approval Workflow Configuration` toggles Line Manager & Department Lead with conditional Skip checkboxes and submits exact flags via `POST`. |
| 9 | `TC-LP-009` | Verifies count (`25 records`), all 6 columns, Paid/Unpaid/Special/Earned badges, `"search by leave type"` search API, Page 2, and Rows-per-page `50`. |
| 10 | `TC-LP-010` | Verifies row click navigates to `/leave-policy/101`, hits `GET /101/detail/`, displays all 3 cards + Accrual Ratio + Workflow, and Back returns to list. |
| 11 | `TC-LP-011` | Verifies Row Actions shows `View Details`, `Record Audit History` (`GET /101/history/`), and `Delete Policy` (Cancel aborts + Confirm `DELETE /101/delete/`). |
| 12 | `TC-LP-012` | Verifies Details `Actions → Edit` opens pre-filled `"Edit Leave Policy"` and submits `PATCH /101/update/` without `company`. |
| 13 | `TC-LP-013` | Verifies Details `Actions → Record Audit History` and `Delete` (Cancel aborts, Confirm deletes and returns to list). |
| 14 | `TC-LP-014` | Verifies `max_earned_leave_balance === 0` is blocked client-side without sending `POST /create/`. |
| 15 | `TC-LP-015` | Verifies Edit Leave Policy enforces Earned vs Special mutual exclusion, blocks `max_earned_leave_balance === 0`, and blocks whitespace-only name without calling `PATCH`. |
| 16 | `TC-LP-V3-001` | Verifies empty policy list (`results: []`) renders a clean empty-state message without crashing. |
| 17 | `TC-LP-V3-002` | Verifies HTTP `500` on fetch/delete, HTTP `400` on update, and aborted network request stay crash-free. |
| 18 | `TC-LP-V3-003` | Verifies loading spinners/skeletons appear under delayed `/fetch/` and `/detail/` responses and clear once loaded. |
| 19 | `TC-LP-V3-004` | Verifies unauthenticated user visiting `/leave-management/leave-policy` redirects to `/auth/sign-in`. |
| 20 | `TC-LP-V3-005` | Verifies authenticated user with `leave-policy: view=false` sees `Access Denied` and zero policy rows. |
| 21 | `TC-LP-V3-006` | Verifies read-only user (`view=true` only) sees list & details while Create, Feature Audit History, Edit, and Delete stay hidden. |
| 22 | `TC-LP-V3-007` | Verifies table card header strictly displays `"Leave Policies"` with exactly 1 visible table. |
| 23 | `TC-LP-V3-008` | Verifies standard policy Details (`id=102`) hides optional `"Terms and Conditions"` and `"Earned Leave & Encashment Settings"` cards. |
| 24 | `TC-LP-V3-009` | Verifies Create modal preserves typed input on HTTP `400` and double-submit lock prevents duplicate `POST` calls. |
| 25 | `TC-LP-V3-010` | Verifies filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and `Edit → Create` has zero stale state. |
| 26 | `TC-LP-V3-011` | Verifies zero horizontal overflow across all Mobile & Tablet viewports (`360px`–`1024px`). |
| 27 | `TC-LP-V3-012` | Verifies zero horizontal overflow across 12", 13", 14", 15", and 16" Laptop screens. |
| 28 | `TC-LP-V3-013` | Verifies zero horizontal overflow across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Monitors. |
| 29 | `TC-LP-V3-014` | Verifies zero critical console/runtime errors across full Leave Policy list, filter, modal, and details flows. |
| 30 | `TC-LP-V3-015` | Verifies invalid detail ID (`/999999` → HTTP `404`) and mid-session HTTP `401` expiry degrade gracefully without crashing. |
| 31 | `TC-LP-V3-016` | Verifies XSS payload, Bengali Unicode, quotes, 500+ char terms, and `min="0"` numeric bounds stay safe with zero script execution. |

---

## How to Run Only Leave Policy Tests

```powershell
cd "e:\TCL info project\TCL-HRM-SITE-TEST\tests\test_leave"

# Old Stable Baseline (:3000)
.\run_leave_tests.ps1 -TargetUrl "http://localhost:3000" -Feature "01_leave_policy"

# New Refactored Frontend (:3001)
.\run_leave_tests.ps1 -TargetUrl "http://localhost:3001" -Feature "01_leave_policy"
```
