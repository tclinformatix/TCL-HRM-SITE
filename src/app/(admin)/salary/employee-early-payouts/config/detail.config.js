import { buildEarlyPayoutDetailsSections } from '@/components/payroll/advance/earlyPayoutShared';
import { EMPLOYEE_EARLY_PAYOUTS_CONFIG } from './module.config';

export const EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG = {
  guideId: 'employee-payroll-payment-collection-request/detail',
  actions: EMPLOYEE_EARLY_PAYOUTS_CONFIG.detailsActions,

  title: (record) =>
    record?.employee_name ||
    record?.employee_details?.employee_full_name ||
    'Early Payout Request',

  subtitle: (record) => {
    const empId = record?.employee_id || record?.employee_details?.employee_id || record?.employee;
    const runName =
      record?.payroll_run_name || (record?.payroll_run ? `Run #${record.payroll_run}` : null);
    return [empId, runName].filter(Boolean).join(' • ') || 'Early Payout Details';
  },

  status: (record) => record?.status_display || record?.status,

  sections: (record) => buildEarlyPayoutDetailsSections(record),
};

export default EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG;
