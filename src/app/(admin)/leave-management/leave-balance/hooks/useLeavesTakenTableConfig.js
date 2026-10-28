import { useMemo } from 'react';
import Link from 'next/link';
import { StatusBadge, formatDateText } from '@/core';

/**
 * Sub-table column configuration for Leave Requests under a Leave Balance.
 */
export function useLeavesTakenTableConfig({ companyId } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'id',
        label: '#',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center text-muted fs-12',
        render: (_, __, index) => index + 1,
      },
      {
        key: 'leave_period',
        label: 'Leave Period',
        render: (_, row) => {
          const href = `/leave-management/employee-leave-management/${row?.id}${
            companyId ? `?company_id=${companyId}` : ''
          }`;
          const periodText =
            row?.leave_start_date === row?.leave_end_date
              ? formatDateText(row?.leave_start_date)
              : `${formatDateText(row?.leave_start_date)} – ${formatDateText(row?.leave_end_date)}`;

          return (
            <Link href={href} className="fw-semibold text-primary fs-13">
              {periodText}
            </Link>
          );
        },
      },
      {
        key: 'leave_days',
        label: 'Days',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center font-monospace fs-13',
        render: (val) => val ?? 0,
      },
      {
        key: 'days_in_year',
        label: 'Counted in Year',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center font-monospace fs-13 fw-semibold',
        render: (val) => val ?? 0,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => <StatusBadge value={val} />,
      },
      {
        key: 'return_date',
        label: 'Return Date',
        render: (val) => formatDateText(val),
      },
      {
        key: 'replacement_employee',
        label: 'Replacement',
        render: (val) => val || '—',
      },
      {
        key: 'leave_reason',
        label: 'Reason',
        className: 'text-truncate',
        render: (val) => (
          <span style={{ maxWidth: '240px' }} className="d-inline-block text-truncate" title={val || ''}>
            {val || '—'}
          </span>
        ),
      },
      {
        key: 'created_at',
        label: 'Applied On',
        render: (val, row) => (
          <span className="text-secondary fs-13">
            {formatDateText(val)}
            {row?.created_by_hr && (
              <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 ms-2 fs-11">
                By HR
              </span>
            )}
          </span>
        ),
      },
    ],
    [companyId]
  );

  return { columns };
}

export default useLeavesTakenTableConfig;
