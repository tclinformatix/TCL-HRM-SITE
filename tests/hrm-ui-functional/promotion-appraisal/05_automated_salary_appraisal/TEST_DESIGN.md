# Automated Salary Appraisals — Manual & Automation Test Design (UI Automation)

- **Module:** Promotion & Appraisal -> `05 Automated Salary Appraisals`
- **Routes:** `/salary-appraisal/automated-salary-appraisal`, `/salary-appraisal/automated-salary-appraisal/[id]`
- **RBAC Feature Key:** `auto-created-appraisals` *(differs from route slug!)*
- **API Base:** `/api/salary_appraisal/company-salary-appraisal`
- **Spec File:** `automated_salary_appraisal.spec.js` (18 Automated Tests)

## Test Matrix (Checklist Cat 1–8)
| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-ASA-001` | Page heading, initial utils & fetch APIs | Cat 1 & 2 |
| `TC-ASA-002` | Filter section minimized on New & expands cleanly | Cat 3 |
| `TC-ASA-003` | Feature Audit History modal & `/model-history/` | Cat 1 & 4 |
| `TC-ASA-004` | System-generated module exposes zero Create button | Cat 1 & 2 |
| `TC-ASA-005` | Single visible table, 8 ordered columns, search & rows-per-page | Cat 2 & 5 |
| `TC-ASA-006` | Row click -> Details `/401`, Record Audit History, Approve modal, Reject & Delete | Cat 1 & 5 |
| `TC-ASA-007` | Hard Reload preserves list cleanly | Cat 3 & 4 |
| `TC-ASA-008` | Zero critical console/runtime errors | Cat 8 |
| `TC-ASA-V3-001..010` | Empty state, HTTP 500/abort, loading spinner, auth redirect, RBAC deny/read-only, responsive matrix, 404/401 resilience, XSS search safety | Cat 2, 4, 6, 7 & 8 |
