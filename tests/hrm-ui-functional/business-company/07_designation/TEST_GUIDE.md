# Designation — Quick Frontend Automation Test Guide

```powershell
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=07_designation
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=07_designation
```

## Mocked API Endpoints
- `GET /api/business_company/company-designation/utils/` → `companies`, `departments`, `employees`
- `GET /fetch-all/?paginated=true&company_id=1`, `GET /601/details/`, `POST /create/` (201), `PATCH /601/update/`, `DELETE /601/delete/` (204), `/model-history/`, `/601/history/`
