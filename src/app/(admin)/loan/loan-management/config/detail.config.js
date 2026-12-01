import { formatCurrency, formatDateText } from '@/core';
import { LOAN_MANAGEMENT_CONFIG } from './module.config';
import { buildLoanDetailsSections } from '../hooks/useLoanDetailsConfig';
import RepaymentScheduleTab from '../tabs/repayment-schedule/RepaymentScheduleTab';
import EmployeeLoanHistoryTab from '../tabs/employee-loan-history/EmployeeLoanHistoryTab';
import AmortizationScheduleTab from '../tabs/amortization-schedule/AmortizationScheduleTab';

export const LOAN_MANAGEMENT_DETAILS_ACTIONS = LOAN_MANAGEMENT_CONFIG.detailsActions;

/**
 * Universal Details Page Configuration for Loan Management
 */
export const LOAN_MANAGEMENT_DETAIL_CONFIG = {
  guideId: 'loan-management/detail',
  statsGuideAnchor: 'loan-management/detail.stats',
  // Single Source of Truth for Details Actions
  actions: LOAN_MANAGEMENT_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) =>
    record?.employee_details?.employee_full_name || record?.employee_name || 'Loan Request',

  // Direct Subtitle resolver
  subtitle: (record) => {
    const empId = record?.employee_details?.employee_id || record?.employee;
    const amount = record?.loan_amount ? formatCurrency(record.loan_amount) : null;
    const parts = [empId ? `Employee ID: ${empId}` : null, amount ? `Amount: ${amount}` : null].filter(Boolean);
    return parts.length > 0 ? parts.join(' • ') : 'Loan Details';
  },

  status: (record) => record?.status_display || record?.status,

  // Declarative Summary Stats / KPI Tiles Strip
  stats: [
    {
      label: 'Loan Amount',
      icon: 'solar:card-send-broken',
      value: (r) => formatCurrency(r?.loan_amount),
      sub: (r) => `${r?.total_installments ?? 0} installments`,
      variant: 'primary',
    },
    {
      label: 'Recovered',
      icon: 'solar:card-recive-broken',
      value: (r) => formatCurrency(r?.total_paid),
      sub: (r) => {
        const paid = parseFloat(r?.total_paid);
        const amount = parseFloat(r?.loan_amount);
        if (!isNaN(paid) && !isNaN(amount) && amount > 0) {
          return `${((paid / amount) * 100).toFixed(1)}% repaid`;
        }
        return '0% repaid';
      },
      variant: 'success',
    },
    {
      label: 'Outstanding',
      icon: 'solar:wallet-money-broken',
      value: (r) => formatCurrency(r?.remaining_balance),
      sub: (r) => (parseFloat(r?.remaining_balance) > 0 ? 'still to recover' : 'fully repaid'),
      variant: (r) => (parseFloat(r?.remaining_balance) > 0 ? 'danger' : 'success'),
    },
    {
      label: 'Per Period',
      icon: 'solar:calendar-mark-broken',
      value: (r) => formatCurrency(r?.installment_amount),
      sub: (r) =>
        r?.repayment_start_date
          ? `from ${formatDateText(r.repayment_start_date)}`
          : 'no start date set',
      variant: 'info',
    },
  ],

  // Declarative Sections Grid schema
  sections: (record) => buildLoanDetailsSections(record),

  // ⭐️ Declarative Tab Registry
  tabKey: 'tab',
  defaultTab: 'schedule',
  tabs: [
    {
      key: 'schedule',
      label: 'Repayment Schedule',
      icon: 'solar:calendar-broken',
      badge: (record) => record?.total_installments,
      component: RepaymentScheduleTab,
    },
    {
      key: 'history',
      label: 'Employee Loan History',
      icon: 'solar:history-broken',
      component: EmployeeLoanHistoryTab,
    },
    {
      key: 'amortization',
      label: 'Amortization Schedule',
      icon: 'solar:chart-2-broken',
      visible: ({ record }) => Boolean(record?.id),
      component: AmortizationScheduleTab,
    },
  ],
};

export const detailConfig = LOAN_MANAGEMENT_DETAIL_CONFIG;
export default LOAN_MANAGEMENT_DETAIL_CONFIG;
