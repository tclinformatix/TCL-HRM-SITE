import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Add Employee Onboarding Wizard
 */
export const ADD_EMPLOYEE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ADD_EMPLOYEE,
  {
    modelName: 'Employee',
    title: 'Add Employee',
    subName: 'Employee Management',
    apiBasePath: '/api/employee/employee',
    basePath: '/employees/add-employee',
    hasDetailsPage: false,
    requireCompany: false,
    actions: ['view', 'create'],
    guideId: 'add-employee',
  }
);

export default ADD_EMPLOYEE_CONFIG;
