import { useMemo } from 'react';
import { AppBadge } from '@/core';

/**
 * Pure column definition factory for Locations Drill-Down Directory.
 */
export function buildLocationColumns() {
  return [
    {
      key: 'name',
      label: 'Location Name',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <span className="fw-semibold text-primary cursor-pointer">
          {row?.name || value || '—'}
        </span>
      ),
    },
    {
      key: 'location_code',
      label: 'Location Code',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const code = row?.location_code || value;
        if (!code) return <span className="text-muted">—</span>;
        return (
          <AppBadge variant="secondary" size="sm" className="font-monospace">
            {code}
          </AppBadge>
        );
      },
    },
  ];
}

/**
 * Table columns for Step 2: Locations Drill-Down Directory
 * Adheres strictly to the Actions Inheritance Protocol: returns { columns } only.
 */
export const useLocationTableConfig = () => {
  const columns = useMemo(() => buildLocationColumns(), []);
  return { columns };
};

export default useLocationTableConfig;
