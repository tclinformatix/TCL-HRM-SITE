# Employee Salary Increment Management — Manual & Automation Test Design (UI Automation)

- **Module:** Promotion & Appraisal -> `03 Employee Salary Increment Management`
- **Routes:** `/salary-appraisal/employee-salary-increment-management`, `/salary-appraisal/employee-salary-increment-management/[id]`
- **RBAC Feature Key:** `employee-salary-increment-management`
- **API Base:** `/api/salary_appraisal/salary-increment-management`
- **Spec File:** `employee_increment_management.spec.js` (18 Automated Tests)

## Test Matrix (Checklist Cat 1–8)
| Test ID | Scenario | Checklist Cat |
|---|---|---|
| `TC-EIM-001` | Page heading, initial utils & fetch APIs | Cat 1 & 2 |
| `TC-EIM-002` | Filter section minimized on New & expands cleanly | Cat 3 |
| `TC-EIM-003` | Feature Audit History modal & `/model-history/` | Cat 1 & 4 |
| `TC-EIM-004` | Create modal (`New Increment Request`/`New Increment`), keyboard focus & dismiss | Cat 1 & 4 |
| `TC-EIM-005` | Single visible table, 8 ordered columns, search & rows-per-page | Cat 2 & 5 |
| `TC-EIM-006` | Row click -> Details `/201`, Record Audit History, Submit, Back | Cat 1 & 5 |
| `TC-EIM-007` | Hard Reload preserves list cleanly | Cat 3 & 4 |
| `TC-EIM-008` | Zero critical console/runtime errors | Cat 8 |
| `TC-EIM-V3-001..010` | Empty state, HTTP 500/abort, loading spinner, auth redirect, RBAC deny/read-only, responsive matrix (Mobile/Tablet/Laptop/Desktop), 404/401 resilience, XSS search safety | Cat 2, 4, 6, 7 & 8 |
