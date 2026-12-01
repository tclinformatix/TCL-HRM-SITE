import { formatCurrency } from '@/core';
import { LOAN_TYPES_CONFIG } from './module.config';
import { formatMaxLimit } from '../utils/loanTypeConstants';

/**
 * Pure builder for Loan Type Details sections.
 * Exported for unit testing and declarative rendering via CrudDetailsPage.
 */
export function buildLoanTypeDetailsSections(details) {
  if (!details) return [];

  const isPercentage = details.max_loan_calculation_type === 'PERCENTAGE';
  const companyLabel = details.company_details?.name
    ? details.company_details.short_name
      ? `${details.company_details.name} (${details.company_details.short_name})`
      : details.company_details.name
    : undefined;

  return [
    {
      title: 'Loan Specifications',
      icon: 'solar:hand-money-broken',
      fields: [
        { label: 'Loan Name', value: details.loan_name },
        { label: 'Loan Code', value: details.loan_code, type: 'code' },
        {
          label: 'Maximum Limit Type',
          value:
            details.max_loan_calculation_type_display ||
            (isPercentage ? 'Percentage of Salary' : 'Fixed Amount'),
          type: 'badge',
          badgeBg: isPercentage ? 'primary' : 'info',
        },
        {
          label: 'Maximum Loan',
          value: isPercentage
            ? details.max_loan_percentage != null
              ? `${Number(details.max_loan_percentage)}% of salary`
              : undefined
            : details.max_loan_amount != null
              ? formatCurrency(details.max_loan_amount)
              : undefined,
          type: 'code',
        },
        { label: 'Company', value: companyLabel },
        {
          label: 'Status',
          value: details.is_active ? 'ACTIVE' : 'INACTIVE',
          type: 'status',
        },
      ],
    },
    {
      title: 'Repayment & Interest',
      icon: 'solar:calendar-broken',
      fields: [
        {
          label: 'Interest Rate',
          value:
            details.interest_rate != null
              ? `${Number(details.interest_rate)}% per year`
              : undefined,
        },
        {
          label: 'Interest Method',
          value: details.interest_method_display || details.interest_method,
        },
        {
          label: 'Max Repayment Period',
          value: details.max_repayment_period_months
            ? `${details.max_repayment_period_months} months`
            : undefined,
        },
        {
          label: 'Repayment Type',
          value: details.repayment_type_display || details.repayment_type,
          type: 'badge',
          badgeBg: 'info',
        },
        {
          label: 'Multiple Loans',
          value: details.allow_multiple ? 'Multiple Allowed' : 'One at a Time',
          type: 'badge',
          badgeBg: details.allow_multiple ? 'primary' : 'secondary',
        },
      ],
    },
    {
      title: 'Description',
      icon: 'solar:document-text-broken',
      hideIfEmpty: false,
      fields: [
        {
          label: 'Notes & Eligibility',
          value: details.description,
          type: 'textBlock',
          xl: 12,
          lg: 12,
          sm: 12,
          placeholder: 'No description provided for this loan type.',
        },
      ],
    },
  ];
}

export const LOAN_TYPES_DETAIL_CONFIG = {
  guideId: 'loan-types/detail',
  statsGuideAnchor: 'loan-types/detail.stats',
  actions: LOAN_TYPES_CONFIG.detailsActions,

  title: (record) => record?.loan_name || 'Loan Type',

  subtitle: (record) => {
    const parts = [
      record?.loan_code ? `Code: ${record.loan_code}` : null,
      record?.company_details?.name ? `Company: ${record.company_details.name}` : null,
    ].filter(Boolean);
    return parts.join(' • ');
  },

  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),

  stats: [
    {
      label: 'Maximum Limit',
      icon: 'solar:banknote-2-broken',
      value: (r) => formatMaxLimit(r),
      sub: (r) =>
        r?.max_loan_calculation_type_display ||
        (r?.max_loan_calculation_type === 'PERCENTAGE' ? 'Percentage of Salary' : 'Fixed Amount'),
      variant: 'primary',
    },
    {
      label: 'Interest Rate',
      icon: 'solar:chart-2-broken',
      value: (r) => (r?.interest_rate != null ? `${Number(r.interest_rate)}% / yr` : '—'),
      sub: (r) => r?.interest_method_display || r?.interest_method || '',
      variant: 'info',
    },
    {
      label: 'Max Repayment',
      icon: 'solar:calendar-broken',
      value: (r) =>
        r?.max_repayment_period_months ? `${r.max_repayment_period_months} Months` : '—',
      sub: (r) => r?.repayment_type_display || r?.repayment_type || '',
      variant: 'success',
    },
    {
      label: 'Multiple Policy',
      icon: 'solar:layers-minimalistic-broken',
      value: (r) => (r?.allow_multiple ? 'Multiple' : 'Single'),
      sub: (r) => (r?.allow_multiple ? 'Concurrent loans allowed' : 'One active loan at a time'),
      variant: (r) => (r?.allow_multiple ? 'primary' : 'secondary'),
    },
  ],

  sections: (record) => buildLoanTypeDetailsSections(record),
};

export default LOAN_TYPES_DETAIL_CONFIG;
