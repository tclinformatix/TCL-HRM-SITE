'use client';

import { useMemo } from 'react';
import { Badge, ProgressBar } from 'react-bootstrap';
import {
  IconifyIcon,
  StatusBadge,
  defineColumn,
  formatCurrency,
  makeCurrencyColumn,
  makeDateColumn,
  makeEntityLinkColumn,
} from '@/core';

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
  makeEntityLinkColumn({
    key: 'loan_type',
    label: 'Loan Type',
    underlineOnHover: true,
    getHref: resolveLoanUrl,
    getLabel: (loan) => loan?.loan_type || 'Loan',
    getSubText: (loan) =>
      loan?.total_installments && loan?.installment_amount
        ? `${loan.total_installments} × ${formatCurrency(loan.installment_amount)}`
        : undefined,
  }),
  makeDateColumn({
    key: 'loan_date',
    label: 'Loan Date',
  }),
  makeCurrencyColumn({
    key: 'loan_amount',
    label: 'Amount',
    weight: 'semibold',
  }),
  makeCurrencyColumn({
    key: 'recovered_amount',
    label: 'Repaid',
    tone: 'success',
    weight: 'normal',
  }),
  defineColumn({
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
  }),
  defineColumn({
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
  }),
  defineColumn({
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
  }),
];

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
