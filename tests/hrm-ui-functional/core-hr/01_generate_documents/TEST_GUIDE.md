# Core HR — 01 Generate Documents Test Guide

## Quick Run Commands (From Workspace Root the folder that holds `TCL-HRM-SITE-TEST`)

```powershell
# Run Core HR (Generate Documents) against Old Stable Frontend (:3000)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/core-hr/runner.js --url=http://localhost:3000

# Run Core HR (Generate Documents) against New @/core Frontend (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/core-hr/runner.js --url=http://localhost:3001
```

## Coverage Summary
- **22 Automated UI Automation Tests** (100% Mocked Network — Zero Backend/DB Dependency)
- Covers Template Gallery & Search, Existing Employees Single & Bulk DOCX/ZIP Generation, New Employee 19-Field Cascading Form & Salary Structure Preview, RBAC (`view=false` & `export=false`), Error/Retry Resilience, XSS/Bengali Input Safety, and Full Responsive Viewport Matrix (`360px` to `4K`).
- Auto-updates `reports/report_timewise_summary.md` and `01_generate_documents/BUG_REPORT.md`.
