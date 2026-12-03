import { formatCurrency } from '@/core';
import { buildEarlyPayoutDetailsSections } from '@/components/payroll/advance/earlyPayoutShared';
import { MY_EARLY_PAYOUTS_CONFIG } from './module.config';

export const MY_EARLY_PAYOUT_DETAIL_CONFIG = {
  guideId: 'my-payroll-payment-collection/detail',
  actions: MY_EARLY_PAYOUTS_CONFIG.detailsActions,

  title: (record) =>
    record?.pay_period_name ? `${record.pay_period_name} Early Payout` : 'Early Payout Request',

  subtitle: (record) => {
    const runLabel =
      record?.payroll_run_name || (record?.payroll_run ? `Run #${record.payroll_run}` : null);
    const amount =
      record?.amount !== undefined && record?.amount !== null
        ? `Requested: ${formatCurrency(record.amount)}`
        : null;
    return [runLabel, amount].filter(Boolean).join(' • ') || 'Early Payout Details';
  },

  status: (record) => record?.status_display || record?.status,

  sections: (record) => buildEarlyPayoutDetailsSections(record),
};

export default MY_EARLY_PAYOUT_DETAIL_CONFIG;
