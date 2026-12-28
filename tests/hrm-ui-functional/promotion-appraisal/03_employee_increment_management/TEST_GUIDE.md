# Employee Salary Increment Management — Test Guide

## Quick Run
```powershell
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/promotion-appraisal/runner.js --url=http://localhost:3000 --feature=03_employee_increment_management
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/promotion-appraisal/runner.js --url=http://localhost:3001 --feature=03_employee_increment_management
```

## Dual-Architecture Notes (Old `:3000` vs New `:3001`)
- Create button label: Old `New Increment Request` vs New `New Increment`.
- Table card title: Old omits `title` prop vs New `All Records`.
- 100% network-mocked via `promotion_appraisal_test_base.js` — zero live backend or DB dependency.
