import React, { useMemo } from 'react';
import { formatDateText, formatCurrency } from '@/core';

export function useCollectionRecordsTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee',
        render: (val, record) => (
          <div>
            <span className="fw-semibold text-body d-block">
              {val || record?.employee_id_display || '—'}
            </span>
            {record?.employee_id_display && (
              <span className="fs-12 text-muted font-monospace">
                {record.employee_id_display}
              </span>
            )}
          </div>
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
          <span className="fw-bold text-danger font-monospace text-nowrap">
            {formatCurrency(val)}
          </span>
        ),
      },
    ],
    []
  );

  return { columns };
}

export default useCollectionRecordsTableConfig;
