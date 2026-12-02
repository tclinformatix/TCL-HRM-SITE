import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  formatDateText,
  makeDateColumn,
  makeEntityLinkColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Sub-table column configuration for Leave Requests under a Leave Balance.
 */
export function useLeavesTakenTableConfig({ companyId } = {}) {
  const columns = useMemo(
    () => [
      makeEntityLinkColumn({
        key: 'leave_period',
        label: 'Leave Period',
        basePath: '/leave-management/employee-leave-management',
        companyId,
        getLabel: (row) =>
          row?.leave_start_date === row?.leave_end_date
            ? formatDateText(row?.leave_start_date)
            : `${formatDateText(row?.leave_start_date)} – ${formatDateText(row?.leave_end_date)}`,
      }),
      makeQuantityColumn({
        key: 'leave_days',
        label: 'Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        weight: 'normal',
        getValue: (_, val) => val ?? 0,
      }),
      makeQuantityColumn({
        key: 'days_in_year',
        label: 'Counted in Year',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        weight: 'semibold',
        getValue: (_, val) => val ?? 0,
      }),
      makeStatusColumn(),
      makeDateColumn({
        key: 'return_date',
        label: 'Return Date',
      }),
      defineColumn({
        key: 'replacement_employee',
        label: 'Replacement',
        render: (val) => val || '—',
      }),
      defineColumn({
        key: 'leave_reason',
        label: 'Reason',
        render: (val) => (
          <span
            style={{ maxWidth: '240px' }}
            className="d-inline-block text-truncate"
            title={val || ''}
          >
            {val || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'created_at',
        label: 'Applied On',
        render: (val, row) => (
          <span className="text-secondary fs-13 d-inline-flex align-items-center gap-2 font-monospace">
            <span>{formatDateText(val)}</span>
            {row?.created_by_hr && (
              <AppBadge variant="info" size="sm">
                By HR
              </AppBadge>
            )}
          </span>
        ),
      }),
    ],
    [companyId]
  );

  return { columns };
}

export default useLeavesTakenTableConfig;
