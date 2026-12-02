import { useMemo } from 'react';
import {
  StatusBadge,
  TableLink,
  defineColumn,
  makeDateColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure column definition factory for Leave Policy listing table.
 */
export function buildLeavePolicyColumns({ basePath } = {}) {
  return [
    defineColumn({
      key: 'leave_type',
      label: 'Leave Type',
      render: (value, row) => {
        const isPaid = row?.is_paid;
        const isSpecial = row?.is_special_leave;
        const isEarned = row?.include_earned_leave;

        return (
          <TableLink basePath={basePath} id={row?.id}>
            <div className="d-flex align-items-center flex-wrap gap-2 py-0.5">
              <span className="fw-semibold fs-13 text-body-emphasis">
                {value}
              </span>
              <div className="d-inline-flex align-items-center gap-1">
                <StatusBadge
                  value={isPaid}
                  status_display={isPaid ? 'Paid' : 'Unpaid'}
                  variant={isPaid ? 'success' : 'secondary'}
                />
                {isSpecial && (
                  <StatusBadge
                    value="special_leave"
                    status_display="Special Leave"
                    variant="warning"
                  />
                )}
                {isEarned && (
                  <StatusBadge
                    value="earned_leave"
                    status_display="Earned Leave"
                    variant="info"
                  />
                )}
              </div>
            </div>
          </TableLink>
        );
      },
    }),
    makeQuantityColumn({
      key: 'leave_days_per_year',
      label: 'Days / Year',
      align: 'start',
      decimals: 0,
      maxDecimals: 2,
      asBadge: true,
      badgeVariant: 'primary',
      badgeSize: 'md',
      unit: 'days',
      getValue: (_, val) => val ?? 0,
    }),
    makeStatusColumn({
      key: 'is_active',
      align: 'start',
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Created At',
    }),
  ];
}

/**
 * Table configuration hook for Leave Policy listing table.
 * Adheres to the Actions Inheritance Protocol by returning only { columns }.
 */
export function useLeavePolicyTableConfig({ basePath } = {}) {
  const columns = useMemo(() => buildLeavePolicyColumns({ basePath }), [basePath]);
  return { columns };
}

export default useLeavePolicyTableConfig;
