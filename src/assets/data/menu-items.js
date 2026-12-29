/**
 * Navigation Tree & Backend Feature-Sync Hierarchy.
 *
 * DRY contract:
 *  - Feature metadata (`key`, `menuKey`, `label`, `menuLabel`, `url`, `actions`)
 *    lives ONCE in `src/config/featuresRegistry.js`.
 *  - This file owns ONLY sidebar layout, section headers, parent groups/icons,
 *    item ordering, and `hideInMenu: true` backend-grant Feature rows required
 *    by `scripts/export-menu-features.mjs` -> Django `manage.py sync_menu_features`.
 *  - A `hiddenItem` with no URL is a permission HRM still checks but no page of its own
 *    uses, mostly the older name of a page listed beside it. Roles hold these, so they
 *    stay grantable; without the entry a new database never gets them.
 *  - `buildMenuTree()` automatically injects `parentKey` from each enclosing
 *    `menuGroup(...)` and throws immediately on unknown or duplicate keys.
 */
import { FEATURE_KEYS } from '../../config/featuresRegistry.js';
import {
  buildMenuTree,
  hiddenItem,
  menuGroup,
  menuItem,
  menuSection,
} from './menuBuilder.js';

export const MENU_ITEMS = buildMenuTree([
  menuSection('menu', 'MENU'),

  // ─── Dashboards ─────────────────────────────────────────────────────────────
  // `analytics` stays keyed as `analytics` (`/dashboards/analytics`, public) for
  // bookmark and grant continuity. Superseded entries (`my-attendance-report`,
  // `hr-dashboard`, `approval-center`) remain hidden so their Django Feature
  // rows and existing grants survive `sync_menu_features`.
  menuGroup('dashboards', 'Dashboards', 'ri:dashboard-2-line', [
    menuItem(FEATURE_KEYS.ANALYTICS),
    menuItem(FEATURE_KEYS.HR_ANALYTICS),
    menuItem(FEATURE_KEYS.PAYROLL_ANALYTICS),
    menuItem(FEATURE_KEYS.PROJECT_ANALYTICS),
    menuItem(FEATURE_KEYS.FINANCE_ANALYTICS),
    menuItem(FEATURE_KEYS.PROCUREMENT_ANALYTICS),
    menuItem(FEATURE_KEYS.SALES_ANALYTICS),
    menuItem(FEATURE_KEYS.PRODUCTION_ANALYTICS),
    menuItem(FEATURE_KEYS.INVENTORY_ANALYTICS),
    menuItem(FEATURE_KEYS.REQUISITION_ANALYTICS),
    hiddenItem('my-attendance-report', 'My Attendance Report', '/dashboards/my-attendance-report'),
    hiddenItem('hr-dashboard', 'HR Dashboard', '/dashboards/hr-dashboard'),
    hiddenItem('approval-center', 'Approval Center'),
    menuItem(FEATURE_KEYS.APPROVAL_REPORTS),
  ]),

  // ─── Business & Company ─────────────────────────────────────────────────────
  menuGroup('business-company', 'Business & Company', 'ri:briefcase-2-line', [
    menuItem(FEATURE_KEYS.INDUSTRY),
    menuItem(FEATURE_KEYS.COMPANY_GROUP),
    menuItem(FEATURE_KEYS.COMPANY),
    menuItem(FEATURE_KEYS.COMPANY_LOCATION),
    menuItem(FEATURE_KEYS.COMPANY_DEPARTMENT_TYPE),
    menuItem(FEATURE_KEYS.COMPANY_DEPARTMENT),
    menuItem(FEATURE_KEYS.DESIGNATION),
    menuItem(FEATURE_KEYS.EMPLOYEE_ID_SETTINGS),
    menuItem(FEATURE_KEYS.COMPANY_RELATIONSHIP),
  ]),

  // ─── Core HR ────────────────────────────────────────────────────────────────
  menuGroup('core-hr', 'Core HR', 'ri:building-4-line', [
    menuItem(FEATURE_KEYS.GENERATE_DOCUMENTS),
  ]),

  // ─── Employee Onboarding ────────────────────────────────────────────────────
  menuGroup('employee-onboarding', 'Employee Onboarding', 'ri:user-add-line', [
    menuItem(FEATURE_KEYS.ADD_EMPLOYEE),
    menuItem(FEATURE_KEYS.ONBOARDING_REQUESTS),
  ]),

  // ─── Employees ──────────────────────────────────────────────────────────────
  menuGroup('employees', 'Employees', 'ri:team-line', [
    menuItem(FEATURE_KEYS.EMPLOYEE),
    menuItem(FEATURE_KEYS.EMPLOYEE_SALARY_STRUCTURES),
    menuItem(FEATURE_KEYS.EMPLOYEE_HIERARCHY),
    menuItem(FEATURE_KEYS.EMPLOYEE_REPORTS),
    menuItem(FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_MANAGEMENT),
    menuItem(FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_REQUEST),
    menuItem(FEATURE_KEYS.EMPLOYEE_ALLOWANCES),
    menuItem(FEATURE_KEYS.EMPLOYEE_DEDUCTIONS),
    hiddenItem('employee-list', 'Employee List'),
    hiddenItem('employee-salary-management', 'Employee Salary Management'),
    hiddenItem('employee-loan-request', 'Employee Loan Requests'),
    hiddenItem('employee-salary-advance-request', 'Employee Salary Advance'),
    hiddenItem('employee-investment', 'Employee Investment'),
  ]),

  // ─── Attendance ─────────────────────────────────────────────────────────────
  menuGroup('attendance', 'Attendance', 'ri:survey-line', [
    menuItem(FEATURE_KEYS.ATTENDANCE_SETTINGS),
    menuItem(FEATURE_KEYS.WORKSHIFTS),
    menuItem(FEATURE_KEYS.RECORD_ATTENDANCE),
    menuItem(FEATURE_KEYS.MANUAL_ATTENDANCE),
    menuItem(FEATURE_KEYS.ATTENDANCE_REGULARIZATION),
    menuItem(FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST),
    menuItem(FEATURE_KEYS.OVERTIME),
    menuItem(FEATURE_KEYS.OVERTIME_TYPE, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.OVERTIME_RECORD, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.HOLIDAY),
    menuItem(FEATURE_KEYS.COMPANY_HOLIDAY, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.EMPLOYEE_SPECIFIC_HOLIDAY, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.ATTENDANCE_REPORTS),
    hiddenItem('overtime-types', 'Overtime Types'),
    hiddenItem('overtime-records', 'Overtime Records'),
  ]),

  // ─── Leave Management ───────────────────────────────────────────────────────
  menuGroup('leave-management', 'Leave Management', 'ri:calendar-check-line', [
    menuItem(FEATURE_KEYS.EMPLOYEE_LEAVE_MANAGEMENT),
    menuItem(FEATURE_KEYS.LEAVE_POLICY),
    menuItem(FEATURE_KEYS.LEAVE_BALANCE),
    menuItem(FEATURE_KEYS.LEAVE_SIGNATORY_LAYERS),
    menuItem(FEATURE_KEYS.MY_LEAVE_REQUESTS),
    menuItem(FEATURE_KEYS.MY_ENCASHMENT_REQUESTS),
    menuItem(FEATURE_KEYS.HR_ENCASHMENT),
    menuItem(FEATURE_KEYS.LEAVE_REPORTS),
    hiddenItem('signatory-layers', 'Signatory Layers'),
    hiddenItem('hr-leave-requests', 'HR Leave Requests'),
  ]),

  // ─── Employee Offboarding ───────────────────────────────────────────────────
  menuGroup('offboarding', 'Employee Offboarding', 'ri:user-unfollow-line', [
    menuItem(FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT),
    menuItem(FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST),
    menuItem(FEATURE_KEYS.RESIGNATION_POLICY),
    menuItem(FEATURE_KEYS.TERMINATION_POLICY),
    menuItem(FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT),
  ]),

  // ─── Mess Fooding ───────────────────────────────────────────────────────────
  menuGroup('mess-fooding', 'Mess Fooding', 'ri:restaurant-2-line', [
    menuItem(FEATURE_KEYS.MESS_FOODING_CONFIG),
    menuItem(FEATURE_KEYS.MESS_FOODING_MANAGEMENT),
    hiddenItem('mess-fooding-collection', 'Mess Fooding Collection'),
    hiddenItem('mess-fooding-disbursement', 'Mess Fooding Disbursement'),
  ]),

  // ─── Payroll ────────────────────────────────────────────────────────────────
  menuGroup('payroll', 'Payroll', 'ri:bank-card-2-line', [
    menuItem(FEATURE_KEYS.PAYROLL_SETTINGS),
    menuItem(FEATURE_KEYS.PAY_PERIOD),
    menuItem(FEATURE_KEYS.PAYROLL_GROUP),
    menuItem(FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT),
    menuItem(FEATURE_KEYS.PAYROLL_DISBURSEMENT),
    menuItem(FEATURE_KEYS.PAYROLL_RECORD_MANAGEMENT),
    menuItem(FEATURE_KEYS.BANK_ADVICE),
    menuItem(FEATURE_KEYS.BANK_ADVICE_TEMPLATES, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.PAYROLL_REPORTS),
    menuItem(FEATURE_KEYS.TAX_MANAGEMENT),
    menuItem(FEATURE_KEYS.TAX_BRACKETS, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.MANUAL_TAX, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.TAX_SUMMARY, { hideInMenu: true }),
    hiddenItem('payment-method-management', 'Payment Method'),
    hiddenItem('payroll-signatory', 'Payroll Signatory'),
    hiddenItem('payroll-approval', 'Payroll Approval'),
  ]),

  // ─── Salary ─────────────────────────────────────────────────────────────────
  menuGroup('salary', 'Salary', 'ri:cash-line', [
    menuItem(FEATURE_KEYS.SALARY_GRADE),
    menuItem(FEATURE_KEYS.SALARY_STRUCTURE),
    menuItem(FEATURE_KEYS.SALARY_ALLOWANCE_TYPE),
    menuItem(FEATURE_KEYS.SALARY_DEDUCTION_TYPE),
    menuItem(FEATURE_KEYS.BONUS_TYPE),
    menuItem(FEATURE_KEYS.BONUS_RECORD),
    hiddenItem('salary-allowance-deduction', 'Allowance and Deduction'),
  ]),

  // ─── Promotion and Appraisal ────────────────────────────────────────────────
  menuGroup('salary-appraisal', 'Promotion and Appraisal', 'ri:increase-decrease-line', [
    menuItem(FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS),
    menuItem(FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_REQUEST),
    menuItem(FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT),
    menuItem(FEATURE_KEYS.HR_SALARY_APPRAISAL),
    menuItem(FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL),
    hiddenItem('salary-increment-approval', 'Salary Increment Approval'),
  ]),

  // ─── Investment Management ──────────────────────────────────────────────────
  menuGroup('investment-management', 'Investment Management', 'ri:funds-line', [
    menuItem(FEATURE_KEYS.EMPLOYEE_INVESTMENT_MANAGEMENT),
    menuItem(FEATURE_KEYS.EMPLOYEE_INVESTMENT_REQUEST),
    hiddenItem('investment-signatory', 'Investment Signatory'),
  ]),

  // ─── Loan ───────────────────────────────────────────────────────────────────
  menuGroup('loan', 'Loan', 'ri:shake-hands-line', [
    menuItem(FEATURE_KEYS.LOAN_MANAGEMENT),
    menuItem(FEATURE_KEYS.LOAN_REPAYMENT),
    menuItem(FEATURE_KEYS.LOAN_TYPE),
    menuItem(FEATURE_KEYS.LOAN_CALCULATOR),
    menuItem(FEATURE_KEYS.MY_LOANS),
    menuItem(FEATURE_KEYS.LOAN_REPORT),
    menuItem(FEATURE_KEYS.LOAN_SETTING),
    hiddenItem('loan-analytics', 'Loan Analytics'),
  ]),

  // ─── Salary Advance ─────────────────────────────────────────────────────────
  menuGroup('salary-advance', 'Salary Advance', 'ri:hand-coin-line', [
    menuItem(FEATURE_KEYS.SALARY_ADVANCE_MANAGEMENT),
    menuItem(FEATURE_KEYS.MY_PAYROLL),
    menuItem(FEATURE_KEYS.MY_ADVANCES),
    menuItem(FEATURE_KEYS.SALARY_ADVANCE_REPORTS),
    menuItem(FEATURE_KEYS.SALARY_ADVANCE_SETTINGS),
    menuItem(FEATURE_KEYS.PAYROLL_PAYMENT_COLLECTION_SETTINGS),
    menuItem(FEATURE_KEYS.MY_EARLY_PAYOUTS),
    menuItem(FEATURE_KEYS.EMPLOYEE_EARLY_PAYOUTS),
    menuItem(FEATURE_KEYS.EMERGENCY_ADVANCE_PAYOUT),
  ]),

  menuSection('ERP', 'ERP'),

  // ─── Accounting ─────────────────────────────────────────────────────────────
  menuGroup('accounting', 'Accounting', 'ri:wallet-2-line', [
    menuItem(FEATURE_KEYS.ACCOUNTING_CONFIGURATION),
    menuItem(FEATURE_KEYS.PAYROLL_ACCOUNTING),
    menuItem(FEATURE_KEYS.CHART_OF_ACCOUNTS),
    menuItem(FEATURE_KEYS.VOUCHER_TYPE_MANAGEMENT),
    menuItem(FEATURE_KEYS.VOUCHER_MANAGEMENT),
    menuItem(FEATURE_KEYS.PAYMENT_MANAGEMENT),
    menuItem(FEATURE_KEYS.RECEIPT_MANAGEMENT),
    menuItem(FEATURE_KEYS.ACCOUNTING_REPORTS),
    menuItem(FEATURE_KEYS.BANK_MANAGEMENT),
    menuItem(FEATURE_KEYS.BANK_ACCOUNTS, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.CHEQUE_MANAGEMENT),
    menuItem(FEATURE_KEYS.BANK_RECONCILIATION),
    menuItem(FEATURE_KEYS.ELECTRONIC_BANKING),
    menuItem(FEATURE_KEYS.CASH_MANAGEMENT),
    menuItem(FEATURE_KEYS.RECONCILE_ENTRY, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.BANK_STATEMENTS, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.RECONCILIATIONS, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.PDC_REGISTER, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.CHEQUE_BOOK, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.DEPOSIT_SLIP, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.PRINT_TEMPLATES, { hideInMenu: true }),
  ]),

  // ─── Project Management ─────────────────────────────────────────────────────
  menuGroup('project-management', 'Project Management', 'ri:projector-2-line', [
    menuItem(FEATURE_KEYS.WORK_TYPE),
    menuItem(FEATURE_KEYS.WORK_BREAKDOWN),
    menuItem(FEATURE_KEYS.PROJECT_TYPES),
    menuItem(FEATURE_KEYS.PROJECT),
    menuItem(FEATURE_KEYS.PROJECT_WORKS),
    menuItem(FEATURE_KEYS.PROJECT_SIGNATORY),
    menuItem(FEATURE_KEYS.BOQ_MANAGEMENT),
    menuItem(FEATURE_KEYS.BOQ_ITEMS),
    menuItem(FEATURE_KEYS.BUDGET_MANAGEMENT),
    menuItem(FEATURE_KEYS.BUDGET_ITEMS),
    menuItem(FEATURE_KEYS.PROJECT_REPORTS),
    menuItem(FEATURE_KEYS.PROJECT_FINANCIAL_REPORTS),
  ]),

  // ─── Planning & Forecasting ─────────────────────────────────────────────────
  menuGroup('planning-forecasting', 'Planning & Forecasting', 'ri:bar-chart-box-line', [
    menuItem(FEATURE_KEYS.PF_DASHBOARD),
    menuItem(FEATURE_KEYS.PLANNING_PROGRAM),
    menuItem(FEATURE_KEYS.PLANNING_PORTFOLIO),
    menuItem(FEATURE_KEYS.PLANNING_CALENDAR),
    menuItem(FEATURE_KEYS.PF_REPORTS),
    menuItem(FEATURE_KEYS.PLANNING_WIP),
    menuItem(FEATURE_KEYS.RESOURCE_PLANNING),
    menuItem(FEATURE_KEYS.RESOURCE_TEAM),
    menuItem(FEATURE_KEYS.RESOURCE_SKILL, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.RESOURCE_ALLOCATION),
    hiddenItem('resource-optimization', 'Resource Optimization', '/planning-forecasting/resources?tab=optimiser'),
    hiddenItem('project-overview', 'Project Overview', '/planning-forecasting/projects/:code?tab=overview'),
    hiddenItem('project-planning-profile', 'Project Planning Profile', '/planning-forecasting/projects/:code?tab=overview'),
    hiddenItem('project-strategic-alignment', 'Project Strategic Alignment', '/planning-forecasting/projects/:code?tab=overview'),
    hiddenItem('project-scope', 'Project Scope', '/planning-forecasting/projects/:code?tab=scope'),
    hiddenItem('project-budget', 'Project Budget', '/planning-forecasting/projects/:code?tab=budget'),
    hiddenItem('project-baseline', 'Project Baseline', '/planning-forecasting/projects/:code?tab=scope'),
    hiddenItem('project-change-request', 'Project Change Request', '/planning-forecasting/projects/:code/change-request'),
    hiddenItem('project-schedule', 'Project Schedule', '/planning-forecasting/projects/:code?tab=schedule'),
    hiddenItem('project-forecast', 'Project Forecast', '/planning-forecasting/projects/:code?tab=forecast'),
    hiddenItem('project-risk', 'Project Risk', '/planning-forecasting/projects/:code?tab=risk'),
    hiddenItem('project-stakeholder', 'Project Stakeholder', '/planning-forecasting/projects/:code?tab=stakeholders'),
    hiddenItem('project-quality', 'Project Quality', '/planning-forecasting/projects/:code?tab=quality'),
    hiddenItem('project-construction', 'Project Construction', '/planning-forecasting/projects/:code?tab=construction'),
    hiddenItem('project-ai-insights', 'Project AI Insights', '/planning-forecasting/projects/:code?tab=ai'),
    hiddenItem('portfolio-hierarchy', 'Portfolio Hierarchy', '/planning-forecasting/structure?tab=hierarchy'),
    hiddenItem('portfolio-goals', 'Portfolio Goals', '/planning-forecasting/structure?tab=goals'),
    hiddenItem('portfolio-business-units', 'Portfolio Business Units', '/planning-forecasting/structure?tab=business-units'),
    hiddenItem('portfolio-categories', 'Portfolio Categories', '/planning-forecasting/structure?tab=categories'),
    hiddenItem('portfolio-templates', 'Portfolio Templates', '/planning-forecasting/structure?tab=templates'),
    menuItem(FEATURE_KEYS.CONSTRUCTION_AND_WIP),
    menuItem(FEATURE_KEYS.CONSTRUCTION_CONTRACT, { hideInMenu: true }),
    hiddenItem('construction-measurement', 'Construction Measurement', '/planning-forecasting/construction?tab=measurements'),
    menuItem(FEATURE_KEYS.CONSTRUCTION_BILLING),
    hiddenItem('billing-ipc', 'Billing IPC', '/planning-forecasting/construction?tab=billing&sub_tab=ipc'),
    hiddenItem('billing-ra', 'Billing RA', '/planning-forecasting/construction?tab=billing&sub_tab=ra'),
    hiddenItem('billing-revrec', 'Billing RevRec', '/planning-forecasting/construction?tab=billing&sub_tab=revrec'),
    hiddenItem('construction-vouchers', 'Construction Vouchers', '/planning-forecasting/construction?tab=vo'),
    hiddenItem('construction-subcontracts', 'Subcontracts', '/planning-forecasting/construction?tab=subcontracts'),
    hiddenItem('subcontract-packages', 'Subcontract Packages', '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages'),
    hiddenItem('subcontract-work-orders', 'Subcontract Work Orders', '/planning-forecasting/construction?tab=subcontracts&sub_tab=work_orders'),
    hiddenItem('subcontract-material', 'Subcontract Material', '/planning-forecasting/construction?tab=subcontracts&sub_tab=material'),
    menuItem(FEATURE_KEYS.CONSTRUCTION_SITE, { hideInMenu: true }),
    hiddenItem('site-daily-progress', 'Site Daily Progress', '/planning-forecasting/construction?tab=site&sub_tab=dpr'),
    hiddenItem('site-equipment', 'Site Equipment', '/planning-forecasting/construction?tab=site&sub_tab=equipment'),
    hiddenItem('site-reconciliation', 'Site Reconciliation', '/planning-forecasting/construction?tab=site&sub_tab=reconciliation'),
    hiddenItem('site-norm', 'Site Norm', '/planning-forecasting/construction?tab=site&sub_tab=norms'),
    hiddenItem('wip-relief', 'WIP Relief', '/planning-forecasting/construction?tab=wip&sub_tab=relief'),
    hiddenItem('wip-report', 'WIP Report', '/planning-forecasting/construction?tab=wip&sub_tab=report'),
    hiddenItem('wip-ledger', 'WIP Ledger', '/planning-forecasting/construction?tab=wip&sub_tab=ledger'),
  ]),

  // ─── Requisition Management ─────────────────────────────────────────────────
  menuGroup('requisition-management', 'Requisition Management', 'ri:clipboard-line', [
    menuItem(FEATURE_KEYS.REQUISITION_LIST),
    menuItem(FEATURE_KEYS.APPROVED_REQUISITIONS),
    menuItem(FEATURE_KEYS.DAILY_SITE_REQUISITIONS),
    menuItem(FEATURE_KEYS.REQUISITION_SUMMARIZER),
    menuItem(FEATURE_KEYS.REQUISITION_REPORTS),
    menuItem(FEATURE_KEYS.TOP_SHEET, { hideInMenu: true }),
  ]),

  // ─── Procurement Management ─────────────────────────────────────────────────
  menuGroup('procurement-management', 'Procurement Management', 'ri:file-list-3-line', [
    menuItem(FEATURE_KEYS.PROCUREMENT_ACCOUNTING_CONFIG, { forceTwoLines: false }),
    menuItem(FEATURE_KEYS.TERMS_AND_CONDITIONS),
    menuItem(FEATURE_KEYS.RAISED_REQUISITIONS_FOR_PURCHASE),
    menuItem(FEATURE_KEYS.REQUEST_FOR_QUOTATION),
    menuItem(FEATURE_KEYS.SUPPLIER_QUOTATION),
    menuItem(FEATURE_KEYS.COMPARATIVE_STATEMENT),
    menuItem(FEATURE_KEYS.PURCHASE_ORDER),
    menuItem(FEATURE_KEYS.VENDOR_BILL),
    menuItem(FEATURE_KEYS.VENDOR_ADJUSTMENT),
    menuItem(FEATURE_KEYS.PROCUREMENT_REPORTS),
  ]),

  // ─── Sales Management ───────────────────────────────────────────────────────
  menuGroup('sales-management', 'Sales Management', 'solar:cart-large-2-broken', [
    menuItem(FEATURE_KEYS.SALES_CONFIGURATION),
    menuItem(FEATURE_KEYS.CUSTOMER_GROUPS),
    menuItem(FEATURE_KEYS.PAYMENT_TERMS),
    menuItem(FEATURE_KEYS.CUSTOMERS),
    menuItem(FEATURE_KEYS.PRICE_LISTS),
    menuItem(FEATURE_KEYS.QUOTATIONS),
    menuItem(FEATURE_KEYS.SALES_ORDERS),
    menuItem(FEATURE_KEYS.DELIVERIES),
    menuItem(FEATURE_KEYS.SALES_INVOICES),
    menuItem(FEATURE_KEYS.COLLECTIONS),
    menuItem(FEATURE_KEYS.RECEIVABLES),
    menuItem(FEATURE_KEYS.REVENUE),
    menuItem(FEATURE_KEYS.SALES_RETURNS),
    menuItem(FEATURE_KEYS.CREDIT_NOTES),
    menuItem(FEATURE_KEYS.DEBIT_NOTES),
    menuItem(FEATURE_KEYS.WRITE_OFFS),
    menuItem(FEATURE_KEYS.INTERCOMPANY),
    menuItem(FEATURE_KEYS.SALES_REPORTS),
  ]),

  // ─── Production Management ──────────────────────────────────────────────────
  menuGroup('production-management', 'Production Management', 'solar:buildings-3-broken', [
    menuItem(FEATURE_KEYS.PRODUCTION_CONFIGURATION),
    menuItem(FEATURE_KEYS.WORK_CENTERS),
    menuItem(FEATURE_KEYS.ROUTINGS),
    menuItem(FEATURE_KEYS.BOM),
    menuItem(FEATURE_KEYS.PRODUCTION_ORDERS),
    menuItem(FEATURE_KEYS.PRODUCTION_EXECUTION),
    menuItem(FEATURE_KEYS.PRODUCTION_COSTING),
    menuItem(FEATURE_KEYS.PRODUCTION_OVERHEAD),
    menuItem(FEATURE_KEYS.PRODUCTION_MRP),
    menuItem(FEATURE_KEYS.PRODUCTION_REPORTS),
  ]),

  // ─── Vendor Management ──────────────────────────────────────────────────────
  menuGroup('vendor-management', 'Vendor Management', 'solar:shop-2-broken', [
    menuItem(FEATURE_KEYS.VENDOR_TYPES),
    menuItem(FEATURE_KEYS.VENDORS),
  ]),

  // ─── Inventory Management ───────────────────────────────────────────────────
  menuGroup('inventory-management', 'Inventory Management', 'ri:box-3-line', [
    menuItem(FEATURE_KEYS.UNIT_OF_MEASUREMENT),
    menuItem(FEATURE_KEYS.UOM_CONVERSION),
    menuItem(FEATURE_KEYS.ITEM_CATEGORY),
    menuItem(FEATURE_KEYS.ITEM_SUB_CATEGORY),
    menuItem(FEATURE_KEYS.ITEM),
    menuItem(FEATURE_KEYS.SERIAL, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.BATCH, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.WAREHOUSE_MANAGEMENT),
    menuItem(FEATURE_KEYS.MANAGE_METERIALS_RECEIVED),
    menuItem(FEATURE_KEYS.QC_INSPECTION),
    menuItem(FEATURE_KEYS.DEBIT_NOTE, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.OPENING_STOCK),
    menuItem(FEATURE_KEYS.STOCK_MANAGEMENT),
    menuItem(FEATURE_KEYS.STOCK_ADJUSTMENT),
    menuItem(FEATURE_KEYS.MATERIAL_ISSUE),
    menuItem(FEATURE_KEYS.STOCK_TRANSFER),
    menuItem(FEATURE_KEYS.PHYSICAL_COUNT, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.ADJUSTMENT_REASON_ACCOUNTS),
    menuItem(FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.INVENTORY_STOCK_LEDGER, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.STOCK_ANALYTICS, { hideInMenu: true }),
    menuItem(FEATURE_KEYS.INVENTORY_REPORTS),
    menuItem(FEATURE_KEYS.INVENTORY_GL_RECONCILIATION),
  ]),

  // ─── Asset Management ───────────────────────────────────────────────────────
  menuGroup('asset-management', 'Asset Management', 'ri:home-office-line', [
    menuItem(FEATURE_KEYS.ASSET_CATEGORY),
    menuItem(FEATURE_KEYS.ASSET_SUB_CATEGORY),
    menuItem(FEATURE_KEYS.ASSET_SUBCATEGORY_SIGNATORY),
    menuItem(FEATURE_KEYS.ASSET),
    menuItem(FEATURE_KEYS.ALL_ASSET_REQUESTS),
    menuItem(FEATURE_KEYS.MY_ASSET_REQUESTS),
    menuItem(FEATURE_KEYS.ASSET_ASSIGNMENT),
    menuItem(FEATURE_KEYS.ALL_ASSET_RETURN_REQUESTS),
    menuItem(FEATURE_KEYS.MY_ASSET_RETURN_REQUESTS),
    menuItem(FEATURE_KEYS.ASSET_METER_READING),
    menuItem(FEATURE_KEYS.ASSET_FUEL_LOG),
    menuItem(FEATURE_KEYS.ASSET_WORK_LOG),
    menuItem(FEATURE_KEYS.ASSET_MAINTENANCE_PLAN),
  ]),

  // ─── ERP Signatory ──────────────────────────────────────────────────────────
  menuGroup('erp-signatory', 'ERP Signatory', 'ri:pen-nib-line', [
    menuItem(FEATURE_KEYS.ERP_SIGNATORY_ENGINE),
  ]),

  // ─── Permissions ────────────────────────────────────────────────────────────
  menuGroup('permissions', 'Permissions', 'ri:lock-line', [
    menuItem(FEATURE_KEYS.ROLE_MANAGEMENT),
    hiddenItem('employee-role-assign', 'Employee Role Assign', '/permissions/employee-role-assign'),
    hiddenItem('role-permissions', 'Role Permissions', '/permissions/role-permissions'),
    menuItem(FEATURE_KEYS.EMPLOYEE_PERMISSIONS),
    menuItem(FEATURE_KEYS.DEFAULT_PERMISSIONS),
  ]),

  // ─── Settings ───────────────────────────────────────────────────────────────
  menuItem(FEATURE_KEYS.SETTINGS, { icon: 'ri:settings-4-line' }),
]);
