import { useMemo } from 'react';
import { AppBadge, IconifyIcon, formatCurrency, formatDateText } from '@/core';

/**
 * Pure column builder for Loan Repayments listing table.
 */
export function buildLoanRepaymentColumns({ payPeriodMap = new Map() } = {}) {
  return [
    {
      key: 'employee_full_name',
      label: 'Employee & Loan',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <div className="d-flex align-items-center gap-2">
          <div
            className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: '32px', height: '32px' }}
          >
            <IconifyIcon icon="solar:user-broken" className="text-primary fs-16" />
          </div>
          <div className="min-w-0">
            <span className="text-body-emphasis fw-semibold fs-13 d-block text-truncate">
              {value || row?.employee_id}
            </span>
            <small className="text-muted fs-11 d-block text-truncate">
              {row?.employee_id}
              {row?.loan_type_name ? ` · ${row.loan_type_name}` : ''}
            </small>
          </div>
        </div>
      ),
    },
    {
      key: 'pay_period',
      label: 'Pay Period',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <span className="fw-medium text-body-emphasis fs-13">
          {row?.pay_period_name || (value != null ? payPeriodMap.get(String(value)) || '—' : '—')}
        </span>
      ),
    },
    {
      key: 'repayment_date',
      label: 'Repayment Date',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value) => (
        <span className="fw-medium text-body-emphasis fs-13">{formatDateText(value)}</span>
      ),
    },
    {
      key: 'amount_paid',
      label: 'Amount Paid',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end',
      render: (value) => (
        <span className="fw-semibold text-success font-monospace fs-13">
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'principal_amount',
      label: 'Total Loan',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end',
      render: (value) => (
        <span className="fw-medium text-body-emphasis font-monospace fs-13">
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: () => (
        <AppBadge variant="success" size="sm">
          <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
          Fully Paid
        </AppBadge>
      ),
    },
  ];
}

export function useLoanRepaymentTableConfig({ payPeriodMap, can = {}, onView } = {}) {
  const columns = useMemo(
    () => buildLoanRepaymentColumns({ payPeriodMap }),
    [payPeriodMap]
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: Boolean(can?.view),
        onClick: (row) => onView?.(row),
      },
    ],
    [can?.view, onView]
  );

  return { columns, actions };
}

export default useLoanRepaymentTableConfig;
