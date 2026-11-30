import { useMemo } from 'react';
import { AppBadge, StatusBadge, TableLink, formatDateText, IconifyIcon } from '@/core';

/**
 * Pure column definition factory for My Leave Requests listing.
 */
export function buildMyLeaveRequestColumns({ basePath, companyId } = {}) {
  return [
    {
      key: 'dates',
      label: 'Leave Period',
      render: (_, row) => {
        const start = row?.leave_start_date ? formatDateText(row.leave_start_date) : '—';
        const end = row?.leave_end_date ? formatDateText(row.leave_end_date) : '—';
        const isSameDate = row?.leave_start_date === row?.leave_end_date;
        const dateRange = isSameDate ? start : `${start} — ${end}`;
        const days = row?.leave_days ?? 0;
        const href =
          basePath && row?.id
            ? `${basePath}/${row.id}${companyId ? `?company_id=${companyId}` : ''}`
            : undefined;

        return (
          <div>
            <TableLink
              href={href}
              basePath={basePath}
              id={row?.id}
              subText={
                <span className="d-flex align-items-center gap-1 mt-0.5 text-muted">
                  <IconifyIcon icon="solar:clock-circle-broken" className="fs-12" />
                  {days} {days === 1 ? 'Day' : 'Days'}
                </span>
              }
            >
              {dateRange}
            </TableLink>
          </div>
        );
      },
    },
    {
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
          <div className="fw-semibold text-dark">
            {row?.leave_policy?.leave_type || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'leave_days',
      label: 'Duration',
      align: 'center',
      render: (val) => {
        const days = val ?? 0;
        return (
          <AppBadge variant="info" soft className="fs-12 fw-medium">
            {days} {days === 1 ? 'day' : 'days'}
          </AppBadge>
        );
      },
    },
    {
      key: 'created_at',
      label: 'Applied On',
      render: (val) => (
        <span className="text-muted fs-12">
          {val ? formatDateText(val) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (val) => <StatusBadge value={val} />,
    },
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
