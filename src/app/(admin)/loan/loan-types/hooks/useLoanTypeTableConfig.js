import { useMemo } from 'react';
import {
  IconifyIcon,
  defineColumn,
  makeBadgeColumn,
  makeCodeColumn,
  makeEntityLinkColumn,
  makeStatusColumn,
  makeTextMetaColumn,
} from '@/core';
import { formatMaxLimit } from '../utils/loanTypeConstants';

/**
 * Pure column builder for Loan Types listing table.
 */
export function buildLoanTypeColumns({ basePath = '/loan/loan-types' } = {}) {
  return [
    makeCodeColumn({
      key: 'loan_code',
      label: 'Code',
      align: 'center',
      copyable: true,
    }),
    makeEntityLinkColumn({
      key: 'loan_name',
      label: 'Loan Name',
      basePath,
      underlineOnHover: true,
      getSubText: (row) => row?.company_details?.name,
    }),
    defineColumn({
      key: 'max_loan_amount',
      label: 'Max Limit',
      align: 'end',
      render: (_, row) => {
        const isPercentage = row?.max_loan_calculation_type === 'PERCENTAGE';
        return (
          <span className="fw-semibold text-body-emphasis fs-13 font-monospace">
            <IconifyIcon
              icon={isPercentage ? 'solar:pie-chart-2-broken' : 'solar:banknote-2-broken'}
              className="me-1 fs-13 align-middle text-muted"
            />
            {formatMaxLimit(row)}
          </span>
        );
      },
    }),
    makeTextMetaColumn({
      key: 'interest_rate',
      label: 'Interest',
      getPrimary: (row, value) => (value != null ? `${Number(value)}% / year` : '—'),
      getSecondary: (row) => row?.interest_method_display || row?.interest_method,
    }),
    defineColumn({
      key: 'max_repayment_period_months',
      label: 'Max Period',
      align: 'center',
      render: (value) => <span className="fs-13">{value ? `${value} months` : '—'}</span>,
    }),
    makeBadgeColumn({
      key: 'repayment_type',
      label: 'Repayment',
      align: 'start',
      variant: 'info',
      displayKey: 'repayment_type_display',
    }),
    makeBadgeColumn({
      key: 'allow_multiple',
      label: 'Multiple',
      getValue: (_, value) => Boolean(value),
      labelMap: { true: 'Allowed', false: 'Single' },
      variantMap: { true: 'primary', false: 'secondary' },
    }),
    makeStatusColumn({
      key: 'is_active',
      getValue: (_, value) => (value ? 'ACTIVE' : 'INACTIVE'),
    }),
  ];
}

export function useLoanTypeTableConfig({ basePath = '/loan/loan-types' } = {}) {
  const columns = useMemo(() => buildLoanTypeColumns({ basePath }), [basePath]);
  return { columns };
}

export default useLoanTypeTableConfig;
