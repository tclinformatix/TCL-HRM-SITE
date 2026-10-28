import { useMemo } from 'react';
import { AppBadge } from '@/core';

/**
 * Pure column definition factory for Companies Drill-Down Directory.
 */
export function buildCompanyColumns() {
  return [
    {
      key: 'name',
      label: 'Company Name',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <span className="fw-semibold text-primary cursor-pointer">
          {row?.name || value || '—'}
        </span>
      ),
    },
    {
      key: 'short_name',
      label: 'Short Name',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const shortName = row?.short_name || value;
        if (!shortName) return <span className="text-muted">—</span>;
        return (
          <AppBadge variant="secondary" size="sm" className="font-monospace">
            {shortName}
          </AppBadge>
        );
      },
    },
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
