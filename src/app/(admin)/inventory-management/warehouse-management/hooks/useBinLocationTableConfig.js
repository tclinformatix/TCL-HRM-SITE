import { useMemo } from 'react';
import { defineColumn, makeStatusColumn } from '@/core';

export const useBinLocationTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'Code',
        width: 130,
        copyable: true,
        render: (_, record) => (
          <div
            className="text-wrap fw-semibold font-monospace text-secondary"
            style={{ whiteSpace: 'normal', minWidth: '100px' }}
          >
            {record.code || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Bin Location Name',
        underlineOnHover: true,
        width: 240,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark"
            style={{ whiteSpace: 'normal', minWidth: '200px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    []
  );

  return { columns };
};

export default useBinLocationTableConfig;
