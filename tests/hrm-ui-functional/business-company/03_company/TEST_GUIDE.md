# Company — Quick Frontend Automation Test Guide

## Execution Commands (from `the workspace root`)

```powershell
# Run on Old Stable Frontend (:3000)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=03_company

# Run on New @/core Frontend (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=03_company
```

## Mocked API Endpoints (Zero Live Backend Required)
- `GET /api/business_company/company/utils/` → `company_type`, `status`, `industry`, `company_group`
- `GET /api/business_company/company/fetch-all/` → paginated Company list (`company_type`, `status`, `search`)
- `GET /api/business_company/company/{id}/details/` → Company Details profile
- `POST /api/business_company/company/create/` & `PATCH /api/business_company/company/{id}/update/` (`multipart/form-data`)
- `GET /api/business_company/company/model-history/` & `/{id}/history/` → Audit History
