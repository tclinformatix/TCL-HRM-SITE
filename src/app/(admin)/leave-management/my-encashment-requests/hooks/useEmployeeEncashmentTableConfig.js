import { useMemo } from 'react';
import { TableLink, StatusBadge, formatDateText, formatCurrency } from '@/core';

/**
 * Pure column definition factory for My Encashment Requests listing.
 */
export function buildEmployeeEncashmentColumns({ basePath } = {}) {
  return [
    {
      key: 'id',
      label: 'Request ID',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <TableLink basePath={basePath} id={row?.id}>
          #{val || row?.id}
        </TableLink>
      ),
    },
    {
      key: 'number_of_days_requested',
      label: 'Days Requested',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => {
        const days = Number(val || 0);
        return (
          <span className="badge bg-light text-dark border fs-12 font-monospace">
            {days} {days === 1 ? 'Day' : 'Days'}
          </span>
        );
      },
    },
    {
      key: 'total_amount_encashed',
      label: 'Total Amount',
      align: 'right',
      headerClassName: 'text-end',
      className: 'text-end',
      render: (val) => (
        <span className="fw-semibold text-dark font-monospace fs-13">
          {formatCurrency(val ?? 0)}
        </span>
      ),
    },
    {
      key: 'created_by_hr',
      label: 'Origin',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) =>
        val ? (
          <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-11">
            HR Initiated
          </span>
        ) : (
          <span className="badge bg-info-subtle text-info border border-info-subtle fs-11">
            Self Request
          </span>
        ),
    },
    {
      key: 'created_at',
      label: 'Requested Date',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => (
        <span className="text-muted fs-12 font-monospace">
          {val ? formatDateText(val) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val, row) => <StatusBadge value={row?.status_display || val} />,
    },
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
