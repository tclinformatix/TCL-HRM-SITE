import { useMemo } from 'react';
import { TableLink } from '@/core';

/**
 * Pure column definition factory for Leave Balance listing table.
 */
export function buildLeaveBalanceColumns({ basePath } = {}) {
  return [
    {
      key: 'employee',
      label: 'Employee',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const emp = row?.employee || (typeof value === 'object' ? value : null);
        const fullName = emp?.employee_full_name || emp?.name || (typeof value === 'string' ? value : '');
        const empId = emp?.employee_id || row?.employee_id;
        const subtitle = [emp?.employee_designation, emp?.employee_department]
          .filter(Boolean)
          .join(' • ');

        return (
          <div className="py-0.5">
            <div className="d-flex align-items-center gap-2">
              <TableLink basePath={basePath} id={row?.id} className="fw-semibold text-dark fs-13">
                {fullName || `#${row?.id}`}
              </TableLink>
              {empId && (
                <span className="badge bg-light text-muted border fw-normal font-monospace fs-11 px-1.5 py-0.5">
                  {empId}
                </span>
              )}
            </div>
            {subtitle && <div className="text-muted fs-11 mt-0.5">{subtitle}</div>}
          </div>
        );
      },
    },
    {
      key: 'leave_policy',
      label: 'Leave Policy',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const policyName = row?.leave_policy?.leave_type || (typeof value === 'object' ? value?.leave_type : value) || '';
        return <span className="fw-medium text-dark fs-13">{policyName}</span>;
      },
    },
    {
      key: 'year',
      label: 'Year',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <span className="badge bg-light text-body border fw-medium px-2 py-1 font-monospace fs-12">
          {value}
        </span>
      ),
    },
    {
      key: 'leave_balance',
      label: 'Total Balance',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <span className="font-monospace fs-12 fw-medium text-body">
          {value !== undefined && value !== null ? `${value} d` : '0 d'}
        </span>
      ),
    },
    {
      key: 'total_used_days',
      label: 'Used',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <span className="font-monospace fs-12 fw-semibold text-danger">
          {value !== undefined && value !== null ? `${value} d` : '0 d'}
        </span>
      ),
    },
    {
      key: 'carry_forward_balance',
      label: 'Carry Forward',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <span className="font-monospace fs-12 text-secondary">
          {value !== undefined && value !== null ? `${value} d` : '0 d'}
        </span>
      ),
    },
    {
      key: 'pending_leave_days',
      label: 'Pending Leave',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <span className="font-monospace fs-12 fw-semibold text-warning">
          {value !== undefined && value !== null ? `${value} d` : '0 d'}
        </span>
      ),
    },
    {
      key: 'available_balance',
      label: 'Available Balance',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-2.5 py-1 fw-bold fs-12">
          {value !== undefined && value !== null ? `${value} Days` : '0 Days'}
        </span>
      ),
    },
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
