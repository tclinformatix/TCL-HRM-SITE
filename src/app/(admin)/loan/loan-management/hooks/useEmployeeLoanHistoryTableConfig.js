'use client';

import { useMemo } from 'react';
import { Badge, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import TableLink from '@/components/table/TableLink';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

export const resolveLoanUrlHelper = (loan, { companyId, getRowUrl } = {}) => {
  if (typeof getRowUrl === 'function') {
    return getRowUrl(loan?.id, loan);
  }
  const query = companyId ? `?company_id=${companyId}` : '';
  return `/loan/loan-management/${loan?.id}${query}`;
};

export const buildEmployeeLoanHistoryColumns = ({
  companyId,
  getRowUrl,
  resolveLoanUrl = (loan) => resolveLoanUrlHelper(loan, { companyId, getRowUrl }),
} = {}) => [
  {
    key: 'loan_type',
    label: 'Loan Type',
    underlineOnHover: true,
    render: (_, loan) => {
      const loanUrl = resolveLoanUrl(loan);
      const installmentsText = loan?.total_installments && loan?.installment_amount
        ? `${loan.total_installments} × ${formatCurrency(loan.installment_amount)}`
        : undefined;

      return (
        <TableLink
          href={loanUrl}
          subText={installmentsText}
        >
          {loan?.loan_type || 'Loan'}
        </TableLink>
      );
    },
  },
  {
    key: 'loan_date',
    label: 'Loan Date',
    render: (val) => formatDate(val, '—'),
  },
  {
    key: 'loan_amount',
    label: 'Amount',
    align: 'end',
    render: (val) => (
      <span className="font-monospace fw-semibold">
        {formatCurrency(val)}
      </span>
    ),
  },
  {
    key: 'recovered_amount',
    label: 'Repaid',
    align: 'end',
    render: (val) => (
      <span className="font-monospace text-success">
        {formatCurrency(val)}
      </span>
    ),
  },
  {
    key: 'remaining_balance',
    label: 'Outstanding',
    align: 'end',
    render: (_, loan) => {
      const outstanding = parseFloat(loan?.remaining_balance) || 0;
      return (
        <span
          className={`font-monospace ${
            outstanding > 0 ? 'text-danger fw-semibold' : 'text-muted'
          }`}
        >
          {formatCurrency(outstanding)}
        </span>
      );
    },
  },
  {
    key: 'progress',
    label: 'Progress',
    width: 150,
    render: (_, loan) => {
      const progress = Number(loan?.repaid_percentage) || 0;
      return (
        <div>
          <ProgressBar
            now={progress}
            style={{ height: '6px' }}
            variant={loan?.is_settled ? 'success' : 'info'}
          />
          <small className="text-muted">{progress.toFixed(0)}% repaid</small>
        </div>
      );
    },
  },
  {
    key: 'status',
    label: 'Status',
    width: 130,
    render: (_, loan) => {
      if (loan?.is_settled) {
        return (
          <Badge bg="success-subtle" className="text-success fw-semibold">
            <IconifyIcon icon="solar:check-circle-bold" className="me-1" />
            Cleared
          </Badge>
        );
      }
      return (
        <StatusBadge
          value={loan?.status}
          status_display={loan?.status_display}
        />
      );
    },
  },
];

/**
 * useEmployeeLoanHistoryTableConfig
 *
 * Dedicated table configuration hook for Employee Loan History table.
 * Standardizes columns, formatting, badges, and native TableLink row linking.
 *
 * @param {object} [options={}]
 * @param {string|number} [options.companyId]
 * @param {Function} [options.getRowUrl]
 */
export const useEmployeeLoanHistoryTableConfig = ({
  companyId,
  getRowUrl,
} = {}) => {
  const resolveLoanUrl = (loan) => resolveLoanUrlHelper(loan, { companyId, getRowUrl });

  const columns = useMemo(
    () => buildEmployeeLoanHistoryColumns({ companyId, getRowUrl, resolveLoanUrl }),
    [companyId, getRowUrl]
  );

  return {
    columns,
    resolveLoanUrl,
  };
};

export default useEmployeeLoanHistoryTableConfig;

