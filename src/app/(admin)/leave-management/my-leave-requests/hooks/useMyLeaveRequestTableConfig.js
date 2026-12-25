import { useMemo } from 'react';
import {
  IconifyIcon,
  defineColumn,
  formatDateText,
  makeDateColumn,
  makeEntityLinkColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure column definition factory for My Leave Requests listing.
 */
export function buildMyLeaveRequestColumns({ basePath, companyId } = {}) {
  return [
    makeEntityLinkColumn({
      key: 'dates',
      label: 'Leave Period',
      basePath,
      companyId,
      getLabel: (row) => {
        const start = row?.leave_start_date ? formatDateText(row.leave_start_date) : '—';
        const end = row?.leave_end_date ? formatDateText(row.leave_end_date) : '—';
        return row?.leave_start_date === row?.leave_end_date ? start : `${start} — ${end}`;
      },
      getSubText: (row) => {
        const days = row?.leave_days ?? 0;
        return (
          <span className="d-flex align-items-center gap-1 mt-0.5 text-muted">
            <IconifyIcon icon="solar:clock-circle-broken" className="fs-12" />
            {days} {days === 1 ? 'Day' : 'Days'}
          </span>
        );
      },
    }),
    defineColumn({
      key: 'leave_policy',
      label: 'Leave Type',
      render: (_, row) => (
        <div className="d-flex align-items-center gap-2">
          <div
            className="avatar-sm rounded-circle d-flex align-items-center justify-content-center bg-primary-subtle text-primary flex-shrink-0"
            style={{ width: '32px', height: '32px' }}
          >
            <IconifyIcon icon="solar:calendar-date-broken" className="fs-18" />
          </div>
          <div className="fw-semibold text-body-emphasis">
            {row?.leave_policy?.leave_type || '—'}
          </div>
        </div>
      ),
    }),
    makeQuantityColumn({
      key: 'leave_days',
      label: 'Duration',
      align: 'center',
      decimals: 0,
      maxDecimals: 2,
      asBadge: true,
      badgeVariant: 'info',
      badgeSize: 'md',
      unit: (days) => (days === 1 ? 'day' : 'days'),
      getValue: (_, val) => val ?? 0,
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Applied On',
    }),
    makeStatusColumn(),
  ];
}

/**
 * Table configuration hook for My Leave Requests listing.
 * Follows the Action Inheritance Protocol: returns { columns } only.
 */
export function useMyLeaveRequestTableConfig({ basePath, companyId } = {}) {
  const columns = useMemo(
    () => buildMyLeaveRequestColumns({ basePath, companyId }),
    [basePath, companyId]
  );
  return { columns };
}

export default useMyLeaveRequestTableConfig;
