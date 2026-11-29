import { useMemo } from 'react';
import { formatCurrency, formatDate } from '@/core';

/**
 * Pure column builder for Loan Calculator Amortization Schedule table.
 */
export function buildScheduleColumns() {
  return [
    {
      key: 'installment_number',
      label: '#',
      headerClassName: 'text-center',
      className: 'text-center text-muted font-monospace',
      render: (value) => value,
    },
    {
      key: 'due_date',
      label: 'Due Date',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value) => formatDate(value, '—'),
    },
    {
      key: 'installment_amount',
      label: 'Installment',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end font-monospace fw-semibold',
      render: (value) => formatCurrency(value),
    },
    {
      key: 'principal_amount',
      label: 'Principal',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end font-monospace',
      render: (value) => formatCurrency(value),
    },
    {
      key: 'interest_amount',
      label: 'Interest',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end font-monospace text-warning',
      render: (value) => formatCurrency(value),
    },
    {
      key: 'balance_after',
      label: 'Balance',
      align: 'end',
      headerClassName: 'text-end',
      className: 'text-end font-monospace',
      render: (value) => formatCurrency(value),
    },
  ];
}

export function useScheduleTableConfig() {
  const columns = useMemo(() => buildScheduleColumns(), []);
  return { columns };
}

export default useScheduleTableConfig;
