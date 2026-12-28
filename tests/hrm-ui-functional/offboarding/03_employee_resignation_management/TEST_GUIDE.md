# Employee Resignation Management — Quick Test Guide

**Spec File:** `tests/hrm-ui-functional/offboarding/03_employee_resignation_management/employee_resignation_management.spec.js`  
**Total Tests:** **29** (`TC-ERM-001`..`013` + `TC-ERM-V3-001`..`016`)  
**Auto-Generated Bug Report:** `BUG_REPORT.md`

---

## Run Commands (from the repository root )

```powershell
# Old Stable Baseline (:3000)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3000 --feature=03_employee_resignation_management

# New Architecture (:3001)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3001 --feature=03_employee_resignation_management
```

---

## Single-Line Test Reference Table

| # | Test ID | Checklist Cat | What It Verifies |
|---|---|---|---|
| 1 | `TC-ERM-001` | Cat 1 & 2 | Heading, minimized Filters default, and initial `utils` & `fetch` API calls |
| 2 | `TC-ERM-002` | Cat 3 | Company (`*`) pre-selection, search, and Company 2 switch reload |
| 3 | `TC-ERM-003` | Cat 3 | Employee, Notice Period Policy/Type, and Status filters; Reset, chip `(x)`, and Company cascade reset |
| 4 | `TC-ERM-004` | Cat 1 & 4 | Feature Audit History modal (`GET /model-history/`), Search/Reset controls, and close |
| 5 | `TC-ERM-005` | Cat 1 & 4 | Create modal mandatory (`*`) vs optional labels, keyboard focus, empty block, live LWD/Exit Date, and clean dismiss |
| 6 | `TC-ERM-006` | Cat 1 & 4 | Conditional `"Other"` Reason Details & `"Payment in Lieu"` validation, multipart PDF upload (`POST /create/`), and Details redirect |
| 7 | `TC-ERM-007` | Cat 5 | 8-column table, Search API, Page 2 pagination, Rows-per-page 50, and Row Actions (`View Details`, `Record Audit History`) |
| 8 | `TC-ERM-008` | Cat 1, 2 & 5 | Row click -> Details (`/301`): Employee Profile, Resignation Terms & Timeline, Statement & Comments, Letter download, and Back |
| 9 | `TC-ERM-009` | Cat 1 & 4 | Details `Edit` opens pre-filled modal, updates fields & file, and submits multipart `PATCH /301/update/` |
| 10 | `TC-ERM-010` | Cat 1 & 4 | Details `Submit` workflow cancels on dismiss and fires `POST /301/submit/` on confirm |
| 11 | `TC-ERM-011` | Cat 1 & 4 | Details `Cancel` workflow cancels on dismiss and fires `PATCH /301/cancel/` on confirm |
| 12 | `TC-ERM-012` | Cat 1 & 4 | Details `Signatory Approvals` modal verifies Reject/Override Reject comment guard + all 4 `/api/signatory/*` actions |
| 13 | `TC-ERM-013` | Cat 2 & 5 | Details `Record Audit History` (`GET /301/history/`) and finalized `/302` hiding Edit/Submit/Cancel |
| 14 | `TC-ERM-V3-001` | Cat 6 | Empty list renders clean empty state without crashing |
| 15 | `TC-ERM-V3-002` | Cat 6 | HTTP 500 fetch, HTTP 400 create, and network abort stay crash-free |
| 16 | `TC-ERM-V3-003` | Cat 6 | Loading spinners/skeletons show during pending list & details calls and clear on resolve |
| 17 | `TC-ERM-V3-004` | Cat 7 | Unauthenticated access redirects to `/auth/sign-in` |
| 18 | `TC-ERM-V3-005` | Cat 7 | Permission Denied (`view=false`) shows Access Denied and 0 rows |
| 19 | `TC-ERM-V3-006` | Cat 7 | Read-only user (`view=true` only) views list & details while Create, Audit, Edit, Submit, Cancel are hidden |
| 20 | `TC-ERM-V3-007` | Cat 2 | List view renders single visible table card cleanly |
| 21 | `TC-ERM-V3-008` | Cat 4 | Create preserves typed comments on HTTP 400 and double-submit lock prevents duplicate `POST` |
| 22 | `TC-ERM-V3-009` | Cat 3 & 4 | Filter resets Page 2->1, Hard Reload preserves list, Browser Back returns from Details, Edit->Create has 0 stale state |
| 23 | `TC-ERM-V3-010` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px`–`1024px`) zero horizontal overflow |
| 24 | `TC-ERM-V3-011` | Cat 8 | Responsive Matrix — Laptop screens (`12"`–`16"`) zero horizontal overflow |
| 25 | `TC-ERM-V3-012` | Cat 8 | Responsive Matrix — Desktop Monitors (`24"` FHD–`32"` 4K) zero horizontal overflow |
| 26 | `TC-ERM-V3-013` | Cat 8 | Zero critical console or runtime errors across list, filters, modals, and details |
| 27 | `TC-ERM-V3-014` | Cat 6 | Edit HTTP 400 preserves typed comments and Submit/Cancel HTTP 500 stay crash-free |
| 28 | `TC-ERM-V3-015` | Cat 6 & 7 | Invalid ID (`/999999` -> 404) & mid-session HTTP 401 expiry degrade gracefully |
| 29 | `TC-ERM-V3-016` | Cat 4 & 6 | XSS payload, Bengali Unicode, quotes, and 500+ char comments submit safely with zero script injection |
