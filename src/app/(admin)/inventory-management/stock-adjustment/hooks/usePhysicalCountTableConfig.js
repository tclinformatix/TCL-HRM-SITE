'use client';

import { useMemo } from 'react';
import { defineColumn, makeStatusColumn } from '@/core';

export const usePhysicalCountTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'count_no',
        label: 'Count No',
        underlineOnHover: true,
        width: 160,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '160px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 200,
        render: (value) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'count_date',
        label: 'Count Date',
        align: 'center',
        width: 120,
        render: (value) => (
          <div className="text-center text-dark font-monospace" style={{ minWidth: '110px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        width: 150,
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
};

export default usePhysicalCountTableConfig;
