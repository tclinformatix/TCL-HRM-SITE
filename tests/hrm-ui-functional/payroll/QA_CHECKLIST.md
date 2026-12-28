# Payroll Module — UI Automation Frontend Automation Checklist

Covers all **9 active Payroll sub-modules** (+ Bank Advice Templates & Tax Management 3-tab hub) across **Old Stable (`:3000`)** and **New `@/core` (`:3001`)**, 100% network mocked across Checklist Categories 1–8:

| # | Sub-Module | Route(s) | RBAC Feature Key(s) |
|---|---|---|---|
| 01 | Payroll Settings | `/payroll/payroll-settings` (`?tab=general\|attendance-rules`) | `payroll-settings` |
| 02 | Pay Periods | `/payroll/pay-period`, `/payroll/pay-period/[id]` | `pay-period` |
| 03 | Payroll Groups | `/payroll/payroll-groups` | `payroll-group` |
| 04 | Payroll Run Management | `/payroll/payroll-run-management`, `/[id]`, `/[id]/records` | `payroll-run-management` |
| 05 | Payroll Disbursement | `/payroll/payroll-disbursement`, `/[id]` | `payroll-disbursement` |
| 06 | Payroll Record Management | `/payroll/payroll-record-management` | `payroll-record-management` |
| 07 | Bank Advice & Templates | `/payroll/bank-advice`, `/[id]`, `/payroll/bank-advice-templates` | `bank-advice`, `payroll-settings` |
| 08 | Payroll Reports | `/payroll/payroll-reports` | `payroll-reports` |
| 09 | Tax Management | `/payroll/tax-management` (`tax-summary`, `tax-brackets`, `manual-tax`) | `tax-management`, `tax-summary`, `tax-brackets`, `manual-tax` |
