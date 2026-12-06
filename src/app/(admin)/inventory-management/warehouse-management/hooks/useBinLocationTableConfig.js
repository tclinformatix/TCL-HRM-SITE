import { useMemo } from 'react';
import { StatusBadge } from '@/core';

export const useBinLocationTableConfig = () => {
  const columns = useMemo(
    () => [
      {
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
      },
      {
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
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (value) => <StatusBadge value={value ? 'Active' : 'Inactive'} />,
      },
    ],
    []
  );

  return { columns };
};

export default useBinLocationTableConfig;
