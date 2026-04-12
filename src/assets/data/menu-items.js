export const MENU_ITEMS = [
  {
    key: 'menu',
    label: 'MENU',
    isTitle: true
  },
  {
    key: 'dashboards',
    label: 'Dashboards',
    icon: 'ri:dashboard-2-line',
    children: [{
      key: 'analytics',
      label: 'Analytics',
      url: '/dashboards/analytics',
      parentKey: 'dashboards'
    },
    {
      key: 'my-attendance-report',
      label: 'My Attendance Report',
      url: '/dashboards/my-attendance-report',
      parentKey: 'dashboards'
    },
    {
      key: 'hr-dashboard',
      label: 'HR Dashboard',
      url: '/dashboards/hr-dashboard',
      parentKey: 'dashboards'
    },
    ]
  }, {
    key: 'business-company',
    label: 'Business & Company',
    icon: 'ri:briefcase-2-line',
    children: [{
      key: 'industry',
      label: 'Industry',
      url: '/business-company/industry',
      parentKey: 'business-company'
    }, {
      key: 'company-group',
      label: 'Company Group',
      url: '/business-company/company-group',
      parentKey: 'business-company'
    }, {
      key: 'company',
      label: 'Company',
      url: '/business-company/company',
      parentKey: 'business-company'
    }, {
      key: 'company-location',
      label: 'Company Location',
      url: '/business-company/company-location',
      parentKey: 'business-company'
    }, {
      key: 'company-department-type',
      label: 'Company Department Type',
      url: '/business-company/company-department-type',
      parentKey: 'business-company'
    }, {
      key: 'company-department',
      label: 'Company Department',
      url: '/business-company/company-department',
      parentKey: 'business-company'
    }, {
      key: 'designation',
      label: 'Designation',
      url: '/business-company/designation',
      parentKey: 'business-company'
    }, {
      key: 'employee-id-settings',
      label: 'Employee Id Settings',
      url: '/business-company/employee-id-settings',
      parentKey: 'business-company'
    }, {
      key: 'company-relationship',
      label: 'Company Relationship',
      url: '/business-company/company-relationship',
      parentKey: 'business-company'
    }]
  }, {
    key: 'core-hr',
    label: 'Core HR',
    icon: 'ri:building-4-line',
    children: [{
      key: 'generate-documents',
      label: 'Generate Documents',
      url: '/core-hr/generate-documents',
      parentKey: 'core-hr'
    }]
  }, {
    key: 'employees',
    label: 'Employees',
    icon: 'ri:team-line',
    children: [{
      key: 'employee-list',
      label: 'Employee List',
      url: '/employees/employee-list',
      parentKey: 'employees'
    }, {
      key: 'add-employee',
      label: 'Add Employee',
      url: '/employees/add-employee',
      parentKey: 'employees'
    }, {
      key: 'company-termination',
      label: 'Company Termination',
      url: '/employees/company-termination',
      parentKey: 'employees'
    }, {
      key: 'employee-resignation',
      label: 'My Resignation Requests',
      url: '/employees/employee-resignation',
      parentKey: 'employees'
    }, {
      key: 'termination-approval',
      label: 'Termination Approval',
      url: '/employees/termination-approval',
      parentKey: 'employees'
    }, {
      key: 'termination-signatory',
      label: 'Termination Signatory',
      url: '/employees/termination-signatory',
      parentKey: 'employees'
    }, {
      key: 'employee-allowances',
      label: 'Employee Allowances',
      url: '/employees/employee-allowances',
      parentKey: 'employees'
    }, {
      key: 'employee-deductions',
      label: 'Employee Deductions',
      url: '/employees/employee-deductions',
      parentKey: 'employees'
    }, {
      key: 'employee-loan-request',
      label: 'Employee Loan Requests',
      url: '/employees/employee-loan-request',
      parentKey: 'employees'
    }, {
      key: 'employee-salary-advance-request',
      label: 'Employee Advance Requests',
      url: '/employees/employee-salary-advance-request',
      parentKey: 'employees'
    },
    {
      key: 'employee-salary-management',
      label: 'Employee Salary Management',
      url: '/employees/employee-salary-management',
      parentKey: 'employees'
    }, {
      key: 'employee-salary-structures',
      label: 'Employee Salary Structures',
      url: '/employees/employee-salary-structures',
      parentKey: 'employees'
    }, {
      key: 'employee-investment',
      label: 'Employee Investment',
      url: '/employees/employee-investment',
      parentKey: 'employees'
    }, {
      key: 'employee-hierarchy',
      label: 'Employee Hierarchy',
      url: '/employees/employee-hierarchy',
      parentKey: 'employees'
    }, {
      key: 'employee-working-location-transfer',
      label: 'Location Transfer Request',
      url: '/employees/employee-working-location-transfer',
      parentKey: 'employees'
    }, {
      key: 'employee-working-location-transfer-approval',
      label: 'Location Transfer Approval',
      url: '/employees/employee-working-location-transfer-approval',
      parentKey: 'employees'
    }, {
      key: 'employee-working-location-transfer-signatory',
      label: 'Location Transfer Signatory',
      url: '/employees/employee-working-location-transfer-signatory',
      parentKey: 'employees'
    }]
  }, {
    key: 'attendance',
    label: 'Attendance',
    icon: 'ri:survey-line',
    children: [{
      key: 'attendance-settings',
      label: 'Attendance Settings',
      url: '/attendance/attendance-settings',
      parentKey: 'attendance'
    }, {
      key: 'workshifts',
      label: 'Workshifts',
      url: '/attendance/workshifts',
      parentKey: 'attendance'
    }, {
      key: 'record-attendance',
      label: 'Attendance Records',
      url: '/attendance/record-attendance',
      parentKey: 'attendance'
    }, {
      key: 'manual-attendance',
      label: 'Manual Attendance',
      url: '/attendance/manual-attendance',
      parentKey: 'attendance'
    }, {
      key: 'attendance-regularization-request',
      label: 'Regularization Request',
      url: '/attendance/attendance-regularization-request',
      parentKey: 'attendance'
    }, {
      key: 'overtime-types',
      label: 'Overtime Types',
      url: '/attendance/overtime-types',
      parentKey: 'attendance'
    }, {
      key: 'overtime-records',
      label: 'Overtime Records',
      url: '/attendance/overtime-records',
      parentKey: 'attendance'
    }, {
      key: 'holiday',
      label: 'Holiday',
      url: '/attendance/holiday',
      parentKey: 'attendance'
    }, {
      key: 'employee-specific-holidays',
      label: 'Employee Specific Holidays',
      url: '/attendance/employee-specific-holidays',
      parentKey: 'attendance'
    }]
  }, {
    key: 'leave-management',
    label: 'Leave Management',
    icon: 'ri:calendar-check-line',
    children: [{
      key: 'leave-policy',
      label: 'Leave Policy',
      url: '/leave-management/leave-policy',
      parentKey: 'leave-management'
    }, {
      key: 'leave-approval',
      label: 'Leave Approval',
      url: '/leave-management/leave-approval',
      parentKey: 'leave-management'
    }, {
      key: 'leave-balance',
      label: 'Leave Balance',
      url: '/leave-management/leave-balance',
      parentKey: 'leave-management'
    }, {
      key: 'leave-reports',
      label: 'Leave Reports',
      url: '/leave-management/leave-reports',
      parentKey: 'leave-management'
    }, {
      key: 'signatory-layers',
      label: 'Signatory Layers',
      url: '/leave-management/signatory-layers',
      parentKey: 'leave-management'
    }, {
      key: 'hr-leave-requests',
      label: 'HR Leave Requests',
      url: '/leave-management/hr-leave-requests',
      parentKey: 'leave-management'
    }, {
      key: 'employee-leave',
      label: 'Employee Leave Request',
      url: '/leave-management/employee-leave',
      parentKey: 'leave-management'
    }, {
      key: 'encashment-signatory-layers',
      label: 'Encashment Signatory Layers',
      url: '/leave-management/encashment-signatory-layers',
      parentKey: 'leave-management'
    }, {
      key: 'employee-encashment',
      label: 'Employee Encashment',
      url: '/leave-management/employee-encashment',
      parentKey: 'leave-management'
    }, {
      key: 'encashment-approval',
      label: 'Encashment Approval',
      url: '/leave-management/encashment-approval',
      parentKey: 'leave-management'
    }, {
      key: 'hr-encashment',
      label: 'Encashment by HR',
      url: '/leave-management/hr-encashment',
      parentKey: 'leave-management'
    }]
  },
  {
    key: 'payroll',
    label: 'Payroll',
    icon: 'ri:bank-card-2-line',
    children: [{
      key: 'payroll-settings',
      label: 'Payroll Settings',
      url: '/payroll/payroll-settings',
      parentKey: 'payroll'
    }, {
      key: 'pay-period',
      label: 'Pay Period',
      url: '/payroll/pay-period',
      parentKey: 'payroll'
    }, {
      key: 'payroll-signatory',
      label: 'Payroll Signatory',
      url: '/payroll/payroll-signatory',
      parentKey: 'payroll'
    }, {
      key: 'payroll-run-management',
      label: 'Payroll Run',
      url: '/payroll/payroll-run-management',
      parentKey: 'payroll'
    }, {
      key: 'payroll-approval',
      label: 'Payroll Approval',
      url: '/payroll/payroll-approval',
      parentKey: 'payroll'
    }, {
      key: 'payroll-record-management',
      label: 'Payroll Record',
      url: '/payroll/payroll-record-management',
      parentKey: 'payroll'
    }, {
      key: 'tax-management',
      label: 'Tax Management',
      url: '/payroll/tax-management',
      parentKey: 'payroll'
    }, {
      key: 'tax-brackets',
      label: 'Tax Brackets',
      url: '/payroll/tax-brackets',
      parentKey: 'payroll'
    }]
  }, {
    key: 'salary',
    label: 'Salary',
    icon: 'ri:cash-line',
    children: [{
      key: 'salary-grades',
      label: 'Salary Grades',
      url: '/salary/salary-grades',
      parentKey: 'salary'
    }, {
      key: 'salary-structures',
      label: 'Salary Structures',
      url: '/salary/salary-structures',
      parentKey: 'salary'
    }, {
      key: 'salary-allowance-deduction',
      label: 'Allowance and Deduction',
      url: '/salary/salary-allowance-deduction',
      parentKey: 'salary'
    }, {
      key: 'salary-allowance-type',
      label: 'Salary Allowance Type',
      url: '/salary/salary-allowance-type',
      parentKey: 'salary'
    }, {
      key: 'salary-deduction-type',
      label: 'Salary Deduction Type',
      url: '/salary/salary-deduction-type',
      parentKey: 'salary'
    }, {
      key: 'salary-advance-management',
      label: 'Salary Advance Management',
      url: '/salary/salary-advance-management',
      parentKey: 'salary'
    }, {
      key: 'bonus-types',
      label: 'Bonus Types',
      url: '/salary/bonus-types',
      parentKey: 'salary'
    }, {
      key: 'bonus-records',
      label: 'Bonus Records',
      url: '/salary/bonus-records',
      parentKey: 'salary'
    }]
  }, {
    key: 'salary-appraisal',
    label: 'Salary Appraisal',
    icon: 'ri:increase-decrease-line',
    children: [{
      key: 'company-salary-appraisal-settings',
      label: 'Settings',
      url: '/salary-appraisal/company-salary-appraisal-settings',
      parentKey: 'salary-appraisal'
    }, {
      key: 'auto-created-appraisals',
      label: 'Auto Created Appraisals',
      url: '/salary-appraisal/auto-created-appraisals',
      parentKey: 'salary-appraisal'
    }, {
      key: 'employee-salary-increment-request',
      label: 'Increment Request',
      url: '/salary-appraisal/employee-salary-increment-request',
      parentKey: 'salary-appraisal'
    }, {
      key: 'salary-increment-signatory-layer',
      label: 'Signatory Layer',
      url: '/salary-appraisal/salary-increment-signatory-layer',
      parentKey: 'salary-appraisal'
    }, {
      key: 'salary-increment-approval',
      label: 'Approval',
      url: '/salary-appraisal/salary-increment-approval',
      parentKey: 'salary-appraisal'
    }, {
      key: 'hr-salary-appraisal',
      label: 'HR Salary Appraisal',
      url: '/salary-appraisal/hr-salary-appraisal',
      parentKey: 'salary-appraisal'
    }]
  }, {
    key: 'salary-advance',
    label: 'Salary Advance',
    icon: 'ri:hand-coin-line',
    children: [{
      key: 'salary-advance-settings',
      label: 'Settings',
      url: '/salary-advance/salary-advance-settings',
      parentKey: 'salary-advance'
    }, {
      key: 'salary-advance-signatory',
      label: 'Signatory Layers',
      url: '/salary-advance/salary-advance-signatory',
      parentKey: 'salary-advance'
    }, {
      key: 'salary-advance-approval',
      label: 'Approval',
      url: '/salary-advance/salary-advance-approval',
      parentKey: 'salary-advance'
    }, {
      key: 'salary-advance-management',
      label: 'Advance Management',
      url: '/salary-advance/salary-advance-management',
      parentKey: 'salary-advance'
    }
    ]
  },
  {
    key: 'investment',
    label: 'Investment',
    icon: 'ri:money-cny-box-line',
    children: [{
      key: 'investment-signatory',
      label: 'Investment Signatory',
      url: '/investment/investment-signatory',
      parentKey: 'investment'
    }, {
      key: 'investment-approval',
      label: 'Investment Approval',
      url: '/investment/investment-approval',
      parentKey: 'investment'
    }]
  }, {
    key: 'loan',
    label: 'Loan',
    icon: 'ri:shake-hands-line',
    children: [{
      key: 'loan-settings',
      label: 'Settings',
      url: '/loan/loan-settings',
      parentKey: 'loan'
    }, {
      key: 'loan-analytics',
      label: 'Loan Analytics',
      url: '/loan/loan-analytics',
      parentKey: 'loan'
    }, {
      key: 'loan-calculator',
      label: 'Loan Calculator',
      url: '/loan/loan-calculator',
      parentKey: 'loan'
    }, {
      key: 'loan-signatory',
      label: 'Loan Signatory',
      url: '/loan/loan-signatory',
      parentKey: 'loan'
    }, {
      key: 'loan-approval',
      label: 'Approval',
      url: '/loan/loan-approval',
      parentKey: 'loan'
    }, {
      key: 'loan-repayments',
      label: 'Loan Repayments',
      url: '/loan/loan-repayments',
      parentKey: 'loan'
    }, {
      key: 'loan-reports',
      label: 'Loan Reports',
      url: '/loan/loan-reports',
      parentKey: 'loan'
    }, {
      key: 'loan-types',
      label: 'Loan Types',
      url: '/loan/loan-types',
      parentKey: 'loan'
    }, {
      key: 'loan-management',
      label: 'Loan Management',
      url: '/loan/loan-management',
      parentKey: 'loan'
    }]
  },
  {
    key: 'ERP',
    label: 'ERP',
    isTitle: true
  },
  {
    key: 'accounting',
    label: 'Accounting',
    icon: 'ri-wallet-2-line',
    children: [
      {
        key: 'accounting-configuration',
        label: "Accounting Configuration",
        url: "/accounting/accounting-configuration",
        parentKey: "accounting"
      },
      {
        key: 'chart-of-accounts',
        label: 'Chart of Accounts',
        url: "/accounting/chart-of-accounts",
        parentKey: "accounting"
      },
      {
        key: 'voucher-type-management',
        label: "Voucher Type Management",
        url: "/accounting/voucher-type-management",
        parentKey: "accounting"
      },
      {
        key: 'voucher-management',
        label: "Voucher Management",
        url: "/accounting/voucher-management",
        parentKey: "accounting"
      },]
  },
  {
    key: 'project-management',
    label: 'Project Management',
    icon: 'ri-projector-2-line',
    children: [
      {
        key: 'project-types',
        label: "Project Types",
        url: "/project-management/project-types",
        parentKey: "project-management"
      },
      {
        key: 'project',
        label: "Project",
        url: "/project-management/project",
        parentKey: "project-management"
      },
      {
        key: 'boq-management',
        label: "BOQ Management",
        url: "/project-management/boq-management",
        parentKey: "project-management"
      },
      {
        key: 'boq-items',
        label: 'BOQ Items',
        url: "/project-management/boq-management/boq-items",
        parentKey: "project-management"
      },
      {
        key: 'budget-management',
        label: "Budget Management",
        url: "/project-management/budget-management",
        parentKey: "project-management"
      },
      {
        key: 'budget-items',
        label: 'Budget Items',
        url: "/project-management/budget-management/budget-items",
        parentKey: "project-management"
      }
    ]
  },
  {
    key: 'asset-management',
    label: 'Asset Management',
    icon: 'ri:archive-line',
    children: [
      {
        key: 'asset-category',
        label: "Asset Category",
        url: "/asset-management/asset-category",
        parentKey: "asset-management"
      }
    ]
  },
  {
    key: 'erp-signatory',
    label: 'ERP Signatory',
    icon: 'ri-pen-nib-line',
    children: [
      {
        key: 'erp-signatory-engine',
        label: "Engine",
        url: "/erp-signatory/erp-signatory-engine",
        parentKey: "erp-signatory"
      },
      {
        key: 'erp-signatory-layers',
        label: "Layers",
        url: "/erp-signatory/erp-signatory-layers",
        parentKey: "erp-signatory"
      }
    ]
  },
  {
    key: 'permissions',
    label: 'Permissions',
    icon: 'ri:lock-line',
    children: [{
      key: 'role-management',
      label: 'Role Management',
      url: '/permissions/role-management',
      parentKey: 'permissions'
    }, {
      key: 'employee-role-assign',
      label: 'Employee Role Assign',
      url: '/permissions/employee-role-assign',
      parentKey: 'permissions'
    }, {
      key: 'role-permissions',
      label: 'Role Permissions',
      url: '/permissions/role-permissions',
      parentKey: 'permissions'
    }, {
      key: 'employee-permissions',
      label: 'Employee Permissions',
      url: '/permissions/employee-permissions',
      parentKey: 'permissions'
    }]
  }, {
    key: 'settings',
    label: 'Settings',
    icon: 'ri:settings-4-line',
    url: '/settings'
  }];