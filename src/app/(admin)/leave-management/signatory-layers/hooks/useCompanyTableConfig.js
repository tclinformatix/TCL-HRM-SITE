import { useMemo } from 'react';
import { defineColumn, makeBadgeColumn } from '@/core';

/**
 * Pure column definition factory for Companies Drill-Down Directory.
 */
export function buildCompanyColumns() {
  return [
    defineColumn({
      key: 'name',
      label: 'Company Name',
      render: (value, row) => (
        <span className="fw-semibold text-primary cursor-pointer">
          {row?.name || value || '—'}
        </span>
      ),
    }),
    makeBadgeColumn({
      key: 'short_name',
      label: 'Short Name',
      align: 'start',
      variant: 'secondary',
      badgeClassName: 'font-monospace',
      getValue: (row, value) => row?.short_name || value,
    }),
  ];
}

/**
 * Table columns for Step 1: Companies Drill-Down Directory
 * Adheres strictly to the Actions Inheritance Protocol: returns { columns } only.
 */
export const useCompanyTableConfig = () => {
  const columns = useMemo(() => buildCompanyColumns(), []);
  return { columns };
};

export default useCompanyTableConfig;
