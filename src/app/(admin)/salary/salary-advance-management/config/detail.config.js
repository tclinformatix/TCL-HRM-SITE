import { formatCurrency } from '@/core';
import { isSinglePeriod } from '@/components/payroll/advance/recoveryPlan';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from './module.config';
import { buildSalaryAdvanceDetailsSections } from '../hooks/useSalaryAdvanceDetailsConfig';
import RecoveryScheduleTab from '../components/RecoveryScheduleTab';
import EmployeeAdvanceHistoryTab from '../components/EmployeeAdvanceHistoryTab';

export const SALARY_ADVANCE_DETAILS_ACTIONS = SALARY_ADVANCE_MANAGEMENT_CONFIG.detailsActions;

/**
 * Universal Details Page Configuration for Salary Advance Management.
 */
export const SALARY_ADVANCE_DETAIL_CONFIG = {
  guideId: 'salary-advance-management/detail',
  statsGuideAnchor: 'salary-advance-management/detail.stats',
  actions: SALARY_ADVANCE_DETAILS_ACTIONS,

  title: (record) =>
    record?.employee_details?.employee_full_name || record?.employee_name || 'Salary Advance',

  subtitle: (record) => {
    const empId = record?.employee_details?.employee_id || record?.employee;
    const amount =
      record?.advance_amount !== undefined && record?.advance_amount !== null
        ? formatCurrency(record.advance_amount)
        : null;
    const parts = [
      empId ? `Employee ID: ${empId}` : null,
      amount ? `Advance Amount: ${amount}` : null,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' • ') : 'Advance Details';
  },

  status: (record) => record?.status_display || record?.status,

  stats: [
    {
      label: 'Advance Amount',
      icon: 'solar:money-bag-broken',
      value: (r) => formatCurrency(r?.advance_amount),
      sub: (r) =>
        r?.disbursed_total !== undefined
          ? `Disbursed: ${formatCurrency(r.disbursed_total)}`
          : `Approved: ${r?.approved_at ? String(r.approved_at).split('T')[0] : '—'}`,
      variant: 'primary',
    },
    {
      label: 'Total Recovered',
      icon: 'solar:wallet-money-broken',
      value: (r) => formatCurrency(r?.total_recovered),
      sub: (r) =>
        r?.status === 'CONVERTED'
          ? `Paid as salary${r?.converted_amount ? ` (${formatCurrency(r.converted_amount)})` : ''}`
          : 'From payroll deductions',
      variant: 'success',
    },
    {
      label: 'Outstanding Balance',
      icon: 'solar:hand-money-broken',
      value: (r) => {
        const total = parseFloat(r?.advance_amount) || 0;
        const recovered = parseFloat(r?.total_recovered) || 0;
        const remaining =
          r?.remaining_balance !== undefined ? parseFloat(r.remaining_balance) : total - recovered;
        return formatCurrency(remaining);
      },
      sub: (r) => {
        if (r?.status === 'CONVERTED') return 'Settled via salary conversion';
        const total = parseFloat(r?.advance_amount) || 0;
        const recovered = parseFloat(r?.total_recovered) || 0;
        const remaining =
          r?.remaining_balance !== undefined ? parseFloat(r.remaining_balance) : total - recovered;
        return remaining <= 0 ? 'Fully settled' : 'Remaining to recover';
      },
      variant: (r) => {
        if (r?.status === 'CONVERTED') return 'success';
        const total = parseFloat(r?.advance_amount) || 0;
        const recovered = parseFloat(r?.total_recovered) || 0;
        const remaining =
          r?.remaining_balance !== undefined ? parseFloat(r.remaining_balance) : total - recovered;
        return remaining > 0 ? 'warning' : 'success';
      },
    },
    {
      label: 'Recovery Progress',
      icon: 'solar:chart-2-broken',
      value: (r) => {
        if (r?.status === 'CONVERTED') return '100.0%';
        const total = parseFloat(r?.advance_amount) || 0;
        const recovered = parseFloat(r?.total_recovered) || 0;
        return `${total > 0 ? ((recovered / total) * 100).toFixed(1) : '0'}%`;
      },
      sub: (r) => {
        if (r?.status === 'CONVERTED') return 'Nothing to recover';
        return isSinglePeriod(r)
          ? 'Repaid from one salary'
          : `${r?.recovery_installments || 1} installments total`;
      },
      variant: (r) => {
        if (r?.status === 'CONVERTED') return 'success';
        const total = parseFloat(r?.advance_amount) || 0;
        const recovered = parseFloat(r?.total_recovered) || 0;
        const pct = total > 0 ? (recovered / total) * 100 : 0;
        return pct >= 100 ? 'success' : 'info';
      },
    },
  ],

  sections: (record) => buildSalaryAdvanceDetailsSections(record),

  tabKey: 'tab',
  defaultTab: 'current',
  tabs: [
    {
      key: 'current',
      label: 'Recovery Schedule',
      icon: 'solar:calendar-broken',
      badge: (record) => record?.recovery_installments,
      component: RecoveryScheduleTab,
    },
    {
      key: 'past',
      label: 'Employee Advance History',
      icon: 'solar:history-broken',
      component: EmployeeAdvanceHistoryTab,
    },
  ],
};

export default SALARY_ADVANCE_DETAIL_CONFIG;
