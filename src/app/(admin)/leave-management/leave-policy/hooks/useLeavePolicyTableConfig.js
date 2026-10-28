import { useMemo } from 'react';
import { StatusBadge, TableLink, formatDateText } from '@/core';

/**
 * Pure column definition factory for Leave Policy listing table.
 */
export function buildLeavePolicyColumns({ basePath } = {}) {
  return [
    {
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
    },
    {
      key: 'leave_days_per_year',
      label: 'Days / Year',
      render: (value) => (
        <span className="badge badge-soft-primary border border-primary border-opacity-25 px-2 py-1 rounded font-monospace fs-12 fw-semibold">
          {value !== null && value !== undefined ? `${value} days` : '0 days'}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (value) => <StatusBadge value={value} />,
    },
    {
      key: 'created_at',
      label: 'Created At',
      render: (value) => formatDateText(value),
    },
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
