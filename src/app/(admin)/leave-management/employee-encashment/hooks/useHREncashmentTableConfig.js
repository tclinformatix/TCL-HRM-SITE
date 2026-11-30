import { useMemo } from 'react';
import { AppBadge, EmployeeCell, StatusBadge, formatDateText, formatCurrency } from '@/core';

/**
 * Pure column definition factory for Employee Encashment Management (HR View).
 */
export function buildHREncashmentColumns({ basePath, companyId } = {}) {
  return [
    {
      key: 'employee',
      label: 'Employee',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => {
        const href =
          basePath && row?.id
            ? `${basePath}/${row.id}${companyId ? `?company_id=${companyId}` : ''}`
            : undefined;
        return <EmployeeCell row={row} href={href} basePath={basePath} id={row?.id} />;
      },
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
          <AppBadge variant="secondary" soft className="fs-12 font-monospace">
            {days} {days === 1 ? 'Day' : 'Days'}
          </AppBadge>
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
          <AppBadge variant="warning" soft className="fs-11">
            HR Initiated
          </AppBadge>
        ) : (
          <AppBadge variant="info" soft className="fs-11">
            Self Request
          </AppBadge>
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
      render: (val, row) => (
        <StatusBadge
          value={val || row?.status_display || 'DRAFT'}
          status_display={row?.status_display}
        />
      ),
    },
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
