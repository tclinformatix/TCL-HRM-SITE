export const MENU_ITEMS = [
  {
    key: 'menu',
    label: 'MENU',
    isTitle: true,
  },
  {
    key: 'dashboards',
    label: 'Dashboards',
    icon: 'ri:dashboard-2-line',
    children: [
      {
        // The employee's own page. Keeps the `analytics` key and the
        // `/dashboards/analytics` URL it has always had -- that is the app's
        // root redirect target and everyone's bookmark, and `analytics` is a
        // public feature every employee already holds, so renaming either would
        // cost a migration for no gain. Only the label and the contents changed.
        key: 'analytics',
        label: 'Employee Workspace',
        url: '/dashboards/analytics',
        parentKey: 'dashboards',
      },
      // The analytics areas that used to be tabs inside one page.
      //
      // Each is now its own route with its own menu key, because the sidebar
      // resolves the active item from the PATHNAME alone (`getMenuItemFromURL`
      // in `helpers/Menu.js`): eight entries sharing `/dashboards/analytics`
      // with different `?tab=` values would all match the same path, and the
      // first one would light up whichever page you were actually on.
      //
      // These keys are new, so they are new Feature rows and have to be granted
      // before they appear. That is the trade this buys: a unique key per entry
      // means the parent expands, the right item highlights, and nothing in the
      // tree resolves by a key that two entries share.
      {
        key: 'hr-analytics',
        label: 'HR Analytics',
        url: '/dashboards/hr-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'payroll-analytics',
        label: 'Payroll Analytics',
        url: '/dashboards/payroll-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'project-analytics',
        label: 'Project Analytics',
        url: '/dashboards/project-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'finance-analytics',
        label: 'Finance & Accounting',
        url: '/dashboards/finance-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'procurement-analytics',
        label: 'Procurement Analytics',
        url: '/dashboards/procurement-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'sales-analytics',
        label: 'Sales Analytics',
        url: '/dashboards/sales-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'production-analytics',
        label: 'Production Analytics',
        url: '/dashboards/production-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'inventory-analytics',
        label: 'Inventory Analytics',
        url: '/dashboards/inventory-analytics',
        parentKey: 'dashboards',
      },
      {
        key: 'requisition-analytics',
        label: 'Requisition Analytics',
        url: '/dashboards/requisition-analytics',
        parentKey: 'dashboards',
      },
      {
        // Both of these are now redirects into the analytics workspace -- one
        // into its My Workspace tab, the other into HR Analytics. The entries
        // stay so their Feature rows survive (an HRM Feature can only be
        // created from this tree, so removing the entry would strand every
        // grant that references it) and so bookmarks keep resolving, but they
        // are hidden: two sidebar links that bounce to a third are clutter, and
        // the workspace's own tab strip is where the choice belongs now.
        key: 'my-attendance-report',
        label: 'My Attendance Report',
        url: '/dashboards/my-attendance-report',
        parentKey: 'dashboards',
        hideInMenu: true,
      },
      {
        // Superseded by `hr-analytics` above, which is a real route. This
        // entry stays hidden so its Feature row survives -- the manifest still
        // gates the HR tab's widgets on `hr-dashboard`, and every existing
        // grant references it.
        key: 'hr-dashboard',
        label: 'HR Dashboard',
        url: '/dashboards/hr-dashboard',
        parentKey: 'dashboards',
        hideInMenu: true,
      },
      {
        // Not a page: the Approval Center is a panel inside the analytics
        // workspace, shown on every tab. It needs a key all the same, because
        // Feature rows come from this tree alone -- `sources.local_registry()`
        // deliberately reports no features, so a decorator that guards a
        // feature nobody declared here is ungrantable and its panel stays dark
        // for everyone but superusers.
        key: 'approval-center',
        label: 'Approval Center',
        parentKey: 'dashboards',
        hideInMenu: true,
      },
      {
        key: 'approval-reports',
        label: 'Approval Reports',
        url: '/dashboards/approval-reports',
        parentKey: 'dashboards',
      },
    ],
  },
  {
    key: 'business-company',
    label: 'Business & Company',
    icon: 'ri:briefcase-2-line',
    children: [
      {
        key: 'industry',
        label: 'Industry',
        url: '/business-company/industry',
        parentKey: 'business-company',
      },
      {
        key: 'company-group',
        label: 'Company Group',
        url: '/business-company/company-group',
        parentKey: 'business-company',
      },
      {
        key: 'company',
        label: 'Company',
        url: '/business-company/company',
        parentKey: 'business-company',
      },
      {
        key: 'company-location',
        label: 'Company Location',
        url: '/business-company/company-location',
        parentKey: 'business-company',
      },
      {
        key: 'company-department-type',
        label: 'Company Department Type',
        url: '/business-company/company-department-type',
        parentKey: 'business-company',
      },
      {
        key: 'company-department',
        label: 'Company Department',
        url: '/business-company/company-department',
        parentKey: 'business-company',
      },
      {
        key: 'designation',
        label: 'Designation',
        url: '/business-company/designation',
        parentKey: 'business-company',
      },
      {
        key: 'employee-id-settings',
        label: 'Employee Id Settings',
        url: '/business-company/employee-id-settings',
        parentKey: 'business-company',
      },
      {
        key: 'company-relationship',
        label: 'Company Relationship',
        url: '/business-company/company-relationship',
        parentKey: 'business-company',
      },
    ],
  },
  {
    key: 'core-hr',
    label: 'Core HR',
    icon: 'ri:building-4-line',
    children: [
      {
        key: 'generate-documents',
        label: 'Generate Documents',
        url: '/core-hr/generate-documents',
        parentKey: 'core-hr',
      },
    ],
  },
  {
    key: 'employees',
    label: 'Employees',
    icon: 'ri:team-line',
    children: [
      {
        key: 'employee',
        label: 'Employee List',
        url: '/employees/employee-list',
        parentKey: 'employees',
      },
      {
        key: 'add-employee',
        label: 'Add Employee',
        url: '/employees/add-employee',
        parentKey: 'employees',
      },
      {
        key: 'employee-salary-structures',
        label: 'Employee Salary Structures',
        url: '/employees/employee-salary-structures',
        parentKey: 'employees',
      },
      {
        key: 'employee-hierarchy',
        label: 'Employee Hierarchy',
        url: '/employees/employee-hierarchy',
        parentKey: 'employees',
      },
      {
        key: 'employee-reports',
        label: 'Employee Reports',
        url: '/employees/employee-reports',
        parentKey: 'employees',
      },
      {
        key: 'employee-working-location-transfer-management',
        label: 'Employee Working Location Transfer Management',
        url: '/employees/employee-working-location-transfer-management',
        parentKey: 'employees',
      },
      {
        key: 'employee-working-location-transfer-request',
        label: 'My Working Location Transfer Requests',
        url: '/employees/working-location-transfer-requests',
        parentKey: 'employees',
      },
      {
        key: 'employee-allowances',
        label: 'Employee Benefits',
        url: '/employees/employee-benefits',
        parentKey: 'employees',
      },
      {
        key: 'employee-deductions',
        label: 'Employee Deductions',
        url: '/employees/employee-deductions',
        parentKey: 'employees',
      },
      {
        key: 'employee',
        label: 'Employee',
        parentKey: 'employees',
        hideInMenu: true,
      }
    ],
  },
  {
    key: 'attendance',
    label: 'Attendance',
    icon: 'ri:survey-line',
    children: [
      {
        key: 'attendance-settings',
        label: 'Attendance Settings',
        url: '/attendance/attendance-settings',
        parentKey: 'attendance',
      },
      {
        key: 'workshifts',
        label: 'Workshifts',
        url: '/attendance/workshifts',
        parentKey: 'attendance',
      },
      {
        key: 'record-attendance',
        label: 'Attendance Records',
        url: '/attendance/record-attendance',
        parentKey: 'attendance',
      },
      {
        key: 'manual-attendance',
        label: 'Manual Attendance',
        url: '/attendance/manual-attendance',
        parentKey: 'attendance',
      },
      {
        key: 'attendance-regularization',
        label: 'Employee Regularization',
        url: '/attendance/employee-regularization',
        parentKey: 'attendance',
      },
      {
        key: 'attendance-regularization-request',
        label: 'My Regularization Request',
        url: '/attendance/my-regularization-request',
        parentKey: 'attendance',
      },
      {
        key: 'overtime',
        label: 'Overtime',
        url: '/attendance/overtime',
        parentKey: 'attendance',
      },
      {
        key: 'overtime-type',
        label: 'Overtime Type',
        url: '/attendance/overtime?tab=overtime-type',
        parentKey: 'attendance',
        hideInMenu: true,
      },
      {
        key: 'overtime-record',
        label: 'Overtime Record',
        url: '/attendance/overtime?tab=overtime-record',
        parentKey: 'attendance',
        hideInMenu: true,
      },
      {
        key: 'holiday',
        label: 'Holiday',
        url: '/attendance/holiday',
        parentKey: 'attendance',
      },
      {
        key: 'company-holiday',
        label: 'Company Holiday',
        url: '/attendance/holiday?tab=company-holiday',
        parentKey: 'attendance',
        hideInMenu: true,
      },
      {
        key: 'employee-specific-holiday',
        label: 'Employee Specific Holiday',
        url: '/attendance/holiday?tab=employee-specific-holiday',
        parentKey: 'attendance',
        hideInMenu: true,
      },
      {
        key: 'attendance-reports',
        label: 'Attendance Reports',
        url: '/attendance/attendance-reports',
        parentKey: 'attendance',
      },
    ],
  },
  {
    key: 'leave-management',
    label: 'Leave Management',
    icon: 'ri:calendar-check-line',
    children: [
      {
        key: 'employee-leave-management',
        label: 'Employee Leave Management',
        url: '/leave-management/employee-leave-management',
        parentKey: 'leave-management',
      },
      {
        key: 'leave-policy',
        label: 'Leave Policy',
        url: '/leave-management/leave-policy',
        parentKey: 'leave-management',
      },

      {
        key: 'leave-balance',
        label: 'Leave Balance',
        url: '/leave-management/leave-balance',
        parentKey: 'leave-management',
      },

      {
        key: 'leave-signatory-layers',
        label: 'Signatory Layers',
        url: '/leave-management/signatory-layers',
        parentKey: 'leave-management',
      },
      {
        key: 'my-leave-requests',
        label: 'My Leave Requests',
        url: '/leave-management/my-leave-requests',
        parentKey: 'leave-management',
      },
      {
        key: 'employee-encashment',
        label: 'My Encashment Requests',
        url: '/leave-management/my-encashment-requests',
        parentKey: 'leave-management',
      },
      {
        key: 'hr-encashment',
        label: 'Employee Encashment Management',
        url: '/leave-management/employee-encashment',
        parentKey: 'leave-management',
      },

      {
        key: 'leave-reports',
        label: 'Leave Reports',
        url: '/leave-management/leave-reports',
        parentKey: 'leave-management',
      },
    ],
  },
  {
    key: 'offboarding',
    label: 'Employee Offboarding',
    icon: 'ri:user-unfollow-line',
    children: [
      {
        key: 'employee-resignation-management',
        label: 'Employee Resignation Management',
        url: '/offboarding/employee-resignation-management',
        parentKey: 'offboarding',
      },

      {
        key: 'employee-resignation-request',
        label: 'My Resignation Requests',
        url: '/offboarding/my-resignation-requests',
        parentKey: 'offboarding',
      },
      {
        key: 'company-resignation-policy-settings',
        label: 'Resignation Policy',
        url: '/offboarding/resignation-policy',
        parentKey: 'offboarding',
      },
      {
        key: 'company-termination-policy-settings',
        label: 'Termination Policy',
        url: '/offboarding/termination-policy',
        parentKey: 'offboarding',
      },
      {
        key: 'employee-termination-management',
        label: 'Employee Termination Management',
        url: '/offboarding/employee-termination-management',
        parentKey: 'offboarding',
      },
    ],
  },
  {
    key: 'mess-fooding',
    label: 'Mess Fooding',
    icon: 'ri:restaurant-2-line',
    children: [
      {
        key: 'mess-fooding-config',
        label: 'Mess Fooding Config',
        url: '/mess-fooding/mess-fooding-config',
        parentKey: 'mess-fooding',
      },
      {
        key: 'mess-fooding-management',
        label: 'Mess Fooding Management',
        url: '/mess-fooding/mess-fooding-management',
        parentKey: 'mess-fooding',
      },
    ],
  },
  {
    key: 'payroll',
    label: 'Payroll',
    icon: 'ri:bank-card-2-line',
    children: [
      {
        key: 'payroll-settings',
        label: 'Payroll Settings',
        url: '/payroll/payroll-settings',
        parentKey: 'payroll',
      },
      {
        key: 'pay-period',
        label: 'Pay Period',
        url: '/payroll/pay-period',
        parentKey: 'payroll',
      },
      {
        // Named sets of employees ("Operators", "Drivers") that the records sheet and the
        // disbursement tabs can filter by. A screen aid only; reports never read groups.
        key: 'payroll-group',
        label: 'Payroll Groups',
        url: '/payroll/payroll-groups',
        parentKey: 'payroll',
      },
      // {
      //   key: 'payroll-signatory',
      //   label: 'Payroll Signatory',
      //   url: '/payroll/payroll-signatory',
      //   parentKey: 'payroll',
      // },
      {
        key: 'payroll-run-management',
        label: 'Payroll Run',
        url: '/payroll/payroll-run-management',
        parentKey: 'payroll',
      },
      {
        // Where salaries are paid, part-paid and held. Its key is the permission
        // feature (view, mark-as-pay, hold, release-hold); run management's
        // mark-as-pay grant opens it too, as paying lived there before this page.
        key: 'payroll-disbursement',
        label: 'Payroll Disbursement',
        url: '/payroll/payroll-disbursement',
        parentKey: 'payroll',
      },
      // {
      //   key: 'payroll-approval',
      //   label: 'Payroll Approval',
      //   url: '/payroll/payroll-approval',
      //   parentKey: 'payroll',
      // },
      {
        key: 'payroll-record-management',
        label: 'Payroll Record',
        url: '/payroll/payroll-record-management',
        parentKey: 'payroll',
      },
      {
        key: 'bank-advice',
        label: 'Bank Advice',
        url: '/payroll/bank-advice',
        parentKey: 'payroll',
      },
      {
        // Reached from the Bank Advice page's Templates button, not from the
        // sidebar — but it still needs a key, because a page with no menu entry
        // has no feature the permission reconciler can grant.
        key: 'bank-advice-templates',
        label: 'Bank Advice Templates',
        url: '/payroll/bank-advice-templates',
        parentKey: 'payroll',
        hideInMenu: true,
      },
      {
        key: 'payroll-reports',
        label: 'Payroll Reports',
        url: '/payroll/payroll-reports',
        parentKey: 'payroll',
      },
      {
        key: 'tax-management',
        label: 'Tax Management',
        url: '/payroll/tax-management',
        parentKey: 'payroll',
      },
      {
        key: 'tax-brackets',
        label: 'Tax Brackets',
        url: '/payroll/tax-brackets',
        parentKey: 'payroll',
        hideInMenu: true,
      },
      {
        key: 'manual-tax',
        label: 'Manual Tax',
        url: '/payroll/manual-tax',
        parentKey: 'payroll',
        hideInMenu: true,
      },
      {
        key: 'tax-summary',
        label: 'Tax Summary',
        url: '/payroll/tax-summary',
        parentKey: 'payroll',
        hideInMenu: true,
      },
    ],
  },

  {
    key: 'salary',
    label: 'Salary',
    icon: 'ri:cash-line',
    children: [
      {
        key: 'salary-grade',
        label: 'Salary Grades',
        url: '/salary/salary-grades',
        parentKey: 'salary',
      },
      {
        key: 'salary-structures',
        label: 'Salary Structures',
        url: '/salary/salary-structures',
        parentKey: 'salary',
      },

      {
        key: 'salary-allowance-type',
        label: 'Salary Allowance Types',
        url: '/salary/salary-allowance-type',
        parentKey: 'salary',
      },
      {
        key: 'salary-deduction-type',
        label: 'Salary Deduction Types',
        url: '/salary/salary-deduction-type',
        parentKey: 'salary',
      },
      {
        key: 'bonus-types',
        label: 'Bonus Types',
        url: '/salary/bonus-types',
        parentKey: 'salary',
      },
      {
        key: 'bonus-records',
        label: 'Bonus Records',
        url: '/salary/bonus-records',
        parentKey: 'salary',
      },
    ],
  },
  {
    key: 'salary-appraisal',
    label: 'Promotion and Appraisal',
    icon: 'ri:increase-decrease-line',
    children: [
      {
        key: 'company-salary-appraisal-settings',
        label: 'Salary Appraisal Settings',
        url: '/salary-appraisal/company-salary-appraisal-settings',
        parentKey: 'salary-appraisal',
      },
      // The following modules will be recreated from scratch following Enterprise Architecture:
      // {
      //   key: 'auto-created-appraisals',
      //   label: 'Auto Created Appraisals',
      //   url: '/salary-appraisal/auto-created-appraisals',
      //   parentKey: 'salary-appraisal',
      // },
      {
        key: 'employee-salary-increment-request',
        label: 'My Salary Increment Requests',
        url: '/salary-appraisal/employee-salary-increment-request',
        parentKey: 'salary-appraisal',
      },
      // {
      //   key: 'salary-increment-signatory-layer',
      //   label: 'Signatory Layer',
      //   url: '/salary-appraisal/salary-increment-signatory-layer',
      //   parentKey: 'salary-appraisal',
      // },
      // {
      //   key: 'salary-increment-approval',
      //   label: 'Approval',
      //   url: '/salary-appraisal/salary-increment-approval',
      //   parentKey: 'salary-appraisal',
      // },
      {
        key: 'employee-salary-increment-management',
        label: 'Employee Salary Increment Management',
        url: '/salary-appraisal/employee-salary-increment-management',
        parentKey: 'salary-appraisal',
      },
      {
        key: 'hr-salary-appraisal',
        label: 'Employee Promotion and Appraisals',
        url: '/salary-appraisal/hr-salary-appraisal',
        parentKey: 'salary-appraisal',
      },
      {
        key: 'auto-created-appraisals',
        label: 'Automated Salary Appraisals',
        url: '/salary-appraisal/automated-salary-appraisal',
        parentKey: 'salary-appraisal',
      },
    ],
  },
  // {
  //   key: 'salary-advance',
  //   label: 'Salary Advance',
  //   icon: 'ri:hand-coin-line',
  //   children: [
  //     // {
  //     //   key: 'salary-advance-settings',
  //     //   label: 'Settings',
  //     //   url: '/salary-advance/salary-advance-settings',
  //     //   parentKey: 'salary-advance',
  //     // },
  //     // {
  //     //   key: 'salary-advance-signatory',
  //     //   label: 'Signatory Layers',
  //     //   url: '/salary-advance/salary-advance-signatory',
  //     //   parentKey: 'salary-advance',
  //     // },
  //     // {
  //     //   key: 'salary-advance-approval',
  //     //   label: 'Approval',
  //     //   url: '/salary-advance/salary-advance-approval',
  //     //   parentKey: 'salary-advance',
  //     // },
  //     {
  //       key: 'salary-advance-management',
  //       label: 'Advance Management',
  //       url: '/salary-advance/salary-advance-management',
  //       parentKey: 'salary-advance',
  //     },
  //   ],
  {
    key: 'investment-management',
    label: 'Investment Management',
    icon: 'ri:funds-line',
    children: [
      {
        key: 'employee-investment-management',
        label: 'Employee Investment Management',
        url: '/investment/employee-investment-management',
        parentKey: 'investment-management',
      },
      {
        key: 'employee-investment-request',
        label: 'My Investment Requests',
        url: '/investment/my-investment-requests',
        parentKey: 'investment-management',
      },
    ],
  },
  {
    key: 'loan',
    label: 'Loan',
    icon: 'ri:shake-hands-line',
    children: [
      {
        key: 'loan-management',
        label: 'Loan Management',
        url: '/loan/loan-management',
        parentKey: 'loan',
      },
      {
        key: 'loan-repayments',
        label: 'Loan Repayments',
        url: '/loan/loan-repayments',
        parentKey: 'loan',
      },
      {
        key: 'loan-types',
        label: 'Loan Types',
        url: '/loan/loan-types',
        parentKey: 'loan',
      },
      {
        key: 'loan-calculator',
        label: 'Loan Calculator',
        url: '/loan/loan-calculator',
        parentKey: 'loan',
      },
      {
        key: 'my-loans',
        label: 'My Loans',
        url: '/loan/my-loans',
        parentKey: 'loan',
      },
      {
        key: 'loan-reports',
        label: 'Loan Reports',
        url: '/loan/loan-reports',
        parentKey: 'loan',
      },
      {
        key: 'loan-settings',
        label: 'Loan Settings',
        url: '/loan/loan-settings',
        parentKey: 'loan',
      },
    ],
  },
  {
    key: 'salary-advance',
    label: 'Salary Advance',
    icon: 'ri:hand-coin-line',
    children: [
      {
        key: 'salary-advance-management',
        label: 'Advance Management',
        url: '/salary/salary-advance-management',
        parentKey: 'salary-advance',
      },
      {
        key: 'my-advances',
        label: 'My Advances',
        url: '/salary/my-advances',
        parentKey: 'salary-advance',
      },
      {
        key: 'salary-advance-reports',
        label: 'Advance Reports',
        url: '/salary/salary-advance-reports',
        parentKey: 'salary-advance',
      },
      {
        key: 'salary-advance-settings',
        label: 'Advance Settings',
        url: '/salary/salary-advance-settings',
        parentKey: 'salary-advance',
      },
      {
        key: 'payroll-payment-collection-settings',
        label: 'Early Payout Settings',
        url: '/salary/early-payout-settings',
        parentKey: 'salary-advance',
      },
      {
        key: 'my-payroll-payment-collection',
        label: 'My Early Payouts',
        url: '/salary/my-early-payouts',
        parentKey: 'salary-advance',
      },
      {
        key: 'employee-payroll-payment-collection-request',
        label: 'Employee Early Payouts',
        url: '/salary/employee-early-payouts',
        parentKey: 'salary-advance',
      },
      {
        key: 'emergency-advance-payout',
        label: 'Emergency Advance & Early Payouts',
        url: '/salary/emergency-advance-payouts',
        parentKey: 'salary-advance',
      },
    ],
  },
  {
    key: 'ERP',
    label: 'ERP',
    isTitle: true,
  },
  {
    key: 'accounting',
    label: 'Accounting',
    icon: 'ri-wallet-2-line',
    children: [
      {
        key: 'accounting-configuration',
        label: 'Accounting Configuration',
        url: '/accounting/accounting-configuration',
        parentKey: 'accounting',
      },
      {
        // `key` is the feature slug the page guards on, which is
        // `payroll-accounting` — not the last URL segment. The two differ here,
        // and the menu is matched on the key.
        key: 'payroll-accounting',
        label: 'Payroll Accounting',
        url: '/accounting/payroll-accounting-config',
        parentKey: 'accounting',
      },
      {
        key: 'chart-of-accounts',
        label: 'Chart of Accounts',
        url: '/accounting/chart-of-accounts',
        parentKey: 'accounting',
      },
      {
        key: 'voucher-type-management',
        label: 'Voucher Types',
        url: '/accounting/voucher-type-management',
        parentKey: 'accounting',
      },
      {
        key: 'voucher-management',
        label: 'Voucher Management',
        url: '/accounting/voucher-management',
        parentKey: 'accounting',
      },
      {
        key: 'payment-management',
        label: 'Payments',
        url: '/accounting/payment-management',
        parentKey: 'accounting',
      },
      {
        key: 'receipt-management',
        label: 'Receipts',
        url: '/accounting/receipt-management',
        parentKey: 'accounting',
      },
      {
        // The single reports hub. It replaced the former 'Financial Reports' (whose
        // account-movement drill-down is now an Interactive Explorer inside it) and
        // 'Payables Reports' (whose four tabs are now catalogue reports with real
        // PDF and Excel exports). `payables-reports` is gone as a feature slug.
        key: 'accounting-reports',
        label: 'Accounting Reports',
        url: '/accounting/accounting-reports',
        parentKey: 'accounting',
      },
      {
        key: 'bank-management',
        label: 'Bank Management',
        url: '/accounting/bank-management',
        parentKey: 'accounting',
      },
      {
        key: 'bank-accounts',
        label: 'Bank Accounts',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'cheque-management',
        label: 'Cheque Management',
        url: '/accounting/cheque-management',
        parentKey: 'accounting',
      },
      {
        key: 'bank-reconciliation',
        label: 'Bank Reconciliation',
        url: '/accounting/bank-reconciliation',
        parentKey: 'accounting',
      },
      {
        key: 'electronic-banking',
        label: 'Electronic Banking',
        url: '/accounting/electronic-banking',
        parentKey: 'accounting',
      },
      {
        key: 'cash-management',
        label: 'Cash Management',
        url: '/accounting/cash-management',
        parentKey: 'accounting',
      },
      {
        key: 'reconcile-entry',
        label: 'Reconcile Entry',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'bank-statements',
        label: 'Bank Statements',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'reconciliations',
        label: 'Reconciliations',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'pdc-register',
        label: 'PDC Register',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'cheque-book',
        label: 'Cheque Book',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'deposit-slip',
        label: 'Deposit Slip',
        parentKey: 'accounting',
        hideInMenu: true,
      },
      {
        key: 'print-templates',
        label: 'Print Templates',
        parentKey: 'accounting',
        hideInMenu: true,
      },
    ],
  },
  {
    key: 'project-management',
    label: 'Project Management',
    icon: 'ri-projector-2-line',
    children: [
      {
        key: 'work-type',
        label: 'Work Type',
        url: '/project-management/work-type',
        parentKey: 'project-management',
      },
      {
        key: 'work-breakdown',
        label: 'Work Breakdown',
        url: '/project-management/work-breakdown',
        parentKey: 'project-management',
      },
      {
        key: 'project-types',
        label: 'Project Types',
        url: '/project-management/project-types',
        parentKey: 'project-management',
      },
      {
        key: 'project',
        label: 'Projects',
        url: '/project-management/project',
        parentKey: 'project-management',
      },

      {
        key: 'project-works',
        label: 'Project Works',
        url: '/project-management/project-works',
        parentKey: 'project-management',
      },
      {
        key: 'project-signatory',
        label: 'Project Signatory',
        url: '/project-management/project-signatory',
        parentKey: 'project-management',
      },
      {
        key: 'boq-management',
        label: 'BOQ Management',
        url: '/project-management/boq-management',
        parentKey: 'project-management',
      },

      {
        key: 'boq-items',
        label: 'BOQ Items',
        url: '/project-management/boq-management/boq-items',
        parentKey: 'project-management',
      },
      {
        key: 'budget-management',
        label: 'Budget Management',
        url: '/project-management/budget-management',
        parentKey: 'project-management',
      },
      {
        key: 'budget-items',
        label: 'Budget Items',
        url: '/project-management/budget-management/budget-items',
        parentKey: 'project-management',
      },
      {
        // The analytical reporting hub. Two feature slugs, not one: the
        // operational registers (materials, procurement, progress, WBS) and the
        // financial statements (P&L, cost ledger, budget, WIP, margin) are
        // different disclosures, so finance can hold the second without every
        // site user getting it, and site staff can hold the first without
        // seeing margin. Both cards live in the same hub; the catalogue greys
        // out whichever the user cannot open.
        key: 'project-reports',
        label: 'Project Reports',
        url: '/project-management/project-reports',
        parentKey: 'project-management',
      },
      {
        key: 'project-financial-reports',
        label: 'Project Financial Reports',
        url: '/project-management/project-financial-reports',
        parentKey: 'project-management',
      },

    ],
  },
  {
    key: 'planning-forecasting',
    label: 'Planning & Forecasting',
    icon: 'ri-bar-chart-box-line',
    children: [
      {
        // slug: pf-dashboard
        key: 'pf-dashboard',
        label: 'Portfolio Cockpit',
        url: '/planning-forecasting/cockpit',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: planning-program (Projects Explorer lists ProgramProject-linked projects)
        key: 'planning-program',
        label: 'Projects',
        url: '/planning-forecasting/projects',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: planning-portfolio (Portfolios/Programs/Goals/BU/Categories/Templates)
        key: 'planning-portfolio',
        label: 'Portfolios & Programs',
        url: '/planning-forecasting/structure',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: planning-calendar
        key: 'planning-calendar',
        label: 'Calendars',
        url: '/planning-forecasting/calendars',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: pf-reports (Dashboards + Reports + AI)
        key: 'pf-reports',
        label: 'Dashboards & Reports',
        url: '/planning-forecasting/analytics',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: planning-wip (deep-links straight to the WIP tab of Construction & WIP)
        key: 'planning-wip',
        label: 'Work in Progress (WIP)',
        url: '/planning-forecasting/construction?tab=wip',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: resource-planning
        key: 'resource-planning',
        label: 'Resource Pool',
        url: '/planning-forecasting/resources',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: resource-team
        key: 'resource-team',
        label: 'Resource Team',
        url: '/planning-forecasting/resources?tab=teams',
        parentKey: 'planning-forecasting',
      },
      {
        key: 'resource-skill',
        label: 'Resource Skill',
        url: '/planning-forecasting/resources?tab=skills',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        // slug: resource-allocation
        key: 'resource-allocation',
        label: 'Resource Allocation',
        url: '/planning-forecasting/resources?tab=allocation',
        parentKey: 'planning-forecasting',
      },
      {
        // slug: resource-optimization
        key: 'resource-optimization',
        label: 'Resource Optimization',
        url: '/planning-forecasting/resources?tab=optimiser',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-overview',
        label: 'Project Overview',
        url: '/planning-forecasting/projects/:code?tab=overview',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-planning-profile',
        label: 'Project Planning Profile',
        url: '/planning-forecasting/projects/:code?tab=overview',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-strategic-alignment',
        label: 'Project Strategic Alignment',
        url: '/planning-forecasting/projects/:code?tab=overview',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-scope',
        label: 'Project Scope',
        url: '/planning-forecasting/projects/:code?tab=scope',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-budget',
        label: 'Project Budget',
        url: '/planning-forecasting/projects/:code?tab=budget',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-baseline',
        label: 'Project Baseline',
        url: '/planning-forecasting/projects/:code?tab=scope',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: "project-change-request",
        label: "Project Change Request",
        url: "/planning-forecasting/projects/:code/change-request",
        parentKey: "planning-forecasting",
        hideInMenu: true,
      },
      {
        key: 'project-schedule',
        label: 'Project Schedule',
        url: '/planning-forecasting/projects/:code?tab=schedule',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-forecast',
        label: 'Project Forecast',
        url: '/planning-forecasting/projects/:code?tab=forecast',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-risk',
        label: 'Project Risk',
        url: '/planning-forecasting/projects/:code?tab=risk',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-stakeholder',
        label: 'Project Stakeholder',
        url: '/planning-forecasting/projects/:code?tab=stakeholders',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-quality',
        label: 'Project Quality',
        url: '/planning-forecasting/projects/:code?tab=quality',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-construction',
        label: 'Project Construction',
        url: '/planning-forecasting/projects/:code?tab=construction',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'project-ai-insights',
        label: 'Project AI Insights',
        url: '/planning-forecasting/projects/:code?tab=ai',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'portfolio-hierarchy',
        label: 'Portfolio Hierarchy',
        url: '/inventory-management/portfolio-hierarchy',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'portfolio-goals',
        label: 'Portfolio Goals',
        url: '/planning-forecasting/structure?tab=goals',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'portfolio-business-units',
        label: 'Portfolio Business Units',
        url: '/planning-forecasting/structure?tab=business-units',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'portfolio-categories',
        label: 'Portfolio Categories',
        url: '/planning-forecasting/structure?tab=categories',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'portfolio-templates',
        label: 'Portfolio Templates',
        url: '/planning-forecasting/structure?tab=templates',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'construction-and-wip',
        label: 'Construction & WIP',
        url: '/planning-forecasting/construction',
        parentKey: 'planning-forecasting',
      },
      {
        key: 'construction-contract',
        label: 'Construction Contract',
        url: '/planning-forecasting/construction?tab=contracts',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'construction-measurement',
        label: 'Construction Measurement',
        url: '/planning-forecasting/construction?tab=measurements',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'construction-billing',
        label: 'Construction Billing',
        url: '/planning-forecasting/construction?tab=billing',
        parentKey: 'planning-forecasting',
      },
      {
        key: 'billing-ipc',
        label: 'Billing IPC',
        url: '/planning-forecasting/construction?tab=billing&sub_tab=ipc',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'billing-ra',
        label: 'Billing RA',
        url: '/planning-forecasting/construction?tab=billing&sub_tab=ra',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'billing-revrec',
        label: 'Billing RevRec',
        url: '/planning-forecasting/construction?tab=billing&sub_tab=revrec',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'construction-vouchers',
        label: 'Construction Vouchers',
        url: '/planning-forecasting/construction?tab=vo',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'construction-subcontracts',
        label: 'Subcontracts',
        url: '/planning-forecasting/construction?tab=subcontracts',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'subcontract-packages',
        label: 'Subcontract Packages',
        url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'subcontract-work-orders',
        label: 'Subcontract Work Orders',
        url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=work_orders',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'subcontract-material',
        label: 'Subcontract Material',
        url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=material',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'construction-site',
        label: 'Construction Site',
        url: '/planning-forecasting/construction?tab=site',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'site-daily-progress',
        label: 'Site Daily Progress',
        url: '/planning-forecasting/construction?tab=site&sub_tab=dpr',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'site-equipment',
        label: 'Site Equipment',
        url: '/planning-forecasting/construction?tab=site&sub_tab=equipment',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'site-reconciliation',
        label: 'Site Reconciliation',
        url: '/planning-forecasting/construction?tab=site&sub_tab=reconciliation',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'site-norm',
        label: 'Site Norm',
        url: '/planning-forecasting/construction?tab=site&sub_tab=norms',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'wip-relief',
        label: 'WIP Relief',
        url: '/planning-forecasting/construction?tab=wip&sub_tab=relief',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'wip-report',
        label: 'WIP Report',
        url: '/planning-forecasting/construction?tab=wip&sub_tab=report',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      },
      {
        key: 'wip-ledger',
        label: 'WIP Ledger',
        url: '/planning-forecasting/construction?tab=wip&sub_tab=ledger',
        parentKey: 'planning-forecasting',
        hideInMenu: true,
      }
    ],
  },
  {
    key: 'requisition-management',
    label: 'Requisition Management',
    icon: 'ri:clipboard-line',
    // forceTwoLines: true,
    children: [
      {
        key: 'requisition-list',
        label: 'Requisition List',
        url: '/requisition-management/requisition-list',
        parentKey: 'requisition-management',
      },
      {
        key: 'approved-requisitions',
        label: 'Approved Requisitions',
        url: '/requisition-management/approved-requisitions',
        parentKey: 'requisition-management',
      },
      {
        key: 'daily-site-requisitions',
        label: 'Daily Site Requisitions',
        url: '/requisition-management/daily-site-requisitions',
        parentKey: 'requisition-management',
      },
      {
        key: 'requisition-summarizer',
        label: 'Requisition Summarizer',
        url: '/requisition-management/requisition-summarizer',
        parentKey: 'requisition-management',
      },
      {
        key: 'requisition-reports',
        label: 'Requisition Reports',
        url: '/requisition-management/requisition-reports',
        parentKey: 'requisition-management',
      },
      {
        key: 'top-sheet',
        label: 'Top Sheet',
        url: '/requisition-management/top-sheet',
        parentKey: 'requisition-management',
        hideInMenu: true,
      },
    ],
  },
  {
    key: 'procurement-management',
    label: 'Procurement Management',
    icon: 'ri:file-list-3-line',
    children: [
      {
        key: 'procurement-accounting-config',
        label: 'Procurement Accounting Config',
        url: '/procurement-management/procurement-accounting-config',
        parentKey: 'procurement-management',
        forceTwoLines: false,
      },
      {
        key: 'terms-and-conditions',
        label: 'Terms & Conditions',
        url: '/procurement-management/terms-and-conditions',
        parentKey: 'procurement-management',
      },
      {
        key: 'raised-requisitions-for-purchase',
        label: 'Raised Requisitions For Purchase',
        url: '/procurement-management/raised-requisitions-for-purchase',
        parentKey: 'procurement-management',
      },
      {
        key: 'request-for-quotation',
        label: 'Request For Quotation (RFQ)',
        url: '/procurement-management/request-for-quotation',
        parentKey: 'procurement-management',
      },
      {
        key: 'supplier-quotation',
        label: 'Supplier Quotation',
        url: '/procurement-management/supplier-quotation',
        parentKey: 'procurement-management',
      },
      {
        key: 'comparative-statement',
        label: 'Comparative Statement',
        url: '/procurement-management/comparative-statement',
        parentKey: 'procurement-management',
      },
      {
        key: 'purchase-order',
        label: 'Purchase Order',
        url: '/procurement-management/purchase-order',
        parentKey: 'procurement-management',
      },
      {
        key: 'vendor-bill',
        label: 'Vendor Bills',
        url: '/procurement-management/vendor-bill',
        parentKey: 'procurement-management',
      },
      {
        key: 'vendor-adjustment',
        label: 'Vendor Adjustments',
        url: '/procurement-management/vendor-adjustment',
        parentKey: 'procurement-management',
      },
      {
        key: 'procurement-reports',
        label: 'Procurement Reports',
        url: '/procurement-management/procurement-reports',
        parentKey: 'procurement-management',
      },
    ],
  },
  {
    key: 'sales-management',
    label: 'Sales Management',
    icon: 'solar:cart-large-2-broken',
    children: [
      {
        key: 'sales-configuration',
        label: 'Sales Configuration',
        url: '/sales-management/sales-configuration',
        parentKey: 'sales-management',
      },
      {
        key: 'customer-groups',
        label: 'Customer Groups',
        url: '/sales-management/customer-groups',
        parentKey: 'sales-management',
      },
      {
        key: 'payment-terms',
        label: 'Payment Terms',
        url: '/sales-management/payment-terms',
        parentKey: 'sales-management',
      },
      {
        key: 'customers',
        label: 'Customers',
        url: '/sales-management/customers',
        parentKey: 'sales-management',
      },
      {
        key: 'price-lists',
        label: 'Price Lists',
        url: '/sales-management/price-lists',
        parentKey: 'sales-management',
      },
      {
        key: 'quotations',
        label: 'Quotations',
        url: '/sales-management/quotations',
        parentKey: 'sales-management',
      },
      {
        key: 'sales-orders',
        label: 'Sales Orders',
        url: '/sales-management/sales-orders',
        parentKey: 'sales-management',
      },
      {
        key: 'deliveries',
        label: 'Deliveries',
        url: '/sales-management/deliveries',
        parentKey: 'sales-management',
      },
      {
        key: 'sales-invoices',
        label: 'Sales Invoices',
        url: '/sales-management/sales-invoices',
        parentKey: 'sales-management',
      },
      {
        key: 'collections',
        label: 'Collections',
        url: '/sales-management/collections',
        parentKey: 'sales-management',
      },
      {
        key: 'receivables',
        label: 'Receivables',
        url: '/sales-management/receivables',
        parentKey: 'sales-management',
      },
      {
        key: 'revenue',
        label: 'Revenue',
        url: '/sales-management/revenue',
        parentKey: 'sales-management',
      },
      {
        key: 'sales-returns',
        label: 'Sales Returns',
        url: '/sales-management/sales-returns',
        parentKey: 'sales-management',
      },
      {
        key: 'credit-notes',
        label: 'Credit Notes',
        url: '/sales-management/credit-notes',
        parentKey: 'sales-management',
      },
      {
        key: 'debit-notes',
        label: 'Debit Notes',
        url: '/sales-management/debit-notes',
        parentKey: 'sales-management',
      },
      {
        key: 'write-offs',
        label: 'Write-offs',
        url: '/sales-management/write-offs',
        parentKey: 'sales-management',
      },
      {
        key: 'intercompany',
        label: 'Inter-company',
        url: '/sales-management/intercompany',
        parentKey: 'sales-management',
      },
      {
        key: 'sales-reports',
        label: 'Sales Reports',
        url: '/sales-management/sales-reports',
        parentKey: 'sales-management',
      },
    ],
  },
  {
    key: 'production-management',
    label: 'Production Management',
    icon: 'solar:buildings-3-broken',
    children: [
      {
        key: 'production-configuration',
        label: 'Production Configuration',
        url: '/production-management/production-configuration',
        parentKey: 'production-management',
      },
      {
        key: 'work-centers',
        label: 'Work Centers',
        url: '/production-management/work-centers',
        parentKey: 'production-management',
      },
      {
        key: 'routings',
        label: 'Routings',
        url: '/production-management/routings',
        parentKey: 'production-management',
      },
      {
        key: 'bom',
        label: 'Bills of Material',
        url: '/production-management/bom',
        parentKey: 'production-management',
      },
      {
        key: 'production-orders',
        label: 'Production Orders',
        url: '/production-management/production-orders',
        parentKey: 'production-management',
      },
      {
        key: 'production-execution',
        label: 'Production Execution',
        url: '/production-management/production-execution',
        parentKey: 'production-management',
      },
      {
        key: 'production-costing',
        label: 'Production Costing',
        url: '/production-management/production-costing',
        parentKey: 'production-management',
      },
      {
        key: 'production-overhead',
        label: 'Overhead True-up',
        url: '/production-management/overhead-true-up',
        parentKey: 'production-management',
      },
      {
        key: 'production-mrp',
        label: 'MRP',
        url: '/production-management/mrp',
        parentKey: 'production-management',
      },
      {
        key: 'production-reports',
        label: 'Production Reports',
        url: '/production-management/production-reports',
        parentKey: 'production-management',
      },
    ],
  },
  {
    key: 'vendor-management',
    label: 'Vendor Management',
    icon: 'solar:shop-2-broken',
    children: [
      {
        key: 'vendor-types',
        label: 'Vendor Types',
        url: '/vendor-management/vendor-types',
        parentKey: 'vendor-management',
      },
      {
        key: 'vendors',
        label: 'Vendors',
        url: '/vendor-management/vendors',
        parentKey: 'vendor-management',
      },
    ],
  },
  {
    key: 'inventory-management',
    label: 'Inventory Management',
    icon: 'ri:box-3-line',
    children: [
      {
        key: 'unit-of-measurement',
        label: 'Unit of Measurement',
        url: '/inventory-management/unit-of-measurement',
        parentKey: 'inventory-management',
      },
      {
        key: 'uom-conversion',
        label: 'UOM Conversion',
        url: '/inventory-management/uom-conversion',
        parentKey: 'inventory-management',
      },
      {
        key: 'item-category',
        label: 'Item Category',
        url: '/inventory-management/item-category',
        parentKey: 'inventory-management',
      },
      {
        key: 'item-sub-category',
        label: 'Item Sub Category',
        url: '/inventory-management/item-sub-category',
        parentKey: 'inventory-management',
      },
      {
        key: 'item',
        label: 'Item',
        url: '/inventory-management/item',
        parentKey: 'inventory-management',
      },
      {
        key: 'serial',
        label: 'Serial',
        url: '/inventory-management/serial',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'batch',
        label: 'Batch',
        url: '/inventory-management/batch',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'warehouse-management',
        label: 'Warehouse Management',
        url: '/inventory-management/warehouse-management',
        parentKey: 'inventory-management',
      },
      {
        key: 'manage-meterials-received',
        label: 'Manage Materials Received',
        url: '/inventory-management/manage-meterials-received',
        parentKey: 'inventory-management',
      },
      {
        key: 'qc-inspection',
        label: 'Quality Control Inspection',
        url: '/inventory-management/qc-inspection',
        parentKey: 'inventory-management',
      },
      {
        key: 'debit-note',
        label: 'Debit Note',
        url: '/inventory-management/debit-note',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'opening-stock',
        label: 'Opening Stock',
        url: '/inventory-management/opening-stock',
        parentKey: 'inventory-management',
      },
      {
        key: 'stock-management',
        label: 'Stock Management',
        url: '/inventory-management/stock-management',
        parentKey: 'inventory-management',
      },
      {
        key: 'stock-adjustment',
        label: 'Stock Adjustment',
        url: '/inventory-management/stock-adjustment',
        parentKey: 'inventory-management',
      },
      {
        key: 'material-issue',
        label: 'Material Issue',
        url: '/inventory-management/material-issue',
        parentKey: 'inventory-management',
      },
      {
        key: 'stock-transfer',
        label: 'Stock Transfer',
        url: '/inventory-management/stock-transfer',
        parentKey: 'inventory-management',
      },
      {
        key: 'physical-count',
        label: 'Physical Count',
        url: '/inventory-management/physical-count',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'adjustment-reason-accounts',
        label: 'Adjustment Reason Accounts',
        url: '/inventory-management/adjustment-reason-accounts',
        parentKey: 'inventory-management',
      },
      {
        key: 'warehouse-stock-balance',
        label: 'Warehouse Stock Balance',
        url: '/inventory-management/stock-management',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'inventory-stock-ledger',
        label: 'Inventory Stock Ledger',
        url: '/inventory-management/stock-management',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'stock-analytics',
        label: 'Stock Analytics',
        url: '/inventory-management/stock-management',
        parentKey: 'inventory-management',
        hideInMenu: true,
      },
      {
        key: 'inventory-reports',
        label: 'Inventory Reports',
        url: '/inventory-management/inventory-reports',
        parentKey: 'inventory-management',
      },
      {
        key: 'inventory-gl-reconciliation',
        label: 'GL Reconciliation',
        url: '/inventory-management/gl-reconciliation',
        parentKey: 'inventory-management',
      },

    ],
  },
  {
    key: 'asset-management',
    label: 'Asset Management',
    icon: 'ri:home-office-line',
    children: [
      {
        key: 'asset-category',
        label: 'Asset Category',
        url: '/asset-management/asset-category',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-sub-category',
        label: 'Asset Sub Category',
        url: '/asset-management/asset-sub-category',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-subcategory-signatory',
        label: 'Asset Sub Category Signatory',
        url: '/asset-management/asset-subcategory-signatory',
        parentKey: 'asset-management',
      },
      {
        key: 'asset',
        label: 'Assets',
        url: '/asset-management/asset',
        parentKey: 'asset-management',
      },
      {
        key: 'all-asset-requests',
        label: 'All Asset Requests',
        url: '/asset-management/all-asset-requests',
        parentKey: 'asset-management',
      },
      {
        key: 'my-asset-requests',
        label: 'My Asset Requests',
        url: '/asset-management/my-asset-requests',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-assignment',
        label: 'Asset Assignments',
        url: '/asset-management/asset-assignment',
        parentKey: 'asset-management',
      },
      {
        key: 'all-asset-return-requests',
        label: 'All Asset Return Requests',
        url: '/asset-management/all-asset-return-requests',
        parentKey: 'asset-management',
      },
      {
        key: 'my-asset-return-requests',
        label: 'My Asset Return Requests',
        url: '/asset-management/my-asset-return-requests',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-meter-reading',
        label: 'Asset Meter Reading',
        url: '/asset-management/asset-meter-reading',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-fuel-log',
        label: 'Asset Fuel Log',
        url: '/asset-management/asset-fuel-log',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-work-log',
        label: 'Asset Work Log',
        url: '/asset-management/asset-work-log',
        parentKey: 'asset-management',
      },
      {
        key: 'asset-maintenance-plan',
        label: 'Asset Maintenance Plan',
        url: '/asset-management/asset-maintenance-plan',
        parentKey: 'asset-management',
      },

    ],
  },
  {
    key: 'erp-signatory',
    label: 'ERP Signatory',
    icon: 'ri-pen-nib-line',
    children: [
      {
        key: 'erp-signatory-engine',
        label: 'Engine',
        url: '/erp-signatory/erp-signatory-engine',
        parentKey: 'erp-signatory',
      },
      // {
      //   key: 'erp-signatory-layers',
      //   label: 'Layers',
      //   url: '/erp-signatory/erp-signatory-layers',
      //   parentKey: 'erp-signatory',
      // },
    ],
  },
  {
    key: 'permissions',
    label: 'Permissions',
    icon: 'ri:lock-line',
    children: [
      {
        key: 'role-management',
        label: 'Role Management',
        url: '/permissions/role-management',
        parentKey: 'permissions',
      },
      {
        // Role assignment moved onto the employee detail page's Roles tab (and
        // bulk assign onto the employee list), so this route only redirects to
        // Employee Permissions. Hidden rather than removed: Feature rows come
        // from this tree alone, and `employee-role-assign:create` is what
        // guards `user-role/add-roles`, `remove-roles` and `bulk-assign` --
        // dropping the entry would orphan the feature and strand every grant
        // of it. A link that lands on the neighbouring menu item is clutter.
        key: 'employee-role-assign',
        label: 'Employee Role Assign',
        url: '/permissions/employee-role-assign',
        parentKey: 'permissions',
        hideInMenu: true,
      },
      {
        // Same story: the permission grid is the Permissions tab of a role's
        // detail page, reached from Role Management. `role-permissions` still
        // gates that grid, its data scope and grant-all / revoke-all, so the
        // entry stays for its Feature row and for old bookmarks.
        key: 'role-permissions',
        label: 'Role Permissions',
        url: '/permissions/role-permissions',
        parentKey: 'permissions',
        hideInMenu: true,
      },
      {
        key: 'employee-permissions',
        label: 'Employee Permissions',
        url: '/permissions/employee-permissions',
        parentKey: 'permissions',
      },
      {
        key: 'default-permissions',
        label: 'Default Permissions',
        url: '/permissions/default-permissions',
        parentKey: 'permissions',
      },
    ],
  },

  {
    key: 'settings',
    label: 'Settings',
    icon: 'ri:settings-4-line',
    url: '/settings',
  },
]
