# Employee Termination Management — Quick Test Guide

**Spec File:** `tests/hrm-ui-functional/offboarding/05_employee_termination_management/employee_termination_management.spec.js`  
**Total Tests:** **29** (`TC-ETM-001`..`013` + `TC-ETM-V3-001`..`016`)  
**Auto-Generated Bug Report:** `BUG_REPORT.md`

---

## Run Commands (from the repository root )

```powershell
# Old Stable Baseline (:3000)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3000 --feature=05_employee_termination_management

# New Architecture (:3001)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3001 --feature=05_employee_termination_management
```

---

## Single-Line Test Reference Table

| # | Test ID | Checklist Cat | What It Verifies |
|---|---|---|---|
| 1 | `TC-ETM-001` | Cat 1 & 2 | Heading, minimized Filters default, and initial `utils` & `fetch` API calls |
| 2 | `TC-ETM-002` | Cat 3 | Company (`*`) pre-selection, search, and Company 2 switch reload |
| 3 | `TC-ETM-003` | Cat 3 | Employee, Termination Type, Reason, Notice Policy/Type, and Status filters; Reset, chip `(x)`, and Company cascade reset |
| 4 | `TC-ETM-004` | Cat 1 & 4 | Feature Audit History modal (`GET /model-history/`), Search/Reset controls, and close |
| 5 | `TC-ETM-005` | Cat 1 & 4 | Create modal mandatory (`*`) vs optional labels, keyboard focus, empty block, live LWD & Becomes Terminated On, and clean dismiss |
| 6 | `TC-ETM-006` | Cat 1 & 4 | Standard Company Termination with dual multipart file uploads (`termination_letter` + `supporting_documents`) -> Details (`/505`) |
| 7 | `TC-ETM-007` | Cat 4 | Mutual Agreement validation (`Settlement Amount > 0` + Mutual Agreement checkbox) & `"Other"` Reason Details before allowing `POST /create/` |
| 8 | `TC-ETM-008` | Cat 5 | 10-column table, Search API, Page 2 pagination, Rows-per-page 50, and Row Actions (`View Details`, `Record Audit History`) |
| 9 | `TC-ETM-009` | Cat 1, 2 & 5 | Row click -> Details (`/501`): all 4 cards, dual document downloads, and Back navigation |
| 10 | `TC-ETM-010` | Cat 1 & 4 | Details `Edit` opens pre-filled modal, updates fields & file, and submits multipart `PATCH /501/update/` |
| 11 | `TC-ETM-011` | Cat 1 & 4 | Details `Submit` (`POST /501/submit/`) and `Cancel` (`PATCH /501/cancel/`) dismiss cleanly and confirm cleanly |
| 12 | `TC-ETM-012` | Cat 1 & 4 | Details `Signatory Approvals` modal verifies Reject/Override Reject comment guard + all 4 `/api/signatory/*` actions |
| 13 | `TC-ETM-013` | Cat 2 & 5 | Details `Record Audit History` (`GET /501/history/`) and finalized `/502` hiding Edit/Submit/Cancel |
| 14 | `TC-ETM-V3-001` | Cat 6 | Empty list renders clean empty state without crashing |
| 15 | `TC-ETM-V3-002` | Cat 6 | HTTP 500 fetch, HTTP 400 create, and network abort stay crash-free |
| 16 | `TC-ETM-V3-003` | Cat 6 | Loading spinners/skeletons show during pending list & details calls and clear on resolve |
| 17 | `TC-ETM-V3-004` | Cat 7 | Unauthenticated access redirects to `/auth/sign-in` |
| 18 | `TC-ETM-V3-005` | Cat 7 | Permission Denied (`view=false`) shows Access Denied and 0 rows |
| 19 | `TC-ETM-V3-006` | Cat 7 | Read-only user (`view=true` only) views list & details while Create, Audit, Edit, Submit, Cancel are hidden |
| 20 | `TC-ETM-V3-007` | Cat 2 | List view renders single visible table card cleanly |
| 21 | `TC-ETM-V3-008` | Cat 4 | Create preserves typed comments on HTTP 400 and double-submit lock prevents duplicate `POST` |
| 22 | `TC-ETM-V3-009` | Cat 3 & 4 | Filter resets Page 2->1, Hard Reload preserves list, Browser Back returns from Details, Edit->Create has 0 stale state |
| 23 | `TC-ETM-V3-010` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px`–`1024px`) zero horizontal overflow |
| 24 | `TC-ETM-V3-011` | Cat 8 | Responsive Matrix — Laptop screens (`12"`–`16"`) zero horizontal overflow |
| 25 | `TC-ETM-V3-012` | Cat 8 | Responsive Matrix — Desktop Monitors (`24"` FHD–`32"` 4K) zero horizontal overflow |
| 26 | `TC-ETM-V3-013` | Cat 8 | Zero critical console or runtime errors across list, filters, modals, and details |
| 27 | `TC-ETM-V3-014` | Cat 6 | Edit HTTP 400 preserves typed remarks and Submit/Cancel HTTP 500 stay crash-free |
| 28 | `TC-ETM-V3-015` | Cat 6 & 7 | Invalid ID (`/999999` -> 404) & mid-session HTTP 401 expiry degrade gracefully |
| 29 | `TC-ETM-V3-016` | Cat 4 & 6 | XSS payload, Bengali Unicode, quotes, and 500+ char remarks submit safely with zero script injection |
