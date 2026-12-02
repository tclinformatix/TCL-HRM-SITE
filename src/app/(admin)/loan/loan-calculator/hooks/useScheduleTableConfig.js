import { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeDateColumn,
} from '@/core';

/**
 * Pure column builder for Loan Calculator Amortization Schedule table.
 */
export function buildScheduleColumns() {
  return [
    defineColumn({
      key: 'installment_number',
      label: '#',
      align: 'center',
      render: (value) => (
        <span className="text-muted font-monospace">{value}</span>
      ),
    }),
    makeDateColumn({
      key: 'due_date',
      label: 'Due Date',
    }),
    makeCurrencyColumn({
      key: 'installment_amount',
      label: 'Installment',
      weight: 'semibold',
    }),
    makeCurrencyColumn({
      key: 'principal_amount',
      label: 'Principal',
      weight: 'normal',
    }),
    makeCurrencyColumn({
      key: 'interest_amount',
      label: 'Interest',
      tone: 'warning',
      weight: 'normal',
    }),
    makeCurrencyColumn({
      key: 'balance_after',
      label: 'Balance',
      weight: 'normal',
    }),
  ];
}

export function useScheduleTableConfig() {
  const columns = useMemo(() => buildScheduleColumns(), []);
  return { columns };
}

export default useScheduleTableConfig;
