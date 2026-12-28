# Dashboards — 01 Employee Workspace Test Guide

## Quick Run Commands (From Workspace Root the folder that holds `TCL-HRM-SITE-TEST`)

```powershell
# Run 01 Employee Workspace against Old Stable Frontend (:3000)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/dashboards/runner.js --url=http://localhost:3000 --feature=01_analytics

# Run 01 Employee Workspace against New @/core Frontend (:3001)
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/dashboards/runner.js --url=http://localhost:3001 --feature=01_analytics
```
