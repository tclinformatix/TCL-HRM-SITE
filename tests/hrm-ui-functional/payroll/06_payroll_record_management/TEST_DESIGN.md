# Payroll Records — Test Design (UI Automation)

- **Module:** Payroll -> `06 Payroll Records` (rebuilt Dec 2026)
- **Route:** `/payroll/payroll-record-management` (`?tab=period|run|employee|compare`)
- **RBAC Key:** `payroll-record-management` (view, export)
- **API Base:** `/api/service_payroll/payroll-records/browse`
- **Spec File:** `payroll_record_management.spec.js` (16 tests, server faked)
- **Fake data:** `../helpers/payroll_record_mocks.js`

The page is read-only. Related: `../11_my_payroll` (an employee's own payslips) and
`../10_design_review` (text, width and form layout on every payroll page).
