import React, { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
} from '@/core';

export function useCollectionRecordsTableConfig() {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        key: 'employee_name',
        showMeta: false,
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
        tone: 'danger',
        weight: 'bold',
      }),
    ],
    []
  );

  return { columns };
}

export default useCollectionRecordsTableConfig;
