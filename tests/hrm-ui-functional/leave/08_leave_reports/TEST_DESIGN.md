# Leave Reports — Complete Manual & Automation Test Design

**Module:** Leave Management -> Leave Reports Hub
**Route:** `/leave-management/leave-reports` (`?company=...&report=leave-register|leave-balance|leave-liability`)
**Permission Feature Slug:** `leave-reports` (`view`, `export`)
**Automation Spec:** `tests/hrm-ui-functional/leave/08_leave_reports/leave_reports.spec.js` (**23 Automated Tests**)

---

## 1. Architecture & API Contract Surface (5 Endpoints + PDF Proxy)

- `GET /api/service_leave_management/reports/catalogue/list/`
- `GET /api/service_leave_management/reports/catalogue/utils/?company_id=`
- `GET /api/service_leave_management/reports/{slug}/preview/?company_id=&page=&page_size=25`
- `GET /api/service_leave_management/reports/{slug}/excel/`
- `POST /api/pdf-preview` (Next.js authenticated PDF preview proxy)

---

## 2. Complete Test Matrix (23 Tests)

### Part 1 — Feature & API Contract Suite (`TC-LR-001` to `TC-LR-009`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-LR-001` | Hub displays "Leave Reports" heading, "Report Catalogue" with 2 groups & 3 cards, and hits `GET /catalogue/list/` & `/catalogue/utils/` | Cat 1 & 2 |
| `TC-LR-002` | Selecting Leave Register opens preview, hits `/leave-register/preview/`, renders 7 KPIs, breakdowns, table & note, and Back returns to catalogue | Cat 1, 2 & 5 |
| `TC-LR-003` | Selecting Leave Balance renders 7 balance KPIs, By Department breakdown, and Leave Balances table | Cat 1 & 5 |
| `TC-LR-004` | Selecting Leave Liability renders 5 valuation KPIs, valuation table, and `"How this is valued"` note | Cat 1 & 5 |
| `TC-LR-005` | Report Filters start minimized inside ReportHub, expand on click, and apply Leave Type/Status/Location/Employee Search with exact query params | Cat 2 & 3 |
| `TC-LR-006` | Collapsed filter chip (x) clear and Company switch reload `/catalogue/utils/?company_id=2` & preview | Cat 3 |
| `TC-LR-007` | Server pagination (`page=2&page_size=25`) loads Page 2 rows and resets to Page 1 on filter change | Cat 5 |
| `TC-LR-008` | Download Excel hits `GET /leave-register/excel/` and View PDF hits `POST /api/pdf-preview` cleanly | Cat 1 & 4 |
| `TC-LR-009` | Leave Balance Year filter change re-queries `/leave-balance/preview/` with `year=2025` | Cat 3 & 4 |

### Part 2 — Edge Cases, Auth, RBAC & Responsive (`TC-LR-V3-001` to `TC-LR-V3-014`)

| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-LR-V3-001` | Empty preview table renders `"No records match the selected filters."` cleanly | Cat 6 |
| `TC-LR-V3-002` | HTTP 500 on catalogue/preview and network abort stay crash-free | Cat 6 |
| `TC-LR-V3-003` | Loading spinners appear while catalogue and preview calls are pending and clear once resolved | Cat 6 |
| `TC-LR-V3-004` | Unauthenticated user redirects to `/auth/sign-in` | Cat 7 |
| `TC-LR-V3-005` | Permission Denied (`leave-reports: view=false`) displays Access Denied and zero report cards | Cat 7 |
| `TC-LR-V3-006` | Read-only user (`view=true`, `export=false`) views previews while View PDF & Download Excel are hidden | Cat 7 |
| `TC-LR-V3-007` | Hard Reload preserves active `?report=leave-register` preview and Browser Back returns to Report Catalogue | Cat 3 & 4 |
| `TC-LR-V3-008` | Responsive Matrix — Mobile & Tablet (360px to 1024px) zero overflow | Cat 8 |
| `TC-LR-V3-009` | Responsive Matrix — 12" to 16" Laptops zero overflow | Cat 8 |
| `TC-LR-V3-010` | Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, 32" 4K Monitors zero overflow | Cat 8 |
| `TC-LR-V3-011` | Zero critical console or runtime errors across Leave Reports hub & all 3 report previews | Cat 8 |
| `TC-LR-V3-012` | Invalid report slug (`?report=non-existent-report`) and HTTP 500 on Excel export degrade gracefully without crashing | Cat 6 |
| `TC-LR-V3-013` | Mid-session HTTP 401 expiry during report preview refresh degrades gracefully without crashing | Cat 7 |
| `TC-LR-V3-014` | Security & Special Character Search Safety — XSS/quote/Bengali Employee Search inside Leave Register executes safely | Cat 4 & 6 |
