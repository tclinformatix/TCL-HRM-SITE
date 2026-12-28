# My Resignation Requests — Quick Test Guide

**Spec File:** `tests/hrm-ui-functional/offboarding/04_my_resignation_requests/my_resignation_requests.spec.js`  
**Total Tests:** **26** (`TC-MRR-001`..`010` + `TC-MRR-V3-001`..`016`)  
**Auto-Generated Bug Report:** `BUG_REPORT.md`

---

## Run Commands (from the repository root )

```powershell
# Old Stable Baseline (:3000)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3000 --feature=04_my_resignation_requests

# New Architecture (:3001)
node tests/hrm-ui-functional/offboarding/runner.js --url=http://localhost:3001 --feature=04_my_resignation_requests
```

---

## Single-Line Test Reference Table

| # | Test ID | Checklist Cat | What It Verifies |
|---|---|---|---|
| 1 | `TC-MRR-001` | Cat 1 & 2 | Heading, minimized Status-only Filter (NO Company filter, NO Audit History), and initial `utils` & `fetch` calls |
| 2 | `TC-MRR-002` | Cat 3 | Status filter sends `status` query param; Reset and collapsed chip `(x)` clear filter cleanly |
| 3 | `TC-MRR-003` | Cat 1 & 4 | Create modal mandatory (`*`) vs optional labels, keyboard focus, empty block, live LWD/Exit Date, and clean dismiss |
| 4 | `TC-MRR-004` | Cat 4 | **STRICT:** Create modal locks `Notice Period (Days)` as read-only/disabled per policy and blocks past dates (`min="today"`) |
| 5 | `TC-MRR-005` | Cat 1 & 4 | Conditional `"Other"` Reason Details & `"Payment in Lieu"` validation, multipart PDF upload (`POST /create/` omitting `employee`/`company`), and Details redirect |
| 6 | `TC-MRR-006` | Cat 5 | 7-column table, Page 2 pagination, Rows-per-page 50, and Row Action `View Details` only |
| 7 | `TC-MRR-007` | Cat 1, 2 & 5 | Row click -> Details (`/401`): Resignation Terms & Timeline, Statement & Comments, Letter download, Signatory Approvals modal, and Back |
| 8 | `TC-MRR-008` | Cat 1 & 4 | **STRICT:** Details `Edit` keeps `Notice Period (Days)` policy-locked & past dates blocked, updates remarks/file, and submits multipart `PATCH /401/update/` |
| 9 | `TC-MRR-009` | Cat 1 & 4 | Details `Submit` (`POST /401/submit/`) and `Cancel` (`PATCH /401/cancel/`) dismiss cleanly and confirm cleanly |
| 10 | `TC-MRR-010` | Cat 2 & 5 | Finalized Details (`/402` with `can_edit/can_submit/can_cancel=false`) hides Edit, Submit, and Cancel |
| 11 | `TC-MRR-V3-001` | Cat 6 | Empty list renders clean empty state without crashing |
| 12 | `TC-MRR-V3-002` | Cat 6 | HTTP 500 fetch, HTTP 400 create, and network abort stay crash-free |
| 13 | `TC-MRR-V3-003` | Cat 6 | Loading spinners/skeletons show during pending list & details calls and clear on resolve |
| 14 | `TC-MRR-V3-004` | Cat 7 | Unauthenticated access redirects to `/auth/sign-in` |
| 15 | `TC-MRR-V3-005` | Cat 7 | Permission Denied (`employee-resignation-request: view=false`) shows Access Denied and 0 rows |
| 16 | `TC-MRR-V3-006` | Cat 7 | Read-only user (`view=true` only) views list & details while Create, Edit, Submit, and Cancel are hidden |
| 17 | `TC-MRR-V3-007` | Cat 2 | List view renders single visible table card cleanly |
| 18 | `TC-MRR-V3-008` | Cat 4 | Create preserves typed comments on HTTP 400 and double-submit lock prevents duplicate `POST` |
| 19 | `TC-MRR-V3-009` | Cat 3 & 4 | Status filter resets Page 2->1, Hard Reload preserves list, Browser Back returns from Details, Edit->Create has 0 stale state |
| 20 | `TC-MRR-V3-010` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px`–`1024px`) zero horizontal overflow |
| 21 | `TC-MRR-V3-011` | Cat 8 | Responsive Matrix — Laptop screens (`12"`–`16"`) zero horizontal overflow |
| 22 | `TC-MRR-V3-012` | Cat 8 | Responsive Matrix — Desktop Monitors (`24"` FHD–`32"` 4K) zero horizontal overflow |
| 23 | `TC-MRR-V3-013` | Cat 8 | Zero critical console or runtime errors across list, filters, modals, and details |
| 24 | `TC-MRR-V3-014` | Cat 6 | Edit HTTP 400 preserves typed remarks and Submit/Cancel HTTP 500 stay crash-free |
| 25 | `TC-MRR-V3-015` | Cat 6 & 7 | Invalid ID (`/999999` -> 404) & mid-session HTTP 401 expiry degrade gracefully without infinite spinner |
| 26 | `TC-MRR-V3-016` | Cat 4 & 6 | XSS payload, Bengali Unicode, quotes, and 500+ char remarks submit safely with zero script injection |
