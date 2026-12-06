import { useMemo } from 'react';
import { AppBadge } from '@/core';

export const useUomTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'UOM Name',
        underlineOnHover: true,
        width: 220,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'symbol',
        label: 'Symbol',
        width: 140,
        render: (value) =>
          value ? (
            <AppBadge variant="secondary" size="sm" className="font-monospace">
              {value}
            </AppBadge>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  return { columns };
};

export default useUomTableConfig;
