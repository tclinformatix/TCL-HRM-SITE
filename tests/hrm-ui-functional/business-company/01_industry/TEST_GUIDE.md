# Industry — Quick Frontend Automation Test Guide

## Execution Commands (from `the workspace root`)

```powershell
# Run on Old Stable Frontend (:3000)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=01_industry

# Run on New @/core Frontend (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=01_industry
```

## Mocked API Endpoints (Zero Live Backend Required)
- `GET /api/business_company/industry/utils/` → `industry_type` choices dictionary
- `GET /api/business_company/industry/fetch-all/` → paginated Industry list (`page`, `page_size`, `search`, `industry_type`)
- `POST /api/business_company/industry/create/` → creates Industry (`HTTP 200`)
- `PATCH /api/business_company/industry/{id}/update/` → updates Industry (`HTTP 200`)
- `DELETE /api/business_company/industry/{id}/delete/` → deletes Industry (`HTTP 200`)
- `GET /api/business_company/industry/model-history/` & `GET /api/business_company/industry/{id}/history/` → Audit History

## Auto-Generated Reports
- Time-Wise Batch Log: [report_timewise_summary.md](../../../../reports/report_timewise_summary.md)
- Latest Sub-Module Bug Report: `tests/hrm-ui-functional/business-company/01_industry/BUG_REPORT.md`
