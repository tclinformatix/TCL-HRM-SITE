# Employee Promotion and Appraisals (HR Salary Appraisal) — Manual & Automation Test Design (UI Automation)

- **Module:** Promotion & Appraisal -> `04 Employee Promotion and Appraisals`
- **Routes:** `/salary-appraisal/hr-salary-appraisal`, `/salary-appraisal/hr-salary-appraisal/[id]`
- **RBAC Feature Key:** `hr-salary-appraisal`
- **API Base:** `/api/salary_appraisal/hr-salary-appraisal` (+ `/api/salary_appraisal/generate-report/export-pdf|export-excel/`)
- **Spec File:** `hr_salary_appraisal.spec.js` (18 Automated Tests)

## Test Matrix (Checklist Cat 1–8)
| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-HRSA-001` | Page heading, initial utils & fetch APIs | Cat 1 & 2 |
| `TC-HRSA-002` | Filter section minimized on New & expands cleanly | Cat 3 |
| `TC-HRSA-003` | Feature Audit History modal & `/model-history/` | Cat 1 & 4 |
| `TC-HRSA-004` | Create modal (`Create Promotion / Appraisal` / `New Promotion / Appraisal`), keyboard focus & dismiss | Cat 1 & 4 |
| `TC-HRSA-005` | Single visible table, 9 ordered columns, search & rows-per-page | Cat 2 & 5 |
| `TC-HRSA-006` | Row click -> Details `/301`, Record Audit History, Submit, Delete (Cancel + Confirm) | Cat 1 & 5 |
| `TC-HRSA-007` | Hard Reload preserves list cleanly | Cat 3 & 4 |
| `TC-HRSA-008` | Zero critical console/runtime errors | Cat 8 |
| `TC-HRSA-V3-001..010` | Empty state, HTTP 500/abort, loading spinner, auth redirect, RBAC deny/read-only, responsive matrix, 404/401 resilience, XSS search safety | Cat 2, 4, 6, 7 & 8 |
