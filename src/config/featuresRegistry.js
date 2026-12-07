/**
 * Master Features Registry
 * Single source of truth for all module permissions, routes, titles, and search metadata.
 * Domain separation: HRM modules vs ERP modules.
 */

export const FEATURE_KEYS = {
  // ─── Offboarding Group (HRM) ────────────────────────────────────────────────
  EMPLOYEE_RESIGNATION_MANAGEMENT: 'employee-resignation-management',
  EMPLOYEE_RESIGNATION_REQUEST: 'employee-resignation-request',
  EMPLOYEE_TERMINATION_MANAGEMENT: 'employee-termination-management',
  RESIGNATION_POLICY: 'company-resignation-policy-settings',
  TERMINATION_POLICY: 'company-termination-policy-settings',

  // ─── Salary Appraisal Group (HRM) ───────────────────────────────────────────
  COMPANY_SALARY_APPRAISAL_SETTINGS: 'company-salary-appraisal-settings',
  EMPLOYEE_SALARY_INCREMENT_MANAGEMENT: 'employee-salary-increment-management',
  EMPLOYEE_SALARY_INCREMENT_REQUEST: 'employee-salary-increment-request',
  HR_SALARY_APPRAISAL: 'hr-salary-appraisal',
  AUTOMATED_SALARY_APPRAISAL: 'auto-created-appraisals',

  // ─── Salary Group (HRM) ─────────────────────────────────────────────────────
  SALARY_GRADE: 'salary-grade',
  SALARY_ALLOWANCE_TYPE: 'salary-allowance-type',
  SALARY_DEDUCTION_TYPE: 'salary-deduction-type',
  BONUS_TYPE: 'bonus-types',
  BONUS_RECORD: 'bonus-records',
  SALARY_STRUCTURE: 'salary-structures',

  // ─── Investment Group (HRM) ─────────────────────────────────────────────────
  EMPLOYEE_INVESTMENT_MANAGEMENT: 'employee-investment-management',
  EMPLOYEE_INVESTMENT_REQUEST: 'employee-investment-request',

  // ─── Loan Group (HRM) ────────────────────────────────────────────────────────
  LOAN_MANAGEMENT: 'loan-management',
  MY_LOANS: 'my-loans',
  LOAN_TYPE: 'loan-types',
  LOAN_REPAYMENT: 'loan-repayments',
  LOAN_CALCULATOR: 'loan-calculator',
  LOAN_REPORT: 'loan-reports',
  LOAN_REPORTS: 'loan-reports',
  LOAN_SETTING: 'loan-settings',

  // ─── Salary Advance Group (HRM) ─────────────────────────────────────────────
  SALARY_ADVANCE_MANAGEMENT: 'salary-advance-management',
  MY_ADVANCES: 'my-advances',
  SALARY_ADVANCE_REPORTS: 'salary-advance-reports',
  SALARY_ADVANCE_SETTINGS: 'salary-advance-settings',
  PAYROLL_PAYMENT_COLLECTION_SETTINGS: 'payroll-payment-collection-settings',
  MY_EARLY_PAYOUTS: 'my-payroll-payment-collection',
  EMPLOYEE_EARLY_PAYOUTS: 'employee-payroll-payment-collection-request',
  EMERGENCY_ADVANCE_PAYOUT: 'emergency-advance-payout',

  // ─── Attendance Group (HRM) ─────────────────────────────────────────────────
  ATTENDANCE_SETTINGS: 'attendance-settings',
  WORKSHIFTS: 'workshifts',
  ATTENDANCE_REGULARIZATION_REQUEST: 'attendance-regularization-request',
  ATTENDANCE_REGULARIZATION: 'attendance-regularization',
  MANUAL_ATTENDANCE: 'manual-attendance',
  OVERTIME: 'overtime',
  OVERTIME_TYPE: 'overtime-type',
  OVERTIME_RECORD: 'overtime-record',
  HOLIDAY: 'holiday',
  COMPANY_HOLIDAY: 'company-holiday',
  EMPLOYEE_SPECIFIC_HOLIDAY: 'employee-specific-holiday',
  RECORD_ATTENDANCE: 'record-attendance',
  ATTENDANCE_REPORTS: 'attendance-reports',

  // ─── Employee Management Group (HRM) ────────────────────────────────────────
  EMPLOYEE: 'employee',
  ADD_EMPLOYEE: 'add-employee',
  EMPLOYEE_SALARY_STRUCTURES: 'employee-salary-structures',
  EMPLOYEE_ALLOWANCES: 'employee-allowances',
  EMPLOYEE_DEDUCTIONS: 'employee-deductions',
  EMPLOYEE_HIERARCHY: 'employee-hierarchy',
  EMPLOYEE_WORKING_LOCATION_TRANSFER_MANAGEMENT: 'employee-working-location-transfer-management',
  EMPLOYEE_WORKING_LOCATION_TRANSFER_REQUEST: 'employee-working-location-transfer-request',
  EMPLOYEE_REPORTS: 'employee-reports',

  // ─── Business & Company Group (HRM) ──────────────────────────────────────────
  INDUSTRY: 'industry',
  COMPANY_GROUP: 'company-group',
  COMPANY: 'company',
  COMPANY_LOCATION: 'company-location',
  COMPANY_DEPARTMENT_TYPE: 'company-department-type',
  COMPANY_DEPARTMENT: 'company-department',
  DESIGNATION: 'designation',
  EMPLOYEE_ID_SETTINGS: 'employee-id-settings',
  COMPANY_RELATIONSHIP: 'company-relationship',

  // ─── Mess Fooding Group (HRM) ────────────────────────────────────────────────
  MESS_FOODING_CONFIG: 'mess-fooding-config',
  MESS_FOODING_MANAGEMENT: 'mess-fooding-management',
  MESS_FOODING_COLLECTION: 'mess-fooding-collection',
  MESS_FOODING_DISBURSEMENT: 'mess-fooding-disbursement',

  // ─── Leave Management Group (HRM) ───────────────────────────────────────────
  LEAVE_POLICY: 'leave-policy',
  EMPLOYEE_LEAVE_MANAGEMENT: 'employee-leave-management',
  MY_LEAVE_REQUESTS: 'my-leave-requests',
  MY_ENCASHMENT_REQUESTS: 'employee-encashment',
  HR_ENCASHMENT: 'hr-encashment',
  LEAVE_BALANCE: 'leave-balance',
  LEAVE_SIGNATORY_LAYERS: 'leave-signatory-layers',
  LEAVE_REPORTS: 'leave-reports',

  // ─── Payroll Suite Group (HRM) ──────────────────────────────────────────────
  PAYROLL_SETTINGS: 'payroll-settings',
  PAY_PERIOD: 'pay-period',
  PAYROLL_GROUP: 'payroll-group',
  PAYROLL_RUN_MANAGEMENT: 'payroll-run-management',
  PAYROLL_DISBURSEMENT: 'payroll-disbursement',
  PAYROLL_RECORD_MANAGEMENT: 'payroll-record-management',
  BANK_ADVICE: 'bank-advice',
  BANK_ADVICE_TEMPLATES: 'bank-advice-templates',
  PAYROLL_REPORTS: 'payroll-reports',
  TAX_MANAGEMENT: 'tax-management',
  TAX_BRACKETS: 'tax-brackets',
  MANUAL_TAX: 'manual-tax',
  TAX_SUMMARY: 'tax-summary',

  // ─── Core HR Group (HRM) ────────────────────────────────────────────────────
  GENERATE_DOCUMENTS: 'generate-documents',

  // ─── Dashboards Group (HRM) ─────────────────────────────────────────────────
  ANALYTICS: 'analytics',
  HR_ANALYTICS: 'hr-analytics',
  PAYROLL_ANALYTICS: 'payroll-analytics',
  PROJECT_ANALYTICS: 'project-analytics',
  FINANCE_ANALYTICS: 'finance-analytics',
  PROCUREMENT_ANALYTICS: 'procurement-analytics',
  SALES_ANALYTICS: 'sales-analytics',
  PRODUCTION_ANALYTICS: 'production-analytics',
  INVENTORY_ANALYTICS: 'inventory-analytics',
  REQUISITION_ANALYTICS: 'requisition-analytics',
  APPROVAL_REPORTS: 'approval-reports',

  // ─── ERP Signatory Group (ERP) ──────────────────────────────────────────────
  ERP_SIGNATORY_ENGINE: 'erp-signatory-engine',
  ERP_SIGNATORY_LAYERS: 'erp-signatory-layers',

  // ─── ERP Report Hubs (ERP) ──────────────────────────────────────────────────
  PROJECT_REPORTS: 'project-reports',
  PROJECT_FINANCIAL_REPORTS: 'project-financial-reports',
  REQUISITION_REPORTS: 'requisition-reports',
  PROCUREMENT_REPORTS: 'procurement-reports',
  SALES_REPORTS: 'sales-reports',
  PRODUCTION_REPORTS: 'production-reports',
  ACCOUNTING_REPORTS: 'accounting-reports',
  INVENTORY_REPORTS: 'inventory-reports',

  // ─── Requisition Management Group (ERP) ─────────────────────────────────────
  REQUISITION_LIST: 'requisition-list',
  APPROVED_REQUISITIONS: 'approved-requisitions',
  DAILY_SITE_REQUISITIONS: 'daily-site-requisitions',
  REQUISITION_SUMMARIZER: 'requisition-summarizer',
  TOP_SHEET: 'top-sheet',

  // ─── Vendor Management Group (ERP) ──────────────────────────────────────────
  VENDOR_TYPES: 'vendor-type',
  VENDORS: 'vendors',

  // ─── Asset Management Group (ERP) ───────────────────────────────────────────
  ASSET_CATEGORY: 'asset-category',
  ASSET_FIELD_REQUIREMENT: 'asset-field-requirement',
  ASSET_SUB_CATEGORY: 'asset-sub-category',
  ASSET_SUBCATEGORY_SIGNATORY: 'asset-subcategory-signatory',
  ASSET: 'asset',
  ASSET_ASSIGNMENT: 'asset-assignment',
  ASSET_METER_READING: 'asset-meter-reading',
  ASSET_FUEL_LOG: 'asset-fuel-log',
  ASSET_WORK_LOG: 'asset-work-log',
  ASSET_MAINTENANCE_PLAN: 'asset-maintenance-plan',
  ALL_ASSET_REQUESTS: 'all-asset-requests',
  ALL_ASSET_RETURN_REQUESTS: 'asset-return-request',
  MY_ASSET_REQUESTS: 'my-asset-requests',
  MY_ASSET_RETURN_REQUESTS: 'my-asset-return-requests',

  // ─── Project Management Group (ERP) ─────────────────────────────────────────
  PROJECT_TYPES: 'project-types',
  WORK_TYPE: 'work-type',
  WORK_BREAKDOWN: 'work-breakdown',
  PROJECT_WORKS: 'project-works',
  PROJECT_SIGNATORY: 'project-signatory',
  PROJECT: 'project',
  BOQ_MANAGEMENT: 'boq-management',
  BOQ_ITEMS: 'boq-items',
  BUDGET_MANAGEMENT: 'budget-management',
  BUDGET_ITEMS: 'budget-items',

  // ─── Inventory Management — Masters & Warehouses (ERP) ──────────────────────
  UNIT_OF_MEASUREMENT: 'unit-of-measurement',
  UOM_CONVERSION: 'uom-conversion',
  ITEM_CATEGORY: 'item-category',
  ITEM_SUB_CATEGORY: 'item-sub-category',
  ADJUSTMENT_REASON_ACCOUNTS: 'adjustment-reason-accounts',
  BATCH: 'batch',
  SERIAL: 'serial',
  ITEM: 'item',
  WAREHOUSE_MANAGEMENT: 'warehouse-management',
  BIN_LOCATION: 'bin-location',

  // ─── Inventory Management — Receiving, QC & Issue Chain (ERP) ─────────────
  OPENING_STOCK: 'opening-stock',
  MANAGE_METERIALS_RECEIVED: 'manage-meterials-received',
  QC_INSPECTION: 'qc-inspection',
  DEBIT_NOTE: 'debit-note',
  MATERIAL_ISSUE: 'material-issue',

  // ─── Inventory Management — Adjustments, Transfers & Stock Workbenches (ERP) ─
  STOCK_ADJUSTMENT: 'stock-adjustment',
  PHYSICAL_COUNT: 'physical-count',
  STOCK_TRANSFER: 'stock-transfer',
  STOCK_MANAGEMENT: 'stock-management',
  WAREHOUSE_STOCK_BALANCE: 'warehouse-stock-balance',
  INVENTORY_STOCK_LEDGER: 'inventory-stock-ledger',
  STOCK_ANALYTICS: 'stock-analytics',
  INVENTORY_GL_RECONCILIATION: 'inventory-gl-reconciliation',

  // ─── Procurement Management — Setup & Sourcing (ERP) ────────────────────────
  PROCUREMENT_ACCOUNTING_CONFIG: 'procurement-accounting-config',
  TERMS_AND_CONDITIONS: 'terms-and-conditions',
  RAISED_REQUISITIONS_FOR_PURCHASE: 'raised-requisitions-for-purchase',
  REQUEST_FOR_QUOTATION: 'request-for-quotation',
  SUPPLIER_QUOTATION: 'supplier-quotation',
  COMPARATIVE_STATEMENT: 'comparative-statement',
  PURCHASE_ORDER: 'purchase-order',
  PURCHASE_ORDER_LINE_ITEMS: 'purchase-order-line-items',
  VENDOR_BILL: 'vendor-bill',
  VENDOR_ADJUSTMENT: 'vendor-adjustment',

  // ─── Sales Management — Masters, Customers & Pricing (ERP) ────────────────
  SALES_CONFIGURATION: 'sales-configuration',
  CUSTOMER_GROUPS: 'customer-groups',
  PAYMENT_TERMS: 'payment-terms',
  CUSTOMERS: 'customers',
  PRICE_LISTS: 'price-lists',
};

export const FEATURES = FEATURE_KEYS;

/**
 * Helper to automatically tag feature descriptors with domain flags (HRM vs ERP).
 * Ensures developers never need to manually specify isHrm in individual module configs or features.
 */
function defineFeatureGroup(isHrm, features) {
  return Object.fromEntries(
    Object.entries(features).map(([key, feature]) => [
      key,
      {
        ...feature,
        isHrm,
      },
    ])
  );
}

// ─── HRM Modules Group (isHrm = true) ─────────────────────────────────────────
export const HRM_FEATURES = defineFeatureGroup(true, {
  // ─── Offboarding Group
  [FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT,
    label: 'Employee Resignation Management',
    url: '/offboarding/employee-resignation-management',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:user-cross-broken',
    keywords: ['resignation', 'offboarding', 'exit', 'quit', 'notice period'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST]: {
    key: FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST,
    label: 'My Resignation Requests',
    url: '/offboarding/my-resignation-requests',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:user-cross-broken',
    keywords: ['my resignation', 'resignation request', 'quit', 'notice period', 'offboarding'],
    actions: ['view', 'create', 'update', 'cancel', 'submit'],
  },
  [FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT,
    label: 'Employee Termination Management',
    url: '/offboarding/employee-termination-management',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:user-block-broken',
    keywords: ['termination', 'fire', 'dismiss', 'layoff', 'severance'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.RESIGNATION_POLICY]: {
    key: FEATURE_KEYS.RESIGNATION_POLICY,
    label: 'Resignation Policy',
    url: '/offboarding/resignation-policy',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:document-text-broken',
    keywords: ['policy', 'notice rules', 'resignation guidelines'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.TERMINATION_POLICY]: {
    key: FEATURE_KEYS.TERMINATION_POLICY,
    label: 'Termination Policy',
    url: '/offboarding/termination-policy',
    category: 'Offboarding',
    parentKey: 'offboarding',
    icon: 'solar:document-text-broken',
    keywords: ['policy', 'severance rules', 'termination guidelines'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── Promotion and Appraisal Group
  [FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS]: {
    key: FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS,
    label: 'Salary Appraisal Settings',
    url: '/salary-appraisal/company-salary-appraisal-settings',
    category: 'Promotion and Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['salary appraisal settings', 'policy', 'appraisal schedule', 'exempt employees', 'company setting'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT,
    label: 'Employee Salary Increment Management',
    url: '/salary-appraisal/employee-salary-increment-management',
    category: 'Promotion and Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:dollar-minimalistic-broken',
    keywords: ['increment', 'appraisal', 'salary hike', 'raise'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_REQUEST]: {
    key: FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_REQUEST,
    label: 'My Salary Increment Requests',
    url: '/salary-appraisal/employee-salary-increment-request',
    category: 'Promotion and Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:dollar-minimalistic-broken',
    keywords: ['my salary increment', 'increment request', 'salary hike request', 'raise request'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.HR_SALARY_APPRAISAL]: {
    key: FEATURE_KEYS.HR_SALARY_APPRAISAL,
    label: 'Employee Promotion and Appraisals',
    url: '/salary-appraisal/hr-salary-appraisal',
    category: 'Promotion and Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:chart-square-broken',
    keywords: ['appraisal review', 'evaluation', 'rating', 'salary appraisal', 'promotion', 'demotion'],
    actions: ['view', 'create', 'update', 'delete', 'approve', 'reject', 'submit', 'audit-view', 'audit-view-model', 'export', 'excel_export'],
  },
  [FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL]: {
    key: FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL,
    label: 'Automated Salary Appraisals',
    url: '/salary-appraisal/automated-salary-appraisal',
    category: 'Promotion and Appraisal',
    parentKey: 'salary-appraisal',
    icon: 'solar:hand-money-broken',
    keywords: ['automated appraisal', 'auto appraisal', 'policy appraisal', 'scheduled appraisal'],
    actions: ['view', 'create', 'update', 'delete', 'approve', 'reject', 'audit-view', 'audit-view-model'],
  },

  // ─── Salary Group
  [FEATURE_KEYS.SALARY_GRADE]: {
    key: FEATURE_KEYS.SALARY_GRADE,
    label: 'Salary Grades',
    url: '/salary/salary-grades',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:card-broken',
    keywords: ['salary grade', 'pay grade', 'pay scale', 'min salary', 'max salary', 'salary'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SALARY_ALLOWANCE_TYPE]: {
    key: FEATURE_KEYS.SALARY_ALLOWANCE_TYPE,
    label: 'Salary Allowance Types',
    url: '/salary/salary-allowance-type',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:wallet-money-broken',
    keywords: ['allowance', 'benefit', 'salary allowance', 'fixed amount', 'percentage'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SALARY_DEDUCTION_TYPE]: {
    key: FEATURE_KEYS.SALARY_DEDUCTION_TYPE,
    label: 'Salary Deduction Types',
    url: '/salary/salary-deduction-type',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:card-recive-broken',
    keywords: ['deduction', 'tax', 'statutory', 'insurance', 'loan', 'salary deduction'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.BONUS_TYPE]: {
    key: FEATURE_KEYS.BONUS_TYPE,
    label: 'Bonus Types',
    url: '/salary/bonus-types',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:gift-broken',
    keywords: ['bonus', 'incentive', 'performance', 'festival bonus', 'salary bonus'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.BONUS_RECORD]: {
    key: FEATURE_KEYS.BONUS_RECORD,
    label: 'Bonus Records',
    url: '/salary/bonus-records',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:gift-broken',
    keywords: ['bonus records', 'employee bonus', 'festival bonus', 'disbursement', 'payroll bonus'],
    actions: ['view', 'create', 'update', 'delete', 'approve', 'reject', 'mark-as-paid', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SALARY_STRUCTURE]: {
    key: FEATURE_KEYS.SALARY_STRUCTURE,
    label: 'Salary Structures',
    url: '/salary/salary-structures',
    category: 'Salary',
    parentKey: 'salary',
    icon: 'solar:bill-list-broken',
    keywords: ['salary structures', 'compensation plan', 'allowance deduction', 'base salary', 'hourly rate', 'payroll structure'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── Investment Group
  [FEATURE_KEYS.EMPLOYEE_INVESTMENT_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_INVESTMENT_MANAGEMENT,
    label: 'Employee Investment Management',
    url: '/investment/employee-investment-management',
    category: 'Investment Management',
    parentKey: 'investment-management',
    icon: 'solar:wallet-money-broken',
    keywords: ['investment', 'employee investment', 'tax exemption', 'declaration', 'fiscal year', 'maturity'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_INVESTMENT_REQUEST]: {
    key: FEATURE_KEYS.EMPLOYEE_INVESTMENT_REQUEST,
    label: 'My Investment Requests',
    url: '/investment/my-investment-requests',
    category: 'Investment Management',
    parentKey: 'investment-management',
    icon: 'solar:hand-money-broken',
    keywords: ['my investments', 'investment request', 'declaration', 'tax rebate'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view'],
  },

  // ─── Loan Group
  [FEATURE_KEYS.LOAN_MANAGEMENT]: {
    key: FEATURE_KEYS.LOAN_MANAGEMENT,
    label: 'Loan Management',
    url: '/loan/loan-management',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:hand-money-broken',
    keywords: ['loan', 'loan management', 'advance', 'borrowing', 'disbursement', 'amortization', 'installments'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'disburse'],
  },
  [FEATURE_KEYS.MY_LOANS]: {
    key: FEATURE_KEYS.MY_LOANS,
    label: 'My Loans',
    url: '/loan/my-loans',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:wallet-money-broken',
    keywords: ['my loans', 'loan request', 'borrow', 'personal loan'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'cancel', 'audit-view'],
  },
  [FEATURE_KEYS.LOAN_TYPE]: {
    key: FEATURE_KEYS.LOAN_TYPE,
    label: 'Loan Types',
    url: '/loan/loan-types',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['loan types', 'interest rate', 'loan category', 'policy'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.LOAN_REPAYMENT]: {
    key: FEATURE_KEYS.LOAN_REPAYMENT,
    label: 'Loan Repayments',
    url: '/loan/loan-repayments',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:money-bag-broken',
    keywords: ['loan repayments', 'repayment', 'full payment', 'settlement', 'loan closure'],
    actions: ['view', 'create'],
  },
  [FEATURE_KEYS.LOAN_CALCULATOR]: {
    key: FEATURE_KEYS.LOAN_CALCULATOR,
    label: 'Loan Calculator',
    url: '/loan/loan-calculator',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:calculator-broken',
    keywords: ['loan calculator', 'emi', 'installment', 'amortization', 'eligibility', 'settlement'],
    actions: ['view', 'calculate'],
  },
  [FEATURE_KEYS.LOAN_SETTING]: {
    key: FEATURE_KEYS.LOAN_SETTING,
    label: 'Loan Settings',
    url: '/loan/loan-settings',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:settings-broken',
    keywords: ['loan settings', 'application templates', 'interest settings', 'borrowing rules'],
    actions: ['view', 'create', 'update', 'delete'],
  },
  [FEATURE_KEYS.LOAN_REPORT]: {
    key: FEATURE_KEYS.LOAN_REPORT,
    label: 'Loan Reports',
    url: '/loan/loan-reports',
    category: 'Loan',
    parentKey: 'loan',
    icon: 'solar:chart-square-broken',
    keywords: ['loan reports', 'loan register', 'amortization report', 'borrowing'],
    actions: ['view', 'export'],
  },

  // ─── Salary Advance Group
  [FEATURE_KEYS.SALARY_ADVANCE_MANAGEMENT]: {
    key: FEATURE_KEYS.SALARY_ADVANCE_MANAGEMENT,
    label: 'Salary Advance Management',
    url: '/salary/salary-advance-management',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:money-bag-broken',
    keywords: ['salary advance', 'advance management', 'borrowing', 'disbursement', 'installments', 'recovery'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'disburse', 'export'],
  },
  [FEATURE_KEYS.MY_ADVANCES]: {
    key: FEATURE_KEYS.MY_ADVANCES,
    label: 'My Advances',
    url: '/salary/my-advances',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:wallet-money-broken',
    keywords: ['my advances', 'advance request', 'personal advance', 'borrow'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'cancel', 'audit-view'],
  },
  [FEATURE_KEYS.SALARY_ADVANCE_REPORTS]: {
    key: FEATURE_KEYS.SALARY_ADVANCE_REPORTS,
    label: 'Salary Advance Reports',
    url: '/salary/salary-advance-reports',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:chart-square-broken',
    keywords: ['salary advance reports', 'advance register', 'advance recovery report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.SALARY_ADVANCE_SETTINGS]: {
    key: FEATURE_KEYS.SALARY_ADVANCE_SETTINGS,
    label: 'Advance Settings',
    url: '/salary/salary-advance-settings',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:settings-broken',
    keywords: ['advance settings', 'salary advance settings', 'application templates', 'borrowing rules'],
    actions: ['view', 'create', 'update', 'delete'],
  },
  [FEATURE_KEYS.PAYROLL_PAYMENT_COLLECTION_SETTINGS]: {
    key: FEATURE_KEYS.PAYROLL_PAYMENT_COLLECTION_SETTINGS,
    label: 'Early Payout Settings',
    url: '/salary/early-payout-settings',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['early payout settings', 'payroll payment collection settings', 'application templates', 'approval rules'],
    actions: ['view', 'create', 'update', 'delete'],
  },
  [FEATURE_KEYS.MY_EARLY_PAYOUTS]: {
    key: FEATURE_KEYS.MY_EARLY_PAYOUTS,
    label: 'My Early Payouts',
    url: '/salary/my-early-payouts',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:wallet-money-broken',
    keywords: ['my early payouts', 'early payout', 'payroll payment collection', 'early salary'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_EARLY_PAYOUTS]: {
    key: FEATURE_KEYS.EMPLOYEE_EARLY_PAYOUTS,
    label: 'Employee Early Payouts',
    url: '/salary/employee-early-payouts',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:users-group-two-rounded-broken',
    keywords: ['employee early payouts', 'early payout requests', 'payroll payment collection', 'mark as paid'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'mark-as-pay', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMERGENCY_ADVANCE_PAYOUT]: {
    key: FEATURE_KEYS.EMERGENCY_ADVANCE_PAYOUT,
    label: 'Emergency Advance & Early Payouts',
    url: '/salary/emergency-advance-payouts',
    category: 'Salary Advance',
    parentKey: 'salary-advance',
    icon: 'solar:danger-triangle-broken',
    keywords: ['emergency advance', 'emergency payout', 'before payday', 'disbursement', 'advance queue'],
    actions: ['view', 'create', 'update', 'delete', 'resolve', 'audit-view', 'audit-view-model'],
  },

  // ─── Attendance Group
  [FEATURE_KEYS.ATTENDANCE_SETTINGS]: {
    key: FEATURE_KEYS.ATTENDANCE_SETTINGS,
    label: 'Attendance Settings',
    url: '/attendance/attendance-settings',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['attendance', 'shift', 'settings', 'working days', 'lock day', 'overtime'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.WORKSHIFTS]: {
    key: FEATURE_KEYS.WORKSHIFTS,
    label: 'Work Shifts',
    url: '/attendance/workshifts',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:clock-circle-broken',
    keywords: ['workshift', 'work shift', 'shift', 'schedule', 'night shift', 'grace period', 'attendance'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST]: {
    key: FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST,
    label: 'My Regularization Request',
    url: '/attendance/my-regularization-request',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:pen-new-square-broken',
    keywords: ['regularization', 'my regularization', 'attendance correction', 'missed punch', 'attendance'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ATTENDANCE_REGULARIZATION]: {
    key: FEATURE_KEYS.ATTENDANCE_REGULARIZATION,
    label: 'Employee Regularization',
    url: '/attendance/employee-regularization',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:clipboard-check-broken',
    keywords: ['employee regularization', 'regularization approval', 'attendance review', 'attendance correction'],
    actions: ['view', 'update', 'delete', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MANUAL_ATTENDANCE]: {
    key: FEATURE_KEYS.MANUAL_ATTENDANCE,
    label: 'Manual Attendance',
    url: '/attendance/manual-attendance',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:hand-stars-broken',
    keywords: ['manual attendance', 'attendance entry', 'bulk attendance', 'missed punch', 'attendance'],
    actions: ['view', 'create', 'update', 'audit-view', 'audit-view-model', 'bulk-upload'],
  },
  [FEATURE_KEYS.OVERTIME]: {
    key: FEATURE_KEYS.OVERTIME,
    label: 'Overtime Management',
    url: '/attendance/overtime',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:clock-square-broken',
    keywords: ['overtime', 'extra hours', 'overtime management', 'ot', 'attendance'],
    actions: ['view'],
  },
  [FEATURE_KEYS.OVERTIME_TYPE]: {
    key: FEATURE_KEYS.OVERTIME_TYPE,
    label: 'Overtime Type',
    url: '/attendance/overtime?tab=overtime-type',
    category: 'Attendance',
    parentKey: 'overtime',
    icon: 'solar:settings-broken',
    keywords: ['overtime type', 'rate multiplier', 'hourly rate', 'overtime'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.OVERTIME_RECORD]: {
    key: FEATURE_KEYS.OVERTIME_RECORD,
    label: 'Overtime Record',
    url: '/attendance/overtime?tab=overtime-record',
    category: 'Attendance',
    parentKey: 'overtime',
    icon: 'solar:clock-square-broken',
    keywords: ['overtime record', 'overtime claim', 'overtime approval', 'hours worked'],
    actions: ['view', 'create', 'update', 'delete', 'approve', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.HOLIDAY]: {
    key: FEATURE_KEYS.HOLIDAY,
    label: 'Holiday Management',
    url: '/attendance/holiday',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:confetti-broken',
    keywords: ['holiday', 'weekend', 'public holiday', 'weekly off', 'attendance'],
    actions: ['view'],
  },
  [FEATURE_KEYS.COMPANY_HOLIDAY]: {
    key: FEATURE_KEYS.COMPANY_HOLIDAY,
    label: 'Company Holiday',
    url: '/attendance/holiday?tab=company-holiday',
    category: 'Attendance',
    parentKey: 'holiday',
    icon: 'solar:calendar-broken',
    keywords: ['company holiday', 'public holiday', 'weekend', 'weekly off', 'recurring holiday'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_SPECIFIC_HOLIDAY]: {
    key: FEATURE_KEYS.EMPLOYEE_SPECIFIC_HOLIDAY,
    label: 'Employee Specific Holiday',
    url: '/attendance/holiday?tab=employee-specific-holiday',
    category: 'Attendance',
    parentKey: 'holiday',
    icon: 'solar:user-broken',
    keywords: ['employee specific holiday', 'personal weekly off', 'employee holiday', 'days off'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.RECORD_ATTENDANCE]: {
    key: FEATURE_KEYS.RECORD_ATTENDANCE,
    label: 'Attendance Records',
    url: '/attendance/record-attendance',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:clipboard-check-broken',
    keywords: ['attendance records', 'record attendance', 'biotime', 'punches', 'sync', 'lock attendance'],
    actions: [
      'view',
      'update',
      'export',
      'excel_export',
      'lock_unlock_attendance',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.ATTENDANCE_REPORTS]: {
    key: FEATURE_KEYS.ATTENDANCE_REPORTS,
    label: 'Attendance Reports',
    url: '/attendance/attendance-reports',
    category: 'Attendance',
    parentKey: 'attendance',
    icon: 'solar:chart-square-broken',
    keywords: ['attendance reports', 'attendance register', 'monthly attendance', 'shift report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.EMPLOYEE]: {
    key: FEATURE_KEYS.EMPLOYEE,
    label: 'Employee List',
    url: '/employees/employee-list',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'ri:team-line',
    keywords: ['employee', 'employee list', 'staff', 'directory', 'profile', 'personnel'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'excel_export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.ADD_EMPLOYEE]: {
    key: FEATURE_KEYS.ADD_EMPLOYEE,
    label: 'Add Employee',
    url: '/employees/add-employee',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:user-plus-broken',
    keywords: ['add employee', 'onboarding', 'hire', 'new employee'],
    actions: ['view', 'create'],
  },
  [FEATURE_KEYS.EMPLOYEE_SALARY_STRUCTURES]: {
    key: FEATURE_KEYS.EMPLOYEE_SALARY_STRUCTURES,
    label: 'Employee Salary Structures',
    url: '/employees/employee-salary-structures',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:wallet-money-broken',
    keywords: ['employee salary structure', 'pay assignment', 'base salary', 'compensation'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_ALLOWANCES]: {
    key: FEATURE_KEYS.EMPLOYEE_ALLOWANCES,
    label: 'Employee Benefits',
    url: '/employees/employee-benefits',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:gift-broken',
    keywords: ['employee benefits', 'allowances', 'perks', 'taxable allowance'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk_upload',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.EMPLOYEE_DEDUCTIONS]: {
    key: FEATURE_KEYS.EMPLOYEE_DEDUCTIONS,
    label: 'Employee Deductions',
    url: '/employees/employee-deductions',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:hand-money-broken',
    keywords: ['employee deductions', 'statutory deduction', 'payroll deduction'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk_upload',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.EMPLOYEE_HIERARCHY]: {
    key: FEATURE_KEYS.EMPLOYEE_HIERARCHY,
    label: 'Employee Hierarchy',
    url: '/employees/employee-hierarchy',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:users-group-rounded-broken',
    keywords: ['employee hierarchy', 'org chart', 'reporting lines', 'manager', 'integrity'],
    actions: ['view', 'create', 'update', 'delete', 'analysis', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_MANAGEMENT,
    label: 'Employee Working Location Transfer Management',
    url: '/employees/employee-working-location-transfer-management',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:routing-2-broken',
    keywords: ['location transfer', 'working location transfer', 'relocation', 'hr transfer'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'cancel', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_REQUEST]: {
    key: FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_REQUEST,
    label: 'My Working Location Transfer Requests',
    url: '/employees/working-location-transfer-requests',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:map-point-wave-broken',
    keywords: ['my location transfer', 'transfer request', 'relocation request'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'cancel', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.EMPLOYEE_REPORTS]: {
    key: FEATURE_KEYS.EMPLOYEE_REPORTS,
    label: 'Employee Reports',
    url: '/employees/employee-reports',
    category: 'Employees',
    parentKey: 'employees',
    icon: 'solar:chart-square-broken',
    keywords: ['employee reports', 'headcount', 'demographics', 'profile completeness'],
    actions: ['view', 'export'],
  },

  // ─── Business & Company Group
  [FEATURE_KEYS.INDUSTRY]: {
    key: FEATURE_KEYS.INDUSTRY,
    label: 'Industry Management',
    url: '/business-company/industry',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:buildings-2-broken',
    keywords: ['industry', 'sector', 'business', 'company'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.COMPANY_GROUP]: {
    key: FEATURE_KEYS.COMPANY_GROUP,
    label: 'Company Groups',
    url: '/business-company/company-group',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:buildings-3-broken',
    keywords: ['company group', 'holding', 'parent company', 'business group'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.COMPANY]: {
    key: FEATURE_KEYS.COMPANY,
    label: 'Company Management',
    url: '/business-company/company',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:buildings-broken',
    keywords: ['company', 'organization', 'entity', 'subsidiary', 'parent company'],
    actions: ['view', 'create', 'update', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.COMPANY_LOCATION]: {
    key: FEATURE_KEYS.COMPANY_LOCATION,
    label: 'Company Locations',
    url: '/business-company/company-location',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:map-point-broken',
    keywords: ['location', 'branch', 'office', 'site', 'headquarters'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.COMPANY_DEPARTMENT_TYPE]: {
    key: FEATURE_KEYS.COMPANY_DEPARTMENT_TYPE,
    label: 'Department Types',
    url: '/business-company/company-department-type',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:tag-broken',
    keywords: ['department type', 'category', 'division', 'functional unit'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.COMPANY_DEPARTMENT]: {
    key: FEATURE_KEYS.COMPANY_DEPARTMENT,
    label: 'Company Departments',
    url: '/business-company/company-department',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:buildings-2-broken',
    keywords: ['department', 'team', 'division', 'assign', 'bulk upload'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'assign',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.DESIGNATION]: {
    key: FEATURE_KEYS.DESIGNATION,
    label: 'Designations',
    url: '/business-company/designation',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:user-id-broken',
    keywords: ['designation', 'title', 'role', 'position', 'executive', 'management'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'assign',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.EMPLOYEE_ID_SETTINGS]: {
    key: FEATURE_KEYS.EMPLOYEE_ID_SETTINGS,
    label: 'Employee ID Settings',
    url: '/business-company/employee-id-settings',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:card-2-broken',
    keywords: ['employee id', 'sequence', 'prefix', 'format', 'generator'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'preview',
      'generate',
      'analysis',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.COMPANY_RELATIONSHIP]: {
    key: FEATURE_KEYS.COMPANY_RELATIONSHIP,
    label: 'Company Relationships',
    url: '/business-company/company-relationship',
    category: 'Business & Company',
    parentKey: 'business-company',
    icon: 'solar:link-broken',
    keywords: ['relationship', 'subsidiary', 'sister', 'partner', 'hierarchy', 'ownership'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── Mess Fooding Group ─────────────────────────────────────────────────────
  [FEATURE_KEYS.MESS_FOODING_CONFIG]: {
    key: FEATURE_KEYS.MESS_FOODING_CONFIG,
    label: 'Mess Fooding Config',
    url: '/mess-fooding/mess-fooding-config',
    category: 'Mess Fooding',
    parentKey: 'mess-fooding',
    icon: 'solar:tuning-square-2-broken',
    keywords: ['mess', 'fooding', 'config', 'location'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MESS_FOODING_MANAGEMENT]: {
    key: FEATURE_KEYS.MESS_FOODING_MANAGEMENT,
    label: 'Mess Fooding Management',
    url: '/mess-fooding/mess-fooding-management',
    category: 'Mess Fooding',
    parentKey: 'mess-fooding',
    icon: 'solar:clipboard-list-broken',
    keywords: ['mess', 'fooding', 'management', 'meal'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'finalize', 'export'],
  },
  [FEATURE_KEYS.MESS_FOODING_COLLECTION]: {
    key: FEATURE_KEYS.MESS_FOODING_COLLECTION,
    label: 'Mess Fooding Collection Records',
    url: '/mess-fooding/mess-fooding-management',
    category: 'Mess Fooding',
    parentKey: 'mess-fooding-management',
    icon: 'solar:users-group-two-rounded-broken',
    keywords: ['mess', 'collection', 'debited', 'records'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
      'export',
    ],
  },
  [FEATURE_KEYS.MESS_FOODING_DISBURSEMENT]: {
    key: FEATURE_KEYS.MESS_FOODING_DISBURSEMENT,
    label: 'Mess Fooding Disbursements',
    url: '/mess-fooding/mess-fooding-management',
    category: 'Mess Fooding',
    parentKey: 'mess-fooding-management',
    icon: 'solar:wallet-money-broken',
    keywords: ['mess', 'disbursements', 'credited'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── Leave Management Group
  [FEATURE_KEYS.EMPLOYEE_LEAVE_MANAGEMENT]: {
    key: FEATURE_KEYS.EMPLOYEE_LEAVE_MANAGEMENT,
    label: 'Employee Leave Management',
    url: '/leave-management/employee-leave-management',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:calendar-date-broken',
    keywords: ['leave', 'leave request', 'employee leave', 'time off', 'vacation', 'absence'],
    actions: [
      'view',
      'create',
      'update',
      'cancel',
      'bulk',
      'approve',
      'reject',
      'export',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.MY_LEAVE_REQUESTS]: {
    key: FEATURE_KEYS.MY_LEAVE_REQUESTS,
    label: 'My Leave Requests',
    url: '/leave-management/my-leave-requests',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:calendar-date-broken',
    keywords: ['my leave', 'leave request', 'apply leave', 'time off', 'balance', 'vacation'],
    actions: ['view', 'create', 'update', 'cancel', 'export', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MY_ENCASHMENT_REQUESTS]: {
    key: FEATURE_KEYS.MY_ENCASHMENT_REQUESTS,
    label: 'My Encashment Requests',
    url: '/leave-management/my-encashment-requests',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:wallet-money-broken',
    keywords: ['encashment', 'leave encashment', 'cash out', 'earned leave', 'payout'],
    actions: ['view', 'create', 'update', 'cancel', 'submit'],
  },
  [FEATURE_KEYS.HR_ENCASHMENT]: {
    key: FEATURE_KEYS.HR_ENCASHMENT,
    label: 'Employee Encashment Management',
    url: '/leave-management/employee-encashment',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:wallet-money-broken',
    keywords: ['encashment', 'employee encashment', 'hr encashment', 'leave encashment', 'payout'],
    actions: ['view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.LEAVE_POLICY]: {
    key: FEATURE_KEYS.LEAVE_POLICY,
    label: 'Leave Policies',
    url: '/leave-management/leave-policy',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:diploma-verified-broken',
    keywords: ['leave', 'leave policy', 'vacation', 'earned leave', 'policy settings'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.LEAVE_BALANCE]: {
    key: FEATURE_KEYS.LEAVE_BALANCE,
    label: 'Leave Balances',
    url: '/leave-management/leave-balance',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:wallet-money-broken',
    keywords: ['leave', 'leave balance', 'quota', 'entitlement', 'carry forward'],
    actions: ['view', 'create', 'update', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.LEAVE_SIGNATORY_LAYERS]: {
    key: FEATURE_KEYS.LEAVE_SIGNATORY_LAYERS,
    label: 'Leave Signatory Layers',
    url: '/leave-management/signatory-layers',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:shield-check-broken',
    keywords: ['signatory', 'layers', 'approval workflow', 'signatory layers'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.LEAVE_REPORTS]: {
    key: FEATURE_KEYS.LEAVE_REPORTS,
    label: 'Leave Reports',
    url: '/leave-management/leave-reports',
    category: 'Leave Management',
    parentKey: 'leave-management',
    icon: 'solar:chart-square-broken',
    keywords: ['leave reports', 'leave register', 'leave balance report', 'leave liability'],
    actions: ['view', 'export'],
  },

  // ─── Payroll Suite Group
  [FEATURE_KEYS.PAYROLL_SETTINGS]: {
    key: FEATURE_KEYS.PAYROLL_SETTINGS,
    label: 'Payroll Settings',
    url: '/payroll/payroll-settings',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:settings-broken',
    keywords: ['payroll settings', 'attendance pay rules', 'disbursement settings', 'overtime rules'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PAY_PERIOD]: {
    key: FEATURE_KEYS.PAY_PERIOD,
    label: 'Pay Period',
    url: '/payroll/pay-period',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:calendar-mark-broken',
    keywords: ['pay period', 'salary cycle', 'monthly period', 'generate periods'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PAYROLL_GROUP]: {
    key: FEATURE_KEYS.PAYROLL_GROUP,
    label: 'Payroll Groups',
    url: '/payroll/payroll-groups',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:users-group-two-rounded-broken',
    keywords: ['payroll groups', 'employee group', 'payroll filter group'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT]: {
    key: FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT,
    label: 'Payroll Run',
    url: '/payroll/payroll-run-management',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:calculator-minimalistic-broken',
    keywords: ['payroll run', 'salary processing', 'simulate payroll', 'payroll sheet', 'calculate payroll'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'approve',
      'reject',
      'mark-as-pay',
      'simulate',
      'export',
      'excel_export',
      'export-system-generated',
      'edit-monthly-salary',
      'bulk-upload',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.PAYROLL_DISBURSEMENT]: {
    key: FEATURE_KEYS.PAYROLL_DISBURSEMENT,
    label: 'Payroll Disbursement',
    url: '/payroll/payroll-disbursement',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:wallet-money-broken',
    keywords: ['payroll disbursement', 'pay salary', 'salary hold', 'release hold', 'cheque', 'bank transfer'],
    actions: ['view', 'mark-as-pay', 'hold', 'release-hold', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PAYROLL_RECORD_MANAGEMENT]: {
    key: FEATURE_KEYS.PAYROLL_RECORD_MANAGEMENT,
    label: 'Payroll Record',
    url: '/payroll/payroll-record-management',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:document-text-broken',
    keywords: ['payroll record', 'payslip', 'salary sheet', 'payroll statement'],
    actions: ['view', 'update', 'export', 'analysis', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.BANK_ADVICE]: {
    key: FEATURE_KEYS.BANK_ADVICE,
    label: 'Bank Advice',
    url: '/payroll/bank-advice',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:banknote-2-broken',
    keywords: ['bank advice', 'salary transfer letter', 'bank disbursement'],
    actions: ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.BANK_ADVICE_TEMPLATES]: {
    key: FEATURE_KEYS.BANK_ADVICE_TEMPLATES,
    label: 'Bank Advice Templates',
    url: '/payroll/bank-advice-templates',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:documents-minimalistic-broken',
    keywords: ['bank advice templates', 'letterhead template', 'bank letter'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PAYROLL_REPORTS]: {
    key: FEATURE_KEYS.PAYROLL_REPORTS,
    label: 'Payroll Reports',
    url: '/payroll/payroll-reports',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:chart-square-broken',
    keywords: ['payroll reports', 'salary register', 'bank transfer report', 'deduction report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.TAX_MANAGEMENT]: {
    key: FEATURE_KEYS.TAX_MANAGEMENT,
    label: 'Tax Management',
    url: '/payroll/tax-management',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:bill-check-broken',
    keywords: ['tax management', 'income tax', 'tds', 'ait'],
    actions: ['view'],
  },
  [FEATURE_KEYS.TAX_BRACKETS]: {
    key: FEATURE_KEYS.TAX_BRACKETS,
    label: 'Tax Brackets',
    url: '/payroll/tax-brackets',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:layers-minimalistic-broken',
    keywords: ['tax brackets', 'tax slabs', 'income tax slab'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MANUAL_TAX]: {
    key: FEATURE_KEYS.MANUAL_TAX,
    label: 'Manual Tax',
    url: '/payroll/manual-tax',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:pen-new-square-broken',
    keywords: ['manual tax', 'tax adjustment', 'employee tax override'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.TAX_SUMMARY]: {
    key: FEATURE_KEYS.TAX_SUMMARY,
    label: 'Tax Summary',
    url: '/payroll/tax-summary',
    category: 'Payroll',
    parentKey: 'payroll',
    icon: 'solar:pie-chart-2-broken',
    keywords: ['tax summary', 'fiscal year tax', 'employee tax summary'],
    actions: ['view', 'export', 'excel_export'],
  },

  // ─── Core HR Group
  [FEATURE_KEYS.GENERATE_DOCUMENTS]: {
    key: FEATURE_KEYS.GENERATE_DOCUMENTS,
    label: 'Generate Documents',
    url: '/core-hr/generate-documents',
    category: 'Core HR',
    parentKey: 'core-hr',
    icon: 'solar:document-add-broken',
    keywords: ['generate documents', 'appointment letter', 'document templates', 'core hr'],
    actions: ['view', 'export'],
  },

  // ─── Dashboards Group
  [FEATURE_KEYS.ANALYTICS]: {
    key: FEATURE_KEYS.ANALYTICS,
    label: 'Employee Workspace',
    url: '/dashboards/analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:home-2-broken',
    keywords: ['employee workspace', 'dashboard', 'analytics', 'my workspace'],
    actions: ['view'],
  },
  [FEATURE_KEYS.HR_ANALYTICS]: {
    key: FEATURE_KEYS.HR_ANALYTICS,
    label: 'HR Analytics',
    url: '/dashboards/hr-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:chart-2-broken',
    keywords: ['hr analytics', 'workforce analytics', 'hr dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.PAYROLL_ANALYTICS]: {
    key: FEATURE_KEYS.PAYROLL_ANALYTICS,
    label: 'Payroll Analytics',
    url: '/dashboards/payroll-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:wallet-money-broken',
    keywords: ['payroll analytics', 'payroll runs dashboard', 'payroll overview'],
    actions: ['view'],
  },
  [FEATURE_KEYS.PROJECT_ANALYTICS]: {
    key: FEATURE_KEYS.PROJECT_ANALYTICS,
    label: 'Project Analytics',
    url: '/dashboards/project-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:folder-with-files-broken',
    keywords: ['project analytics', 'projects dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.FINANCE_ANALYTICS]: {
    key: FEATURE_KEYS.FINANCE_ANALYTICS,
    label: 'Finance & Accounting',
    url: '/dashboards/finance-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:calculator-broken',
    keywords: ['finance analytics', 'accounting dashboard', 'ledger analytics'],
    actions: ['view'],
  },
  [FEATURE_KEYS.PROCUREMENT_ANALYTICS]: {
    key: FEATURE_KEYS.PROCUREMENT_ANALYTICS,
    label: 'Procurement Analytics',
    url: '/dashboards/procurement-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:cart-large-minimalistic-broken',
    keywords: ['procurement analytics', 'purchasing dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.SALES_ANALYTICS]: {
    key: FEATURE_KEYS.SALES_ANALYTICS,
    label: 'Sales Analytics',
    url: '/dashboards/sales-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:graph-up-broken',
    keywords: ['sales analytics', 'revenue dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.PRODUCTION_ANALYTICS]: {
    key: FEATURE_KEYS.PRODUCTION_ANALYTICS,
    label: 'Production Analytics',
    url: '/dashboards/production-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['production analytics', 'manufacturing dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.INVENTORY_ANALYTICS]: {
    key: FEATURE_KEYS.INVENTORY_ANALYTICS,
    label: 'Inventory Analytics',
    url: '/dashboards/inventory-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:box-minimalistic-broken',
    keywords: ['inventory analytics', 'stock dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.REQUISITION_ANALYTICS]: {
    key: FEATURE_KEYS.REQUISITION_ANALYTICS,
    label: 'Requisition Analytics',
    url: '/dashboards/requisition-analytics',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:clipboard-list-broken',
    keywords: ['requisition analytics', 'site requisitions dashboard'],
    actions: ['view'],
  },
  [FEATURE_KEYS.APPROVAL_REPORTS]: {
    key: FEATURE_KEYS.APPROVAL_REPORTS,
    label: 'Approval Reports',
    url: '/dashboards/approval-reports',
    category: 'Dashboards',
    parentKey: 'dashboards',
    icon: 'solar:document-check-broken',
    keywords: ['approval reports', 'approver workload', 'pending approvals'],
    actions: ['view', 'export'],
  },
});

// ─── ERP Modules Group (isHrm = false) ─────────────────────────────────────────
export const ERP_FEATURES = defineFeatureGroup(false, {
  // ─── ERP Signatory Group
  [FEATURE_KEYS.ERP_SIGNATORY_ENGINE]: {
    key: FEATURE_KEYS.ERP_SIGNATORY_ENGINE,
    label: 'Signatory Engine',
    url: '/erp-signatory/erp-signatory-engine',
    category: 'ERP Signatory',
    parentKey: 'erp-signatory',
    icon: 'solar:shield-keyhole-broken',
    keywords: ['erp signatory', 'signatory engine', 'approval workflow', 'signatory', 'approval chain'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ERP_SIGNATORY_LAYERS]: {
    key: FEATURE_KEYS.ERP_SIGNATORY_LAYERS,
    label: 'Signatory Layers',
    url: '/erp-signatory/erp-signatory-layers',
    category: 'ERP Signatory',
    parentKey: 'erp-signatory',
    icon: 'solar:layers-minimalistic-broken',
    keywords: ['erp signatory layers', 'signatory layers', 'approval layers', 'approvers'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── ERP Report Hubs
  [FEATURE_KEYS.PROJECT_REPORTS]: {
    key: FEATURE_KEYS.PROJECT_REPORTS,
    label: 'Project Reports',
    url: '/project-management/project-reports',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:document-text-broken',
    keywords: ['project reports', 'work breakdown report', 'site progress report', 'operational project report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.PROJECT_FINANCIAL_REPORTS]: {
    key: FEATURE_KEYS.PROJECT_FINANCIAL_REPORTS,
    label: 'Project Financial Reports',
    url: '/project-management/project-financial-reports',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:chart-square-broken',
    keywords: ['project financial reports', 'project pnl', 'project cost ledger', 'project budget variance', 'wip', 'evm'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.REQUISITION_REPORTS]: {
    key: FEATURE_KEYS.REQUISITION_REPORTS,
    label: 'Requisition Reports',
    url: '/requisition-management/requisition-reports',
    category: 'Requisition Management',
    parentKey: 'requisition-management',
    icon: 'solar:clipboard-list-broken',
    keywords: ['requisition reports', 'site requisition register', 'material demand report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.PROCUREMENT_REPORTS]: {
    key: FEATURE_KEYS.PROCUREMENT_REPORTS,
    label: 'Procurement Reports',
    url: '/procurement-management/procurement-reports',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:cart-large-minimalistic-broken',
    keywords: ['procurement reports', 'purchase order report', 'supplier spend', 'rfq report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.SALES_REPORTS]: {
    key: FEATURE_KEYS.SALES_REPORTS,
    label: 'Sales Reports',
    url: '/sales-management/sales-reports',
    category: 'Sales Management',
    parentKey: 'sales-management',
    icon: 'solar:graph-up-broken',
    keywords: ['sales reports', 'revenue report', 'customer sales', 'receivables ageing', 'delivery report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.PRODUCTION_REPORTS]: {
    key: FEATURE_KEYS.PRODUCTION_REPORTS,
    label: 'Production Reports',
    url: '/production-management/production-reports',
    category: 'Production Management',
    parentKey: 'production-management',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['production reports', 'manufacturing report', 'wip report', 'plant pnl', 'yield report'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.ACCOUNTING_REPORTS]: {
    key: FEATURE_KEYS.ACCOUNTING_REPORTS,
    label: 'Accounting Reports',
    url: '/accounting/accounting-reports',
    category: 'Accounting',
    parentKey: 'accounting',
    icon: 'solar:calculator-broken',
    keywords: ['accounting reports', 'financial reports', 'trial balance', 'general ledger', 'balance sheet', 'income statement', 'payables reports'],
    actions: ['view', 'export'],
  },
  [FEATURE_KEYS.INVENTORY_REPORTS]: {
    key: FEATURE_KEYS.INVENTORY_REPORTS,
    label: 'Inventory Reports',
    url: '/inventory-management/inventory-reports',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:box-minimalistic-broken',
    keywords: ['inventory reports', 'stock ledger', 'stock valuation', 'warehouse report', 'abc analysis', 'stock ageing'],
    actions: ['view', 'export'],
  },

  // ─── Requisition Management Group
  [FEATURE_KEYS.REQUISITION_LIST]: {
    key: FEATURE_KEYS.REQUISITION_LIST,
    label: 'Requisition List',
    url: '/requisition-management/requisition-list',
    category: 'Requisition Management',
    parentKey: 'requisition-management',
    icon: 'solar:clipboard-list-broken',
    keywords: ['requisition', 'requisition list', 'material request', 'site requisition', 'indent'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'audit-view', 'audit-view-model', 'export'],
  },
  [FEATURE_KEYS.APPROVED_REQUISITIONS]: {
    key: FEATURE_KEYS.APPROVED_REQUISITIONS,
    label: 'Approved Requisitions',
    url: '/requisition-management/approved-requisitions',
    category: 'Requisition Management',
    parentKey: 'requisition-management',
    icon: 'solar:clipboard-check-broken',
    keywords: ['approved requisitions', 'raise for po', 'purchase order requisition', 'ready for procurement'],
    actions: ['view'],
  },
  [FEATURE_KEYS.DAILY_SITE_REQUISITIONS]: {
    key: FEATURE_KEYS.DAILY_SITE_REQUISITIONS,
    label: 'Daily Site Requisitions',
    url: '/requisition-management/daily-site-requisitions',
    category: 'Requisition Management',
    parentKey: 'requisition-management',
    icon: 'solar:buildings-bold-duotone',
    keywords: ['daily site requisitions', 'site summary lines', 'daily demand', 'diesel', 'fooding'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel_export'],
  },
  [FEATURE_KEYS.REQUISITION_SUMMARIZER]: {
    key: FEATURE_KEYS.REQUISITION_SUMMARIZER,
    label: 'Requisition Summarizer',
    url: '/requisition-management/requisition-summarizer',
    category: 'Requisition Management',
    parentKey: 'requisition-management',
    icon: 'solar:magic-stick-3-bold-duotone',
    keywords: ['requisition summarizer', 'top sheet', 'daily summary', 'ai summary'],
    actions: ['view'],
  },
  [FEATURE_KEYS.TOP_SHEET]: {
    key: FEATURE_KEYS.TOP_SHEET,
    label: 'Top Sheet',
    url: '/requisition-management/top-sheet',
    category: 'Requisition Management',
    parentKey: 'requisition-management',
    icon: 'solar:document-text-broken',
    keywords: ['top sheet', 'daily top sheet', 'summary header', 'requisition summarizer'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel_export'],
  },

  // ─── Vendor Management Group
  [FEATURE_KEYS.VENDOR_TYPES]: {
    key: FEATURE_KEYS.VENDOR_TYPES,
    label: 'Vendor Types',
    url: '/vendor-management/vendor-types',
    category: 'Vendor Management',
    parentKey: 'vendor-management',
    icon: 'solar:tag-broken',
    keywords: ['vendor types', 'supplier types', 'vendor categories', 'dynamic attributes', 'vendor schema'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.VENDORS]: {
    key: FEATURE_KEYS.VENDORS,
    label: 'Vendors',
    url: '/vendor-management/vendors',
    category: 'Vendor Management',
    parentKey: 'vendor-management',
    icon: 'solar:buildings-2-broken',
    keywords: ['vendors', 'suppliers', 'local shops', 'vendor capabilities', 'vendor directory'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },

  // ─── Asset Management Group
  [FEATURE_KEYS.ASSET_CATEGORY]: {
    key: FEATURE_KEYS.ASSET_CATEGORY,
    label: 'Asset Category',
    url: '/asset-management/asset-category',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:folder-with-files-broken',
    keywords: ['asset category', 'asset categories', 'depreciation defaults', 'asset classification'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_FIELD_REQUIREMENT]: {
    key: FEATURE_KEYS.ASSET_FIELD_REQUIREMENT,
    label: 'Asset Field Requirements',
    url: '/asset-management/asset-category',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:checklist-minimalistic-broken',
    keywords: ['asset field requirement', 'field schema', 'required asset fields'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'bulk_upload'],
  },
  [FEATURE_KEYS.ASSET_SUB_CATEGORY]: {
    key: FEATURE_KEYS.ASSET_SUB_CATEGORY,
    label: 'Asset Sub Category',
    url: '/asset-management/asset-sub-category',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:folder-open-broken',
    keywords: ['asset sub category', 'asset subcategory', 'sub-category'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_SUBCATEGORY_SIGNATORY]: {
    key: FEATURE_KEYS.ASSET_SUBCATEGORY_SIGNATORY,
    label: 'Asset Sub Category Signatory',
    url: '/asset-management/asset-subcategory-signatory',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:shield-user-broken',
    keywords: ['asset signatory', 'approval level', 'asset subcategory signatory'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET]: {
    key: FEATURE_KEYS.ASSET,
    label: 'Assets',
    url: '/asset-management/asset',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:box-minimalistic-broken',
    keywords: ['assets', 'fixed assets', 'equipment', 'machinery', 'asset register'],
    actions: ['view', 'create', 'update', 'delete', 'assign', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_ASSIGNMENT]: {
    key: FEATURE_KEYS.ASSET_ASSIGNMENT,
    label: 'Asset Assignments',
    url: '/asset-management/asset-assignment',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:user-hand-up-broken',
    keywords: ['asset assignment', 'custodian', 'asset allocation', 'site deployment'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_METER_READING]: {
    key: FEATURE_KEYS.ASSET_METER_READING,
    label: 'Asset Meter Reading',
    url: '/asset-management/asset-meter-reading',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:speedometer-middle-broken',
    keywords: ['asset meter reading', 'odometer', 'hour meter', 'meter log'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_FUEL_LOG]: {
    key: FEATURE_KEYS.ASSET_FUEL_LOG,
    label: 'Asset Fuel Log',
    url: '/asset-management/asset-fuel-log',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:gas-station-broken',
    keywords: ['asset fuel log', 'diesel log', 'fuel consumption', 'refueling'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_WORK_LOG]: {
    key: FEATURE_KEYS.ASSET_WORK_LOG,
    label: 'Asset Work Log',
    url: '/asset-management/asset-work-log',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:clipboard-text-broken',
    keywords: ['asset work log', 'machinery hours', 'operator log', 'site utilization'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ASSET_MAINTENANCE_PLAN]: {
    key: FEATURE_KEYS.ASSET_MAINTENANCE_PLAN,
    label: 'Asset Maintenance Plan',
    url: '/asset-management/asset-maintenance-plan',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:wrench-broken',
    keywords: ['asset maintenance plan', 'preventive maintenance', 'service interval', 'pm schedule'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ALL_ASSET_REQUESTS]: {
    key: FEATURE_KEYS.ALL_ASSET_REQUESTS,
    label: 'All Asset Requests',
    url: '/asset-management/all-asset-requests',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:clipboard-list-broken',
    keywords: ['all asset requests', 'asset requests', 'assign asset', 'asset approval', 'requisition'],
    actions: ['view', 'assign', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ALL_ASSET_RETURN_REQUESTS]: {
    key: FEATURE_KEYS.ALL_ASSET_RETURN_REQUESTS,
    label: 'All Asset Return Requests',
    url: '/asset-management/all-asset-return-requests',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:undo-left-round-broken',
    keywords: ['all asset return requests', 'asset return request', 'return asset', 'return approval'],
    actions: ['view', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MY_ASSET_REQUESTS]: {
    key: FEATURE_KEYS.MY_ASSET_REQUESTS,
    label: 'My Asset Requests',
    url: '/asset-management/my-asset-requests',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:document-add-broken',
    keywords: ['my asset requests', 'request asset', 'self service', 'asset request'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'resubmit', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MY_ASSET_RETURN_REQUESTS]: {
    key: FEATURE_KEYS.MY_ASSET_RETURN_REQUESTS,
    label: 'My Asset Return Requests',
    url: '/asset-management/my-asset-return-requests',
    category: 'Asset Management',
    parentKey: 'asset-management',
    icon: 'solar:restart-broken',
    keywords: ['my asset return requests', 'return asset', 'self service', 'asset return'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PROJECT_TYPES]: {
    key: FEATURE_KEYS.PROJECT_TYPES,
    label: 'Project Types',
    url: '/project-management/project-types',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:folder-with-files-broken',
    keywords: ['project types', 'project type', 'project category', 'classification'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.WORK_TYPE]: {
    key: FEATURE_KEYS.WORK_TYPE,
    label: 'Work Types',
    url: '/project-management/work-type',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:layers-broken',
    keywords: ['work type', 'work types', 'wbs category', 'project work type'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.WORK_BREAKDOWN]: {
    key: FEATURE_KEYS.WORK_BREAKDOWN,
    label: 'Work Breakdowns',
    url: '/project-management/work-breakdown',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:folder-open-broken',
    keywords: ['work breakdown', 'wbs', 'hierarchy', 'breakdown structure'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.PROJECT_WORKS]: {
    key: FEATURE_KEYS.PROJECT_WORKS,
    label: 'Project Works',
    url: '/project-management/project-works',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:clipboard-list-broken',
    keywords: ['project works', 'work items', 'deliverables', 'boq works'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.PROJECT_SIGNATORY]: {
    key: FEATURE_KEYS.PROJECT_SIGNATORY,
    label: 'Project Signatory',
    url: '/project-management/project-signatory',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:user-speak-broken',
    keywords: ['project signatory', 'signatory layers', 'project approval', 'approvers'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PROJECT]: {
    key: FEATURE_KEYS.PROJECT,
    label: 'Projects',
    url: '/project-management/project',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:buildings-2-broken',
    keywords: ['project', 'projects', 'construction project', 'sites', 'project master'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.BOQ_MANAGEMENT]: {
    key: FEATURE_KEYS.BOQ_MANAGEMENT,
    label: 'BOQ Management',
    url: '/project-management/boq-management',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:document-text-broken',
    keywords: ['boq', 'bill of quantities', 'boq header', 'boq management', 'estimation'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.BOQ_ITEMS]: {
    key: FEATURE_KEYS.BOQ_ITEMS,
    label: 'BOQ Items',
    url: '/project-management/boq-management/boq-items',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:list-check-broken',
    keywords: ['boq items', 'boq line items', 'bill of quantities items', 'wbs items'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.BUDGET_MANAGEMENT]: {
    key: FEATURE_KEYS.BUDGET_MANAGEMENT,
    label: 'Budgeting Management',
    url: '/project-management/budget-management',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:calculator-broken',
    keywords: ['budget', 'budgeting', 'boq budget', 'cost estimation', 'budget versions', 'budget analysis'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'submit',
      'resubmit',
      'analysis',
      'export',
    ],
  },
  [FEATURE_KEYS.BUDGET_ITEMS]: {
    key: FEATURE_KEYS.BUDGET_ITEMS,
    label: 'Budget Items',
    url: '/project-management/budget-management/budget-items',
    category: 'Project Management',
    parentKey: 'project-management',
    icon: 'solar:wallet-money-broken',
    keywords: ['budget items', 'budget lines', 'consumption', 'material budget', 'labour budget'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },

  // ─── Inventory Management — Masters & Warehouses ────────────────────────────
  [FEATURE_KEYS.UNIT_OF_MEASUREMENT]: {
    key: FEATURE_KEYS.UNIT_OF_MEASUREMENT,
    label: 'Unit of Measurement',
    url: '/inventory-management/unit-of-measurement',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:ruler-pen-broken',
    keywords: ['uom', 'unit of measurement', 'unit', 'symbol', 'pcs', 'kg', 'meter'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.UOM_CONVERSION]: {
    key: FEATURE_KEYS.UOM_CONVERSION,
    label: 'UOM Conversions',
    url: '/inventory-management/uom-conversion',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:refresh-circle-broken',
    keywords: ['uom conversion', 'unit conversion', 'conversion factor', 'formula conversion'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ITEM_CATEGORY]: {
    key: FEATURE_KEYS.ITEM_CATEGORY,
    label: 'Item Categories',
    url: '/inventory-management/item-category',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:folder-with-files-broken',
    keywords: ['item category', 'categories', 'valuation method', 'gl accounts', 'inventory group'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.ITEM_SUB_CATEGORY]: {
    key: FEATURE_KEYS.ITEM_SUB_CATEGORY,
    label: 'Item Sub-Categories',
    url: '/inventory-management/item-sub-category',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:folder-open-broken',
    keywords: ['item sub-category', 'subcategory', 'item classification', 'inventory sub-category'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.ADJUSTMENT_REASON_ACCOUNTS]: {
    key: FEATURE_KEYS.ADJUSTMENT_REASON_ACCOUNTS,
    label: 'Adjustment Reason Accounts',
    url: '/inventory-management/adjustment-reason-accounts',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:book-bookmark-broken',
    keywords: ['adjustment reason', 'gl mapping', 'shrinkage', 'damage', 'stock adjustment account'],
    actions: ['view', 'create', 'update', 'delete'],
  },
  [FEATURE_KEYS.BATCH]: {
    key: FEATURE_KEYS.BATCH,
    label: 'Batches',
    url: '/inventory-management/batch',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:box-minimalistic-broken',
    hidden: true,
    keywords: ['batch', 'lot', 'expiry date', 'manufacturing date', 'batch tracking'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SERIAL]: {
    key: FEATURE_KEYS.SERIAL,
    label: 'Serial Numbers',
    url: '/inventory-management/serial',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:qr-code-broken',
    hidden: true,
    keywords: ['serial', 'serial number', 'warranty', 'serial tracking', 'serialized items'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.ITEM]: {
    key: FEATURE_KEYS.ITEM,
    label: 'Items',
    url: '/inventory-management/item',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:box-broken',
    keywords: ['item', 'sku', 'item master', 'product', 'material', 'stock item', 'reorder'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.WAREHOUSE_MANAGEMENT]: {
    key: FEATURE_KEYS.WAREHOUSE_MANAGEMENT,
    label: 'Warehouse Management',
    url: '/inventory-management/warehouse-management',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:buildings-2-broken',
    keywords: ['warehouse', 'store', 'godown', 'site store', 'inventory location', 'warehouse kpi'],
    actions: ['view', 'create', 'update', 'delete', 'protected', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.BIN_LOCATION]: {
    key: FEATURE_KEYS.BIN_LOCATION,
    label: 'Bin Locations',
    url: '/inventory-management/warehouse-management',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:map-point-broken',
    hidden: true,
    keywords: ['bin', 'bin location', 'rack', 'shelf', 'aisle', 'zone', 'storage bin'],
    actions: ['view', 'create', 'update', 'delete', 'protected', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.OPENING_STOCK]: {
    key: FEATURE_KEYS.OPENING_STOCK,
    label: 'Opening Stock',
    url: '/inventory-management/opening-stock',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:inbox-in-broken',
    keywords: ['opening stock', 'opening balance', 'initial stock', 'inventory opening'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'submit',
      'protected',
      'reverse',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.MANAGE_METERIALS_RECEIVED]: {
    key: FEATURE_KEYS.MANAGE_METERIALS_RECEIVED,
    label: 'Manage Materials Received',
    url: '/inventory-management/manage-meterials-received',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:box-broken',
    keywords: ['grn', 'goods receipt note', 'materials received', 'receiving', 'challan'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'submit',
      'protected',
      'reverse',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
      'bulk-submit',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.QC_INSPECTION]: {
    key: FEATURE_KEYS.QC_INSPECTION,
    label: 'QC Inspection',
    url: '/inventory-management/qc-inspection',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:shield-check-broken',
    keywords: ['qc', 'quality control', 'inspection', 'quarantine', 'disposition', 'debit note'],
    actions: [
      'view',
      'create',
      'update',
      'submit',
      'protected',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
      'bulk-submit',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.DEBIT_NOTE]: {
    key: FEATURE_KEYS.DEBIT_NOTE,
    label: 'Debit Note',
    url: '/inventory-management/debit-note',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:document-text-broken',
    hidden: true,
    keywords: ['debit note', 'purchase return', 'qc rejection', 'supplier debit'],
    actions: ['view', 'submit', 'protected', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.MATERIAL_ISSUE]: {
    key: FEATURE_KEYS.MATERIAL_ISSUE,
    label: 'Material Issue',
    url: '/inventory-management/material-issue',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:export-broken',
    keywords: [
      'material issue',
      'stock issue',
      'consumption',
      'issue against requisition',
      'issue from grn',
    ],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'submit',
      'protected',
      'reverse',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
      'bulk-submit',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.STOCK_ADJUSTMENT]: {
    key: FEATURE_KEYS.STOCK_ADJUSTMENT,
    label: 'Stock Adjustment',
    url: '/inventory-management/stock-adjustment',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:tuning-2-broken',
    keywords: ['stock adjustment', 'write-off', 'write-on', 'variance', 'damage', 'theft'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'submit',
      'protected',
      'reverse',
      'export',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.PHYSICAL_COUNT]: {
    key: FEATURE_KEYS.PHYSICAL_COUNT,
    label: 'Physical Count',
    url: '/inventory-management/physical-count',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:checklist-broken',
    hidden: true,
    keywords: ['physical count', 'stock take', 'cycle count', 'snapshot', 'variance'],
    actions: ['view', 'create', 'update', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.STOCK_TRANSFER]: {
    key: FEATURE_KEYS.STOCK_TRANSFER,
    label: 'Stock Transfer',
    url: '/inventory-management/stock-transfer',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:transfer-horizontal-broken',
    keywords: ['stock transfer', 'inter-warehouse', 'warehouse transfer', 'atp'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'submit',
      'protected',
      'reverse',
      'export',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.STOCK_MANAGEMENT]: {
    key: FEATURE_KEYS.STOCK_MANAGEMENT,
    label: 'Stock Management',
    url: '/inventory-management/stock-management',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:clipboard-list-broken',
    keywords: ['stock management', 'stock balance', 'stock ledger', 'stock analytics'],
    actions: ['view'],
  },
  [FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE]: {
    key: FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE,
    label: 'Warehouse Stock Balance',
    url: '/inventory-management/stock-management',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:box-minimalistic-broken',
    hidden: true,
    keywords: ['stock balance', 'on hand', 'atp', 'available to promise', 'reserved stock'],
    actions: ['view', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.INVENTORY_STOCK_LEDGER]: {
    key: FEATURE_KEYS.INVENTORY_STOCK_LEDGER,
    label: 'Inventory Stock Ledger',
    url: '/inventory-management/stock-management',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:book-2-broken',
    hidden: true,
    keywords: ['stock ledger', 'inventory movement', 'running balance', 'valuation'],
    actions: ['view'],
  },
  [FEATURE_KEYS.STOCK_ANALYTICS]: {
    key: FEATURE_KEYS.STOCK_ANALYTICS,
    label: 'Stock Analytics',
    url: '/inventory-management/stock-management',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:chart-2-broken',
    hidden: true,
    keywords: ['stock analytics', 'valuation', 'aging', 'abc classification', 'gl recon'],
    actions: ['view'],
  },
  [FEATURE_KEYS.INVENTORY_GL_RECONCILIATION]: {
    key: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    label: 'GL Reconciliation',
    url: '/inventory-management/gl-reconciliation',
    category: 'Inventory Management',
    parentKey: 'inventory-management',
    icon: 'solar:scale-broken',
    keywords: ['gl reconciliation', 'control account', 'variance waterfall', 'three way bridge'],
    actions: ['view', 'create', 'update', 'approve', 'export', 'audit-view-model'],
  },

  // ─── Procurement Management — Setup & Sourcing (ERP) ────────────────────────
  [FEATURE_KEYS.PROCUREMENT_ACCOUNTING_CONFIG]: {
    key: FEATURE_KEYS.PROCUREMENT_ACCOUNTING_CONFIG,
    label: 'Procurement Accounting Config',
    url: '/procurement-management/procurement-accounting-config',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:settings-minimalistic-broken',
    keywords: ['procurement accounting', 'grir', 'ap account', 'vat', 'ait', 'ppv', 'tolerance'],
    actions: ['view', 'create', 'update', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.TERMS_AND_CONDITIONS]: {
    key: FEATURE_KEYS.TERMS_AND_CONDITIONS,
    label: 'Terms & Conditions',
    url: '/procurement-management/terms-and-conditions',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:document-text-broken',
    keywords: ['terms', 'conditions', 'template', 'contract', 'purchase clauses'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.RAISED_REQUISITIONS_FOR_PURCHASE]: {
    key: FEATURE_KEYS.RAISED_REQUISITIONS_FOR_PURCHASE,
    label: 'Raised Requisitions For Purchase',
    url: '/procurement-management/raised-requisitions-for-purchase',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:clipboard-list-broken',
    keywords: ['raised requisitions', 'raise for po', 'sourcing', 'procurement queue'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.REQUEST_FOR_QUOTATION]: {
    key: FEATURE_KEYS.REQUEST_FOR_QUOTATION,
    label: 'Request For Quotation (RFQ)',
    url: '/procurement-management/request-for-quotation',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:letter-opened-broken',
    keywords: ['rfq', 'request for quotation', 'capable vendors', 'sourcing'],
    actions: ['view', 'create', 'update', 'delete', 'publish', 'cancel', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.SUPPLIER_QUOTATION]: {
    key: FEATURE_KEYS.SUPPLIER_QUOTATION,
    label: 'Supplier Quotation',
    url: '/procurement-management/supplier-quotation',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:document-text-broken',
    keywords: ['supplier quotation', 'vendor bid', 'quote lines', 'pricing'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'cancel', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.COMPARATIVE_STATEMENT]: {
    key: FEATURE_KEYS.COMPARATIVE_STATEMENT,
    label: 'Comparative Statement',
    url: '/procurement-management/comparative-statement',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:scale-broken',
    keywords: ['comparative statement', 'cs', 'quote comparison', 'award', 'signatory'],
    actions: [
      'view',
      'create',
      'update',
      'submit',
      'approve',
      'reject',
      'cancel',
      'export',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.PURCHASE_ORDER]: {
    key: FEATURE_KEYS.PURCHASE_ORDER,
    label: 'Purchase Order',
    url: '/procurement-management/purchase-order',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:cart-large-2-broken',
    keywords: [
      'purchase order',
      'po',
      'direct purchase',
      'shop bill',
      'employee settlement',
      'adjustments',
    ],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'submit',
      'resubmit',
      'approve',
      'reject',
      'cancel',
      'export',
      'excel_export',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.PURCHASE_ORDER_LINE_ITEMS]: {
    key: FEATURE_KEYS.PURCHASE_ORDER_LINE_ITEMS,
    label: 'Purchase Order Line Items',
    url: '/procurement-management/purchase-order',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:checklist-minimalistic-broken',
    hidden: true,
    keywords: ['po line items', 'purchase order line'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.VENDOR_BILL]: {
    key: FEATURE_KEYS.VENDOR_BILL,
    label: 'Vendor Bill',
    url: '/procurement-management/vendor-bill',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:bill-list-broken',
    keywords: ['vendor bill', 'supplier bill', 'grni', 'three-way match', 'ap', 'accounts payable'],
    actions: [
      'view',
      'create',
      'update',
      'submit',
      'reject',
      'reverse',
      'hold',
      'audit-view',
      'audit-view-model',
    ],
  },
  [FEATURE_KEYS.VENDOR_ADJUSTMENT]: {
    key: FEATURE_KEYS.VENDOR_ADJUSTMENT,
    label: 'Vendor Adjustment',
    url: '/procurement-management/vendor-adjustment',
    category: 'Procurement Management',
    parentKey: 'procurement-management',
    icon: 'solar:scale-broken',
    keywords: ['vendor adjustment', 'advance adjustment', 'ap credit', 'vendor advance'],
    actions: [
      'view',
      'create',
      'submit',
      'approve',
      'reject',
      'cancel',
      'post',
      'reverse',
      'audit-view',
    ],
  },
  [FEATURE_KEYS.SALES_CONFIGURATION]: {
    key: FEATURE_KEYS.SALES_CONFIGURATION,
    label: 'Sales Configuration',
    url: '/sales-management/sales-configuration',
    category: 'Sales Management',
    parentKey: 'sales-management',
    icon: 'solar:settings-broken',
    keywords: ['sales configuration', 'ar account', 'sales journal', 'credit check', 'vat bin'],
    actions: ['view', 'update', 'audit-view-model'],
  },
  [FEATURE_KEYS.CUSTOMER_GROUPS]: {
    key: FEATURE_KEYS.CUSTOMER_GROUPS,
    label: 'Customer Groups',
    url: '/sales-management/customer-groups',
    category: 'Sales Management',
    parentKey: 'sales-management',
    icon: 'solar:users-group-rounded-broken',
    keywords: ['customer group', 'ar group', 'credit limit'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.PAYMENT_TERMS]: {
    key: FEATURE_KEYS.PAYMENT_TERMS,
    label: 'Payment Terms',
    url: '/sales-management/payment-terms',
    category: 'Sales Management',
    parentKey: 'sales-management',
    icon: 'solar:calendar-mark-broken',
    keywords: ['payment term', 'net 30', 'instalment', 'installment'],
    actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  },
  [FEATURE_KEYS.CUSTOMERS]: {
    key: FEATURE_KEYS.CUSTOMERS,
    label: 'Customers',
    url: '/sales-management/customers',
    category: 'Sales Management',
    parentKey: 'sales-management',
    icon: 'solar:users-group-two-rounded-broken',
    keywords: ['customer', 'credit hold', 'ar ledger', 'customer 360'],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'credit-hold',
      'audit-view',
      'audit-view-model',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
  },
  [FEATURE_KEYS.PRICE_LISTS]: {
    key: FEATURE_KEYS.PRICE_LISTS,
    label: 'Price Lists',
    url: '/sales-management/price-lists',
    category: 'Sales Management',
    parentKey: 'sales-management',
    icon: 'solar:tag-price-broken',
    keywords: ['price list', 'pricing', 'quantity break', 'discount'],
    actions: ['view', 'create', 'update', 'delete', 'submit', 'audit-view', 'audit-view-model'],
  },
});

// ─── Master Unified Registry ──────────────────────────────────────────────────
export const FEATURES_REGISTRY = {
  ...HRM_FEATURES,
  ...ERP_FEATURES,
};

/**
 * Retrieve metadata for a feature.
 * @param {string} featureKey
 * @returns {object|null}
 */
export function getFeature(featureKey) {
  return FEATURES_REGISTRY[featureKey] || null;
}

/**
 * Get required actions for a feature, falling back to a default set if unregistered.
 * @param {string} featureKey
 * @param {string[]} [defaultActions]
 * @returns {string[]}
 */
export function getFeatureActions(featureKey, defaultActions = ['view', 'create', 'update', 'delete']) {
  return FEATURES_REGISTRY[featureKey]?.actions || defaultActions;
}

/**
 * Translation map for UI action keys that differ from backend RBAC permission tokens.
 * Actions whose UI keys already match their backend permissions (e.g. 'view', 'create',
 * 'update', 'delete', 'export', 'excel_export', 'approve', 'reject', 'submit', 'cancel',
 * 'reverse', 'disburse', 'publish') require no translation and pass through directly.
 */
const UI_ACTION_TO_PERMISSION = {
  // Header Actions
  modelHistory: 'audit-view-model',
  model_history: 'audit-view-model',
  export_summary: 'export',
  exportSummary: 'export',

  // List Row Actions
  edit: 'update',
  history: 'audit-view',
  clone: 'create',

  // Details Workflow Actions
  mark_as_paid: 'mark-as-paid',
  markAsPaid: 'mark-as-paid',
};

const WORKFLOW_ACTIONS = new Set([
  'approve',
  'reject',
  'submit',
  'cancel',
  'reverse',
  'mark-as-paid',
  'mark_as_paid',
  'disburse',
  'publish',
]);

const BULK_FORMAT_ACTIONS = ['bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'];
const BULK_UI_ALIAS_TOKENS = new Set(['bulk_upload']);
const BULK_ALL_TOKENS = new Set(['bulk-upload', 'bulk_upload', ...BULK_FORMAT_ACTIONS]);

function extractPermissionFromAction(act) {
  if (!act) return null;
  if (typeof act === 'string') {
    return UI_ACTION_TO_PERMISSION[act] || act;
  }
  if (typeof act === 'object') {
    if (act.permission === null || act.permission === false) return null;
    const key = act.permission || act.key;
    return key ? (UI_ACTION_TO_PERMISSION[key] || key) : null;
  }
  return null;
}

function resolveBulkUploadPermissions(bulkUploadOpt) {
  if (!bulkUploadOpt) return [];
  if (typeof bulkUploadOpt === 'string') {
    return BULK_UI_ALIAS_TOKENS.has(bulkUploadOpt) ? BULK_FORMAT_ACTIONS : [bulkUploadOpt];
  }
  if (Array.isArray(bulkUploadOpt)) {
    return bulkUploadOpt.filter(Boolean);
  }
  if (typeof bulkUploadOpt === 'object') {
    if (Array.isArray(bulkUploadOpt.permissions)) {
      return bulkUploadOpt.permissions.filter(Boolean);
    }
    if (typeof bulkUploadOpt.permission === 'string' && bulkUploadOpt.permission) {
      return [bulkUploadOpt.permission];
    }
    return BULK_FORMAT_ACTIONS;
  }
  return BULK_FORMAT_ACTIONS;
}

function deriveListPermissions(overrides, rawActions) {
  if (Array.isArray(overrides.listPermissions)) {
    return Array.from(new Set(['view', ...overrides.listPermissions]));
  }

  const hasExplicitListConfig =
    Array.isArray(overrides.headerActions) ||
    Array.isArray(overrides.listActions) ||
    Array.isArray(overrides.extraPermissions) ||
    Boolean(overrides.bulkUpload);

  const permissions = new Set(['view']);
  let expandUiBulkAlias = false;

  const addAction = (act) => {
    const permission = extractPermissionFromAction(act);
    if (!permission) return;
    if (BULK_UI_ALIAS_TOKENS.has(permission)) {
      expandUiBulkAlias = true;
      return;
    }
    permissions.add(permission);
  };

  if (Array.isArray(overrides.headerActions)) overrides.headerActions.forEach(addAction);
  if (Array.isArray(overrides.listActions)) overrides.listActions.forEach(addAction);
  if (Array.isArray(overrides.extraPermissions)) overrides.extraPermissions.forEach(addAction);

  // Only derive bulk upload permissions when module.config.js explicitly opts in
  if (overrides.bulkUpload !== false) {
    if (overrides.bulkUpload) {
      resolveBulkUploadPermissions(overrides.bulkUpload).forEach((act) => permissions.add(act));
    } else if (expandUiBulkAlias) {
      BULK_FORMAT_ACTIONS.forEach((act) => permissions.add(act));
    }
  }

  // Fallback for minimal/legacy configs that omit headerActions, listActions, extraPermissions, and bulkUpload
  if (!hasExplicitListConfig) {
    if (Array.isArray(rawActions)) {
      rawActions
        .filter((a) => !WORKFLOW_ACTIONS.has(a) && !BULK_ALL_TOKENS.has(a))
        .forEach((a) => permissions.add(a));
    } else {
      ['create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export'].forEach((p) => permissions.add(p));
    }
  }

  return Array.from(permissions);
}

function deriveDetailsPermissions(overrides, rawActions) {
  if (Array.isArray(overrides.detailsPermissions)) {
    return Array.from(new Set(['view', ...overrides.detailsPermissions]));
  }

  const hasExplicitDetailsConfig =
    Array.isArray(overrides.detailsActions) ||
    Array.isArray(overrides.detailsExtraPermissions);

  const permissions = new Set(['view']);
  const addAction = (act) => {
    const permission = extractPermissionFromAction(act);
    if (!permission) return;
    permissions.add(permission);
  };

  if (hasExplicitDetailsConfig) {
    if (Array.isArray(overrides.detailsActions)) overrides.detailsActions.forEach(addAction);
    if (Array.isArray(overrides.detailsExtraPermissions)) overrides.detailsExtraPermissions.forEach(addAction);
  } else {
    if (Array.isArray(rawActions)) {
      const candidates = new Set([
        'view', 'update', 'delete', 'audit-view',
        'approve', 'reject', 'submit', 'cancel', 'reverse', 'mark-as-paid', 'disburse', 'publish',
      ]);
      rawActions.filter((a) => candidates.has(a)).forEach((a) => permissions.add(a));
    } else {
      ['update', 'delete', 'audit-view'].forEach((p) => permissions.add(p));
    }
  }

  return Array.from(permissions);
}

/**
 * Helper to construct a standardized, DRY module config descriptor
 * inheriting metadata directly from the central FEATURES_REGISTRY.
 *
 * @param {string|object} featureKeyOrObject - FEATURE_KEYS constant or feature object
 * @param {object} [overrides={}] - Module-specific overrides (modelName, apiBasePath, filterKeys, etc.)
 * @returns {object}
 */
export function defineModuleConfig(featureKeyOrObject, overrides = {}) {
  const featureKey = typeof featureKeyOrObject === 'string'
    ? featureKeyOrObject
    : featureKeyOrObject?.key;

  const feature = getFeature(featureKey) || (typeof featureKeyOrObject === 'object' ? featureKeyOrObject : {});

  if (!featureKey) {
    throw new Error('[defineModuleConfig] Invalid feature key provided.');
  }

  const rawActions = overrides.actions || feature.actions || ['view', 'create', 'update', 'delete'];
  const listPermissions = deriveListPermissions(overrides, rawActions);
  const detailsPermissions = deriveDetailsPermissions(overrides, rawActions);

  return {
    featureName: featureKey,
    featureKey,
    title: overrides.title || feature.label || featureKey,
    subName: overrides.subName || feature.category || '',
    basePath: overrides.basePath || feature.url || `/${featureKey}`,
    actions: rawActions,
    permissions: rawActions,
    listPermissions,
    detailsPermissions,
    queryKey: overrides.queryKey || feature.queryKey || featureKey,
    isHrm: overrides.isHrm ?? feature.isHrm ?? false,
    ...overrides,
  };
}

/**
 * Helper to construct a standardized, DRY tab config descriptor
 * for sub-modules, child collections, and embedded detail tabs.
 *
 * @param {string|object} featureKeyOrObject - FEATURE_KEYS constant or config descriptor object
 * @param {object} [overrides={}] - Tab-specific overrides (key, parentKey, headerActions, listActions, etc.)
 * @returns {object}
 */
export function defineTabConfig(featureKeyOrObject, overrides = {}) {
  const isKeyFirst = typeof featureKeyOrObject === 'string';
  const featureKey = isKeyFirst
    ? featureKeyOrObject
    : (featureKeyOrObject?.featureName || featureKeyOrObject?.feature || featureKeyOrObject?.key);

  const baseOverrides = isKeyFirst ? overrides : (featureKeyOrObject || {});
  const feature = featureKey ? getFeature(featureKey) : null;

  const key = baseOverrides.key || baseOverrides.tabKey || featureKey;
  if (!key) {
    throw new Error('[defineTabConfig] Tab key or valid featureKey is required.');
  }

  const modelName = baseOverrides.modelName || feature?.label || 'Record';
  const isHrm = baseOverrides.isHrm ?? (feature?.isHrm !== undefined ? feature.isHrm : true);
  const rawActions = baseOverrides.actions || feature?.actions || ['view', 'create', 'update', 'delete'];
  const listPermissions = deriveListPermissions(baseOverrides, rawActions);

  return {
    key,
    tabKey: key,
    label: baseOverrides.label || feature?.label || modelName,
    icon: baseOverrides.icon || feature?.icon || 'solar:documents-broken',
    featureName: featureKey,
    feature: featureKey,
    isHrm,
    modelName,
    recordLabel: baseOverrides.recordLabel || 'name',
    parentKey: baseOverrides.parentKey || 'header_id',
    headerActions: baseOverrides.headerActions || ['create'],
    listActions: baseOverrides.listActions || ['edit', 'delete', 'history'],
    actions: rawActions,
    listPermissions,
    filterKeys: baseOverrides.filterKeys || [],
    requiresParentEdit: baseOverrides.requiresParentEdit ?? true,
    searchable: baseOverrides.searchable ?? true,
    searchPlaceholder: baseOverrides.searchPlaceholder || `Search ${modelName.toLowerCase()}...`,
    searchKeys: baseOverrides.searchKeys || [],
    defaultPageSize: baseOverrides.defaultPageSize || 20,
    pageSizeOptions: baseOverrides.pageSizeOptions || [10, 20, 50, 100],
    emptyText: baseOverrides.emptyText || `No ${modelName.toLowerCase()} found.`,
    rowKey: baseOverrides.rowKey || 'id',
    ...baseOverrides,
  };
}

/**
 * Helper to construct a standardized, DRY report hub configuration descriptor (Archetype C)
 * inheriting metadata directly from the central FEATURES_REGISTRY.
 *
 * @param {string|object} featureKeyOrObject - FEATURE_KEYS constant or feature object
 * @param {object} [overrides={}] - Module-specific overrides (apiBasePath, catalogueBlurb, guideId, etc.)
 * @returns {object}
 */
export function defineReportConfig(featureKeyOrObject, overrides = {}) {
  const featureKey = typeof featureKeyOrObject === 'string'
    ? featureKeyOrObject
    : featureKeyOrObject?.key;

  if (!featureKey) {
    throw new Error('[defineReportConfig] Invalid feature key provided.');
  }

  const feature = getFeature(featureKey) || (typeof featureKeyOrObject === 'object' ? featureKeyOrObject : {});
  const isHrm = overrides.isHrm ?? feature.isHrm ?? true;

  return {
    featureName: featureKey,
    featureKey,
    title: overrides.title || feature.label || 'Reports',
    subName: overrides.subName || feature.category || '',
    basePath: overrides.basePath || feature.url || `/${featureKey}`,
    apiBasePath: overrides.apiBasePath || '',
    guideId: overrides.guideId || featureKey,
    catalogueBlurb: overrides.catalogueBlurb || 'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook.',
    companyNameKey: overrides.companyNameKey || (isHrm ? 'name' : 'company_name'),
    actions: overrides.actions || feature.actions || ['view', 'export'],
    permissions: overrides.actions || feature.actions || ['view', 'export'],
    isHrm,
    ...overrides,
  };
}

export default FEATURES_REGISTRY;

