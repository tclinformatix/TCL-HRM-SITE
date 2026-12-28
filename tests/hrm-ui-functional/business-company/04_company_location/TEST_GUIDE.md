# Company Location — Quick Frontend Automation Test Guide

```powershell
# Run on Old Stable (:3000) or New @/core (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=04_company_location
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=04_company_location
```

## Mocked API Endpoints
- `GET /api/business_company/company-location/utils/` → `companies`, `location_type`
- `GET /api/business_company/company-location/fetch-all/?company_id=1` → paginated locations
- `GET /301/details/`, `POST /create/`, `PATCH /301/update/`, `DELETE /301/delete/`, `/model-history/`, `/301/history/`
