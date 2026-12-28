# Company Department — Quick Frontend Automation Test Guide

```powershell
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=06_company_department
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=06_company_department
```

## Mocked API Endpoints
- `GET /api/business_company/company-department/utils/` → `companies`, `locations`, `department_types`, `parent_departments`, `employees`
- `GET /fetch-all/?company_id=1`, `GET /501/details/`, `POST /create/`, `PATCH /501/update/`, `DELETE /501/delete/`, `/model-history/`, `/501/history/`
