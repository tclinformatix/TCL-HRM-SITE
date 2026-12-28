# Nexora HRM — Master QA Test Plan & Traceability Matrix

**Standard:** ISTQB / ISO 29119 Testing Pyramid  
**System Under Test:** Nexora HRM (`TCL-HRM-SITE-TEST` + `nexora-hrm-frontend` + `TCL-HRM-API`)  
**Rule of Single Ownership:** Every test lives in **one** authoritative location with zero duplicate specs, zero synthetic mock-fallback theatre, and zero committed report dumps.

---

## 1. End-to-End HRM Coverage Matrix (All 18 Backend Apps & 14 UI Modules)

| # | HRM Domain | Backend Django App (`TCL-HRM-API`) | Live API Contract Suite (`tests/hrm-system-tests/`) | Mocked UI Suite (`tests/hrm-ui-functional/`) | Live E2E System Flows (`tests/hrm-system-tests/`) |
|---|------------|------------------------------------|----------------------------------------------|-----------------------------------|--------------------------------------------|
| 1 | Authentication & Session | `authentication` (`/api/auth/`) | `tests/modules/auth/test_auth_api.py`, `test_accounts_api.py` | Covered live via `modules/auth` + `frontend-dev/security.spec.js` | `tests/modules/auth/test_sign_in_ui.py`, `test_accounts_ui.py` |
| 2 | Business & Company | `business_company` (`/api/business_company/`) | `tests/modules/business_company/test_api.py`, `test_setup_api.py` | `business-company/` (9 sub-modules) | `tests/modules/business_company/test_*_ui.py` |
| 3 | Employees & Hierarchy | `employee` (`/api/employee/`) | `tests/modules/employee/test_*_api.py` (5 files) | `employees/` (7 sub-modules) | `tests/modules/employee/test_screens_ui.py` |
| 4 | Attendance Management | `attendance` (`/api/service_attendance/`) | `tests/api/test_01_attendance_api.py` | `attendance/` (9 sub-modules) | `tests/flows/hr_setup/test_01_attendance.py`, `self_service/test_08_regularization.py` |
| 5 | Leave Management | `service_leave_management` (`/api/service_leave_management/`) | `tests/api/test_02_leave_api.py` | `leave/` (8 sub-modules) | `tests/flows/hr_setup/test_02_leave.py`, `self_service/test_07_leave.py`, `test_09_encashment.py` |
| 6 | Employee Offboarding | `employee` (resignation & termination) | `tests/api/test_03_offboarding_investment_transfer_api.py` | `offboarding/` (5 sub-modules) | `tests/flows/hr_setup/test_03_offboarding_policies.py`, `test_06_mess_and_offboarding.py`, `self_service/test_02_resignation.py` |
| 7 | Investment & Transfers | `employee` (investment & location transfer) | `tests/api/test_03_offboarding_investment_transfer_api.py` | `investment/` (2 sub-modules) | `tests/flows/hr_setup/test_08_investment_loan.py`, `self_service/test_01_location_transfer.py`, `test_04_investment.py` |
| 8 | Salary Architecture | `service_payroll` (grades, structures, allowances, deductions, bonuses) | `tests/api/test_04_salary_api.py` | `salary/` (6 sub-modules) | `tests/flows/hr_setup/test_05_salary_setup.py` |
| 9 | Payroll & Tax | `service_payroll` (settings, periods, groups, runs, disbursement, bank advice, tax) | `tests/api/test_05_payroll_api.py` | `payroll/` (12 sub-modules) | `tests/flows/hr_setup/test_04_payroll_setup.py`, `hr_cycle/test_01_payroll_cycle.py` |
| 10 | Loans & Salary Advance | `service_payroll` (loans, repayments, calculator, advances, early & emergency payouts) | `tests/api/test_06_loan_and_advance_api.py` | `loan/` (7 sub-modules) + `salary-advance/` (8 sub-modules) | `tests/flows/hr_setup/test_08_investment_loan.py`, `test_09_advance_and_payout.py`, `self_service/test_05_loan.py`, `test_06_salary_advance.py`, `test_10_early_payout.py` |
| 11 | Promotion & Appraisal | `salary_appraisal` (`/api/salary_appraisal/`) | `tests/api/test_07_promotion_appraisal_api.py` | `promotion-appraisal/` (4 sub-modules) | `tests/flows/hr_setup/test_07_appraisal.py`, `self_service/test_03_salary_increment.py` |
| 12 | Mess Fooding | `mess_fooding` (`/api/mess-fooding/`) | `tests/api/test_08_mess_fooding_and_core_hr_api.py` | `mess-fooding/` (2 sub-modules) | `tests/flows/hr_setup/test_06_mess_and_offboarding.py` |
| 13 | Core HR (Docs & Notices) | `core_hr` (`/api/core_hr/`) | `tests/api/test_08_mess_fooding_and_core_hr_api.py` | `core-hr/` (1 sub-module) | `tests/sweeps/hr_pages/test_every_page.py` |
| 14 | Dashboards & Analytics | `dashboard` (`/api/dashboard/`) | `tests/api/test_09_dashboards_and_analytics_api.py` | `dashboards/` (4 sub-modules) | `tests/sweeps/hr_pages/test_every_page.py` |
| 15 | RBAC Permissions | `manage_permissions` (`/api/service_permission/`) | `tests/api/test_10_permissions_notifications_audit_and_platform_api.py` | `tests/frontend-dev/permission-bulk-access.spec.js` | `tests/modules/roles/`, `tests/flows/hr_cycle/test_02_role_permission.py` |
| 16 | Notifications & Audit | `notification`, `audit` | `tests/api/test_10_permissions_notifications_audit_and_platform_api.py` | Verified via `sweeps/hr_pages` (`/notifications`) | `tests/sweeps/hr_pages/test_every_page.py` |
| 17 | Signatory Bridge | `signatory_bridge` (`/api/signatory/`) | `tests/api/test_10_permissions_notifications_audit_and_platform_api.py` | Covered across Leave/Loan/Offboarding modals | `tests/flows/signatory_rules/test_signatory_rules.py` |
| 18 | Recruitment, AI, Sync, System | `service_recruitment_management`, `ai_access`, `sync_provider`, `system_manager` | `tests/api/test_10_permissions_notifications_audit_and_platform_api.py` | Verified via `sweeps/hr_pages` (`/profile`, `/settings`) | `tests/sweeps/hr_pages/test_every_page.py` |

---

## 2. Official QA Standards & Reference Docs

- **Frontend Automation Checklist (Cat 1–8 / TC-FE-001..102):** [`frontend_automation_checklist.html`](frontend_automation_checklist.html)
- **Refactor Test Design Guide:** [`refactor_test_design_guide.html`](refactor_test_design_guide.html)
- **Master Testing & CI Runbook:** [`../../TESTING.md`](../../TESTING.md)
- **System & Live API Test Guide:** [`../../tests/hrm-system-tests/README.md`](../../tests/hrm-system-tests/README.md)
- **UI Module Suite Guide:** [`../../tests/hrm-ui-functional/README.md`](../../tests/hrm-ui-functional/README.md)

---

## 3. Defect Triage Lifecycle

1. **Automated Detection:** Failures generate actionable Markdown bug reports (`tests/full-test-result.md` for failures and known bugs; one file per test file in each suite's `reports/` folder).
2. **Layer Attribution:** Every failure is tagged `[B]` (Backend API/DRF), `[F]` (Frontend Next.js/React), or `[BF]` (Full-stack Integration) for immediate engineering routing.
3. **Zero Silent Failures:** Tests never fall back to fake mock JSON when a live API fails. Known product defects are tracked with strict `@pytest.mark.xfail(strict=True)` until fixed.
