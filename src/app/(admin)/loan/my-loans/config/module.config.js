import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: My Loans
 * Single source of truth for self-service loan applications, portfolio, and repayment schedules.
 */
export const MY_LOANS_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_LOANS, {
  modelName: 'My Loan',
  apiBasePath: '/api/service_payroll/loan/employee',
  filterKeys: ['loan_type', 'status'],
  search: {
    param: 'search',
    placeholder: 'Search your loan requests...',
  },
});

export default MY_LOANS_CONFIG;
