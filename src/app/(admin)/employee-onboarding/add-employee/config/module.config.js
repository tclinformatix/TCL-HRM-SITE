import { defineModuleConfig, FEATURE_KEYS } from '@/core'

/**
 * Module Configuration: Add Employee Onboarding Wizard
 */
export const ADD_EMPLOYEE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ADD_EMPLOYEE,
  {
    modelName: 'Employee',
    title: 'Add Employee',
    subName: 'Employee Onboarding',
    apiBasePath: '/api/employee/employee',
    basePath: '/employee-onboarding/add-employee',
    hasDetailsPage: false,
    requireCompany: false,
    actions: ['view', 'create', 'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'],
    guideId: 'add-employee',
  }
);

export default ADD_EMPLOYEE_CONFIG;
