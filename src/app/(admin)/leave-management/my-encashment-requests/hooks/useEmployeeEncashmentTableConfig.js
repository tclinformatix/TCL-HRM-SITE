import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEntityLinkColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure column definition factory for My Encashment Requests listing.
 */
export function buildEmployeeEncashmentColumns({ basePath } = {}) {
  return [
    makeEntityLinkColumn({
      key: 'id',
      label: 'Request ID',
      basePath,
      getLabel: (row, val) => `#${val || row?.id}`,
    }),
    makeQuantityColumn({
      key: 'number_of_days_requested',
      label: 'Days Requested',
      align: 'center',
      decimals: 0,
      asBadge: true,
      badgeVariant: 'secondary',
      badgeSize: 'md',
      unit: (days) => (days === 1 ? 'Day' : 'Days'),
      getValue: (_, val) => Number(val || 0),
    }),
    makeCurrencyColumn({
      key: 'total_amount_encashed',
      label: 'Total Amount',
      getValue: (_, val) => val ?? 0,
    }),
    makeBadgeColumn({
      key: 'created_by_hr',
      label: 'Origin',
      getValue: (_, val) => Boolean(val),
      labelMap: { true: 'HR Initiated', false: 'Self Request' },
      variantMap: { true: 'warning', false: 'info' },
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Requested Date',
      align: 'center',
    }),
    makeStatusColumn({
      getValue: (row, val) => val || row?.status_display,
    }),
  ];
}

/**
 * Table configuration hook for My Encashment Requests listing.
 * Follows the Action Inheritance Protocol: returns { columns } only.
 */
export function useEmployeeEncashmentTableConfig({ basePath } = {}) {
  const columns = useMemo(
    () => buildEmployeeEncashmentColumns({ basePath }),
    [basePath]
  );

  return { columns };
}

export default useEmployeeEncashmentTableConfig;
