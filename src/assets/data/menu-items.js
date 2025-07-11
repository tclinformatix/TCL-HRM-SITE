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
    }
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
  },
  {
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
      key: 'company-resignation',
      label: 'Company Resignation',
      url: '/employees/company-resignation',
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
      key: 'holiday',
      label: 'Holiday',
      url: '/attendance/holiday',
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
      label: 'Employee Leave',
      url: '/leave-management/employee-leave',
      parentKey: 'leave-management'
    }
    ]
  },
  {
    key: 'inventory',
    label: 'Inventory',
    icon: 'ri:shopping-cart-line',
    children: [
      {
        key: 'store-management',
        label: 'Store Management',
        url: '/inventory/store-management',
        parentKey: 'inventory'
      },
      {
        key: 'category-management',
        label: 'Category Management',
        url: '/inventory/category-management',
        parentKey: 'inventory'
      },
      {
        key: 'item-management',
        label: 'Item Management',
        url: '/inventory/item-management',
        parentKey: 'inventory'
      },
      {
        key: 'item-request',
        label: 'Item Request',
        url: '/inventory/item-request',
        parentKey: 'inventory'
      }, {
        key: 'item-request-approval',
        label: 'Item Request Approval',
        url: '/inventory/item-request-approval',
        parentKey: 'inventory'
      },
      {
        key: 'item-assignment',
        label: 'Item Assignment',
        url: '/inventory/item-assignment',
        parentKey: 'inventory'
      },

    ]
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
      key: 'salary',
      label: 'Salary',
      parentKey: 'payroll',
      children: [{
        key: 'salary-grade',
        label: 'Grade',
        url: '/payroll/salary-grade',
        parentKey: 'salary'
      }, {
        key: 'salary-structure',
        label: 'Structure',
        url: '/payroll/salary-structure',
        parentKey: 'salary'
      }, {
        key: 'salary-allowance-deduction',
        label: 'Allowance and Deduction',
        url: '/payroll/salary-allowance-deduction',
        parentKey: 'salary'
      }]

    }, {
      key: 'allowance-type',
      label: 'Allowance Type',
      url: '/payroll/allowance-type',
      parentKey: 'payroll'
    }, {
      key: 'deduction-type',
      label: 'Deduction Type',
      url: '/payroll/deduction-type',
      parentKey: 'payroll'
    }]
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
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: 'ri:settings-4-line',
    url: '/settings'
  }];