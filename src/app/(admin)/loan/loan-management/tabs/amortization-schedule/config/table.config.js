'use client';

import { useMemo } from 'react';
import {
  defineColumn,
  formatCurrency,
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
} from '@/core';

export const buildAmortizationScheduleColumns = () => [
  defineColumn({
    key: 'installment_no',
    label: '#',
    width: 56,
    render: (val, _, ind) => (
      <span className="text-muted font-monospace">{val ?? ind + 1}</span>
    ),
  }),
  makeDateColumn({
    key: 'due_date',
    label: 'Due Date',
  }),
  makeCurrencyColumn({
    key: 'principal_component',
    label: 'Principal',
    weight: 'normal',
  }),
  makeCurrencyColumn({
    key: 'interest_component',
    label: 'Interest',
    tone: 'warning',
    weight: 'normal',
  }),
  makeCurrencyColumn({
    key: 'total_amount',
    label: 'Installment',
    weight: 'semibold',
  }),
  makeBadgeColumn({
    key: 'status',
    label: 'Status',
    align: 'start',
    width: 120,
    getValue: (row) =>
      row?.is_paid ? 'paid' : parseFloat(row?.paid_amount) > 0 ? 'part' : 'due',
    labelMap: { paid: 'Paid', part: 'Part paid', due: 'Due' },
    variantMap: { paid: 'success', part: 'info', due: 'warning' },
  }),
  defineColumn({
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
  }),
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
