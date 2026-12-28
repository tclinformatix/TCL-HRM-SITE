# Employee Promotion and Appraisals — Test Guide

## Quick Run
```powershell
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/promotion-appraisal/runner.js --url=http://localhost:3000 --feature=04_hr_salary_appraisal
node TCL-HRM-SITE-TEST/tests/hrm-ui-functional/promotion-appraisal/runner.js --url=http://localhost:3001 --feature=04_hr_salary_appraisal
```

## Dual-Architecture Notes (Old `:3000` vs New `:3001`)
- Create button label: Old `Create Promotion / Appraisal` vs New `New Promotion / Appraisal`.
- Audit finding: Old `CreateSalaryAppraisalModal.jsx` has undefined variable references from a partial refactor; New `@/core` uses RHF + Zod cleanly.
- 100% network-mocked via `promotion_appraisal_test_base.js`.
