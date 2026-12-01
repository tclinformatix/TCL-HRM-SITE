import { useMemo } from 'react';
import { AppBadge, IconifyIcon, StatusBadge, TableLink } from '@/core';
import { formatMaxLimit } from '../utils/loanTypeConstants';

/**
 * Pure column builder for Loan Types listing table.
 */
export function buildLoanTypeColumns({ basePath = '/loan/loan-types' } = {}) {
  return [
    {
      key: 'loan_code',
      label: 'Code',
      copyable: true,
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) =>
        value ? (
          <span className="badge bg-body-tertiary text-body-emphasis border font-monospace fs-12 px-2 py-1">
            {value}
          </span>
        ) : (
          <span className="text-muted fs-12 font-monospace">—</span>
        ),
    },
    {
      key: 'loan_name',
      label: 'Loan Name',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <TableLink basePath={basePath} id={row?.id} subText={row?.company_details?.name}>
          {value}
        </TableLink>
      ),
    },
    {
      key: 'max_loan_amount',
      label: 'Max Limit',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end',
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
    },
    {
      key: 'interest_rate',
      label: 'Interest',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <div className="d-flex flex-column">
          <span className="fw-semibold text-body-emphasis fs-13">
            {value != null ? `${Number(value)}% / year` : '—'}
          </span>
          <span className="text-muted fs-11">
            {row?.interest_method_display || row?.interest_method}
          </span>
        </div>
      ),
    },
    {
      key: 'max_repayment_period_months',
      label: 'Max Period',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => <span className="fs-13">{value ? `${value} months` : '—'}</span>,
    },
    {
      key: 'repayment_type',
      label: 'Repayment',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <AppBadge variant="info" size="sm">
          {row?.repayment_type_display || value}
        </AppBadge>
      ),
    },
    {
      key: 'allow_multiple',
      label: 'Multiple',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <AppBadge variant={value ? 'primary' : 'secondary'} size="sm">
          {value ? 'Allowed' : 'Single'}
        </AppBadge>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => <StatusBadge value={value ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];
}

export function useLoanTypeTableConfig({ basePath = '/loan/loan-types' } = {}) {
  const columns = useMemo(() => buildLoanTypeColumns({ basePath }), [basePath]);
  return { columns };
}

export default useLoanTypeTableConfig;
