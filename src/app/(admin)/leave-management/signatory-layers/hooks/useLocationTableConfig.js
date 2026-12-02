import { useMemo } from 'react';
import { defineColumn, makeBadgeColumn } from '@/core';

/**
 * Pure column definition factory for Locations Drill-Down Directory.
 */
export function buildLocationColumns() {
  return [
    defineColumn({
      key: 'name',
      label: 'Location Name',
      render: (value, row) => (
        <span className="fw-semibold text-primary cursor-pointer">
          {row?.name || value || '—'}
        </span>
      ),
    }),
    makeBadgeColumn({
      key: 'location_code',
      label: 'Location Code',
      align: 'start',
      variant: 'secondary',
      badgeClassName: 'font-monospace',
      getValue: (row, value) => row?.location_code || value,
    }),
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
