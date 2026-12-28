# Dashboards — 03 Payroll Analytics (`/dashboards/payroll-analytics`): Manual & Automation Test Design

**Route:** `/dashboards/payroll-analytics`
**RBAC Feature Keys:** `payroll-analytics:view`, `payroll-reports:view`, `payroll-run-management:mark-as-pay` (gates DisbursementBand)
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Total Automated Tests:** 18 (`TC-PYA-001` through `TC-PYA-008` + `TC-PYA-V3-001` through `TC-PYA-V3-010`)
