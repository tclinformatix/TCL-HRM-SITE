# Automated Salary Appraisals — Test Guide

## Quick Run
```powershell
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/promotion-appraisal/runner.js --url=http://localhost:3000 --feature=05_automated_salary_appraisal
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/promotion-appraisal/runner.js --url=http://localhost:3001 --feature=05_automated_salary_appraisal
```

## Dual-Architecture Notes (Old `:3000` vs New `:3001`)
- RBAC key is `auto-created-appraisals` (differs from URL slug `automated-salary-appraisal`).
- Audit finding: Old exposed PDF & Excel export (`export`, `excel_export`); New removed export from `module.config.js` and `featuresRegistry.js`.
- 100% network-mocked via `promotion_appraisal_test_base.js`.
