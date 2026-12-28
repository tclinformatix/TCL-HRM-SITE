# Business & Company — 09 Company Relationship Test Guide

## Quick Run Commands (From Workspace Root the folder that holds `TCL-HRM-SITE-TEST`)

```powershell
# Run 09 Company Relationship against Old Stable Frontend (:3000)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3000 --feature=09_company_relationship

# Run 09 Company Relationship against New @/core Frontend (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/business-company/runner.js --url=http://localhost:3001 --feature=09_company_relationship
```

## Coverage Summary
- **22 Automated UI Automation Tests** (100% Mocked Network — Zero Backend/DB Dependency)
- Covers **All 8 Official Frontend Checklist Categories**: Core CRUD & Connection Visualizer, Hierarchy Tree Visualizer (`GET /hierarchy/{id}/`), Business Rule Guards (self-relationship, ownership bounds, date order), Filters/Search/Pagination, RBAC (`view=false`, Read-only, Unauthenticated), Error Resilience (`400`, `401`, `404`, `500`, Network Abort), State Hygiene (Double-submit lock, Reload, Browser Back), XSS/Bengali Input Safety, and Full Responsive Viewport Matrix (`360px` to `4K`).
- Auto-updates `reports/report_timewise_summary.md` and `09_company_relationship/BUG_REPORT.md`.
