import { useMemo } from 'react';
import { makeBadgeColumn, makeQuantityColumn } from '@/core';

export const useLeaveAvailabilityTableConfig = () => {
  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'leave_type',
        label: 'Leave Type',
        align: 'start',
        variant: 'primary',
        size: 'md',
        getValue: (_, val) => val || '—',
      }),
      makeQuantityColumn({
        key: 'total_days',
        label: 'Total',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        asBadge: true,
        badgeVariant: 'secondary',
        badgeSize: 'md',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'availed_days',
        label: 'Availed Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        weight: 'semibold',
        tone: 'danger',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'pending_days',
        label: 'Pending Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        weight: 'semibold',
        tone: 'warning',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'available_days',
        label: 'Available Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        asBadge: true,
        badgeVariant: 'success',
        badgeSize: 'md',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
        getValue: (_, val) => val ?? 0,
      }),
    ],
    []
  );

  return { columns };
};

export default useLeaveAvailabilityTableConfig;
