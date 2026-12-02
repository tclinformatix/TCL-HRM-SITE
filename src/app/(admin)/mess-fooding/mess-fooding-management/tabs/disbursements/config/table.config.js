import React, { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeDateColumn,
} from '@/core';

export function useDisbursementsTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'mess_fooding_location',
        label: 'Location',
        render: (val) => (
          <span className="fw-semibold text-body-emphasis">
            {val || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <span className="fw-medium text-body-emphasis">
            {val || '—'}
          </span>
        ),
      }),
      makeDateColumn({
        key: 'date',
        label: 'Date',
        tone: 'default',
      }),
      makeCurrencyColumn({
        key: 'amount',
        label: 'Amount',
        tone: 'success',
        weight: 'bold',
      }),
    ],
    []
  );

  return { columns };
}

export default useDisbursementsTableConfig;
