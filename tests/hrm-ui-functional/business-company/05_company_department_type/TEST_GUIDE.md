# Company Department Type — Quick Frontend Automation Test Guide

```powershell
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=05_company_department_type
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=05_company_department_type
```

## Mocked API Endpoints
- `GET /api/business_company/company-department-type/utils/?static=true` → `companies`
- `GET /api/business_company/company-department-type/fetch-all/?company_id=1` → paginated list
- `POST /create/`, `PATCH /401/update/`, `DELETE /401/delete/`, `/model-history/`, `/401/history/`
