import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeEmployeeColumn,
  makeQuantityColumn,
} from '@/core';

/**
 * Pure column definition factory for Leave Balance listing table.
 */
export function buildLeaveBalanceColumns({ basePath } = {}) {
  return [
    makeEmployeeColumn({
      basePath,
    }),
    defineColumn({
      key: 'leave_policy',
      label: 'Leave Policy',
      render: (value, row) => {
        const policyName =
          row?.leave_policy?.leave_type ||
          (typeof value === 'object' ? value?.leave_type : value) ||
          '';
        return <span className="fw-medium text-body-emphasis fs-13">{policyName}</span>;
      },
    }),
    makeBadgeColumn({
      key: 'year',
      label: 'Year',
      variant: 'secondary',
      size: 'md',
      badgeClassName: 'font-monospace',
    }),
    makeQuantityColumn({
      key: 'leave_balance',
      label: 'Total Balance',
      align: 'center',
      decimals: 0,
      maxDecimals: 2,
      unit: 'd',
      getValue: (_, val) => val ?? 0,
    }),
    makeQuantityColumn({
      key: 'total_used_days',
      label: 'Used',
      align: 'center',
      decimals: 0,
      maxDecimals: 2,
      unit: 'd',
      weight: 'semibold',
      tone: 'danger',
      getValue: (_, val) => val ?? 0,
    }),
    makeQuantityColumn({
      key: 'carry_forward_balance',
      label: 'Carry Forward',
      align: 'center',
      decimals: 0,
      maxDecimals: 2,
      unit: 'd',
      weight: 'normal',
      tone: 'secondary',
      getValue: (_, val) => val ?? 0,
    }),
    makeQuantityColumn({
      key: 'pending_leave_days',
      label: 'Pending Leave',
      align: 'center',
      decimals: 0,
      maxDecimals: 2,
      unit: 'd',
      weight: 'semibold',
      tone: 'warning',
      getValue: (_, val) => val ?? 0,
    }),
    makeQuantityColumn({
      key: 'available_balance',
      label: 'Available Balance',
      align: 'center',
      decimals: 0,
      maxDecimals: 2,
      asBadge: true,
      badgeVariant: 'success',
      badgeSize: 'md',
      unit: 'Days',
      getValue: (_, val) => val ?? 0,
    }),
  ];
}

/**
 * Table configuration hook for Leave Balance listing.
 * Adheres strictly to the Actions Inheritance Protocol (returns { columns } only).
 */
export function useLeaveBalanceTableConfig({ basePath } = {}) {
  const columns = useMemo(() => buildLeaveBalanceColumns({ basePath }), [basePath]);
  return { columns };
}

export default useLeaveBalanceTableConfig;
