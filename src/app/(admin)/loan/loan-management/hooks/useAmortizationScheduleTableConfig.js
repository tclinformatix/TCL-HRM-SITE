'use client';

import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

export const buildAmortizationScheduleColumns = () => [
  {
    key: 'installment_no',
    label: '#',
    width: 56,
    render: (val, _, ind) => (
      <span className="text-muted font-monospace">{val ?? (ind + 1)}</span>
    ),
  },
  {
    key: 'due_date',
    label: 'Due Date',
    render: (val) => formatDate(val, '—'),
  },
  {
    key: 'principal_component',
    label: 'Principal',
    align: 'end',
    render: (val) => (
      <span className="font-monospace">{formatCurrency(val)}</span>
    ),
  },
  {
    key: 'interest_component',
    label: 'Interest',
    align: 'end',
    render: (val) => (
      <span className="font-monospace text-warning">{formatCurrency(val)}</span>
    ),
  },
  {
    key: 'total_amount',
    label: 'Installment',
    align: 'end',
    render: (val) => (
      <span className="font-monospace fw-semibold">{formatCurrency(val)}</span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    width: 120,
    render: (_, row) => {
      if (row?.is_paid) {
        return (
          <Badge bg="success-subtle" className="text-success fs-11">
            Paid
          </Badge>
        );
      }
      if (parseFloat(row?.paid_amount) > 0) {
        return (
          <Badge bg="info-subtle" className="text-info fs-11">
            Part paid
          </Badge>
        );
      }
      return (
        <Badge bg="warning-subtle" className="text-warning fs-11">
          Due
        </Badge>
      );
    },
  },
  {
    key: 'recovered_in',
    label: 'Recovered In',
    render: (_, row) => (
      <span className="text-muted">
        {row?.pay_period_name ||
          (parseFloat(row?.paid_amount) > 0
            ? `${formatCurrency(row?.paid_amount)} so far`
            : '—')}
      </span>
    ),
  },
];

export const buildAmortizationScheduleFooterCells = (
  totals = { principal: 0, interest: 0, total_payable: 0 }
) => [
  {
    content: 'Total',
    colSpan: 2,
    className: 'fw-semibold',
  },
  {
    content: formatCurrency(totals?.principal || 0),
    align: 'end',
    className: 'font-monospace fw-semibold',
  },
  {
    content: formatCurrency(totals?.interest || 0),
    align: 'end',
    className: 'font-monospace fw-semibold',
  },
  {
    content: formatCurrency(totals?.total_payable || 0),
    align: 'end',
    className: 'font-monospace fw-semibold',
  },
  {
    content: '',
    colSpan: 2,
  },
];

/**
 * useAmortizationScheduleTableConfig
 *
 * Dedicated table configuration hook for Loan Amortization Schedule breakdown.
 *
 * @param {object} [options={}]
 * @param {object} [options.totals]
 */
export const useAmortizationScheduleTableConfig = ({
  totals = { principal: 0, interest: 0, total_payable: 0 },
} = {}) => {
  const columns = useMemo(
    () => buildAmortizationScheduleColumns(),
    []
  );

  const footerCells = useMemo(
    () => buildAmortizationScheduleFooterCells(totals),
    [totals?.principal, totals?.interest, totals?.total_payable]
  );

  return {
    columns,
    footerCells,
  };
};

export default useAmortizationScheduleTableConfig;

