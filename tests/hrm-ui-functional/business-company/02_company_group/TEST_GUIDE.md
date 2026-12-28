# Company Group — Quick Frontend Automation Test Guide

## Execution Commands (from `the workspace root`)

```powershell
# Run on Old Stable Frontend (:3000)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=02_company_group

# Run on New @/core Frontend (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=02_company_group
```

## Mocked API Endpoints (Zero Live Backend Required)
- `GET /api/business_company/company-group/fetch-all/` → paginated Company Group list
- `GET /api/business_company/company-group/{id}/detail/` *(singular `/detail/`!)* → Company Group Details
- `POST /api/business_company/company-group/create/` → creates Company Group (JSON or FormData)
- `PATCH /api/business_company/company-group/{id}/update/` → updates Company Group
- `DELETE /api/business_company/company-group/{id}/delete/` → deletes Company Group
- `GET /api/business_company/company-group/model-history/` & `/{id}/history/` → Audit History
