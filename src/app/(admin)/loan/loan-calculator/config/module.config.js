import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Loan Calculator
 * Multi-tab calculator utility for installments, amortization schedules,
 * employee eligibility checks, and early settlement calculations.
 */
export const LOAN_CALCULATOR_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LOAN_CALCULATOR,
  {
    modelName: 'Loan Calculator',
    apiBasePath: '/api/service_payroll/calculator',
    guideId: 'loan-calculator',
    actions: ['view', 'calculate'],
  }
);

export default LOAN_CALCULATOR_CONFIG;
