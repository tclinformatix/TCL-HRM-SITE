import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure column definition factory for Employee Encashment Management (HR View).
 */
export function buildHREncashmentColumns({ basePath, companyId } = {}) {
  return [
    makeEmployeeColumn({
      basePath,
      companyId,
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
      getValue: (row, val) => Number(val || 0),
    }),
    makeCurrencyColumn({
      key: 'total_amount_encashed',
      label: 'Total Amount',
      getValue: (row, val) => val ?? 0,
    }),
    makeBadgeColumn({
      key: 'created_by_hr',
      label: 'Origin',
      getValue: (row, val) => Boolean(val),
      labelMap: { true: 'HR Initiated', false: 'Self Request' },
      variantMap: { true: 'warning', false: 'info' },
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Requested Date',
      align: 'center',
    }),
    makeStatusColumn({
      defaultValue: 'DRAFT',
      getValue: (row, val) => val || row?.status_display || 'DRAFT',
    }),
  ];
}

/**
 * Table configuration hook for Employee Encashment Management listing.
 * Adheres strictly to the Action Inheritance Protocol: returns { columns } only.
 */
export function useHREncashmentTableConfig({ basePath, companyId } = {}) {
  const columns = useMemo(
    () => buildHREncashmentColumns({ basePath, companyId }),
    [basePath, companyId]
  );
  return { columns };
}

export default useHREncashmentTableConfig;
