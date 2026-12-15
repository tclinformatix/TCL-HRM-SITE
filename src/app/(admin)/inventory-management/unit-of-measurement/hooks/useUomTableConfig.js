import { useMemo } from 'react';
import { defineColumn, makeBadgeColumn } from '@/core';

export const useUomTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'UOM Name',
        underlineOnHover: true,
        width: 220,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      }),
      makeBadgeColumn({
        key: 'symbol',
        label: 'Symbol',
        align: 'start',
        width: 140,
        variant: 'secondary',
        badgeClassName: 'font-monospace',
      }),
    ],
    []
  );

  return { columns };
};

export default useUomTableConfig;
