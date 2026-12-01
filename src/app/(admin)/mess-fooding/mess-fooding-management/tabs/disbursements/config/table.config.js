import React, { useMemo } from 'react';
import { formatDateText, formatCurrency } from '@/core';

export function useDisbursementsTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'mess_fooding_location',
        label: 'Location',
        render: (val) => (
          <span className="fw-semibold text-body">
            {val || '—'}
          </span>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <span className="fw-medium text-body">
            {val || '—'}
          </span>
        ),
      },
      {
        key: 'date',
        label: 'Date',
        render: (val) => (
          <span className="text-body font-monospace text-nowrap">
            {formatDateText(val)}
          </span>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        align: 'end',
        render: (val) => (
          <span className="fw-bold text-success font-monospace text-nowrap">
            {formatCurrency(val)}
          </span>
        ),
      },
    ],
    []
  );

  return { columns };
}

export default useDisbursementsTableConfig;
