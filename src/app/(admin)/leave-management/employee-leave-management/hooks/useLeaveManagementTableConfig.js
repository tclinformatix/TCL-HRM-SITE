import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { StatusBadge, TableLink, formatDateText } from '@/core';

export function buildLeaveManagementColumns({ basePath, companyId } = {}) {
  return [
    {
      key: 'employee',
      label: 'Employee',
      render: (_, row) => {
        const emp = row?.employee;
        const fullName = emp?.employee_full_name || emp?.name || '—';
        const empId = emp?.employee_id;
        const designation = emp?.employee_designation;
        const department = emp?.employee_department;
        const subInfo = [designation, department].filter(Boolean).join(' • ');
        const href =
          basePath && row?.id
            ? `${basePath}/${row.id}${companyId ? `?company_id=${companyId}` : ''}`
            : undefined;

        return (
          <TableLink href={href} basePath={basePath} id={row?.id} subText={subInfo}>
            <span className="fw-semibold text-dark fs-13">
              {fullName}
              {empId && (
                <span className="text-muted fw-normal fs-12 ms-1 font-monospace">
                  ({empId})
                </span>
              )}
            </span>
          </TableLink>
        );
      },
    },
    {
      key: 'leave_policy',
      label: 'Leave Type',
      render: (_, row) => {
        const policyName = row?.leave_policy?.leave_type || row?.leave_policy_name || 'Leave';
        return (
          <Badge
            bg="primary-subtle"
            text="primary"
            className="border border-primary-subtle px-2 py-1 fs-12 fw-medium"
          >
            {policyName}
          </Badge>
        );
      },
    },
    {
      key: 'duration',
      label: 'Leave Period',
      render: (_, row) => {
        const startDate = row?.leave_start_date ? formatDateText(row.leave_start_date) : '';
        const endDate = row?.leave_end_date ? formatDateText(row.leave_end_date) : '';
        const isSingleDay = row?.leave_start_date === row?.leave_end_date;

        return (
          <div className="d-flex flex-column">
            <span className="fw-medium text-dark fs-13">
              {isSingleDay ? startDate : `${startDate} → ${endDate}`}
            </span>
          </div>
        );
      },
    },
    {
      key: 'leave_days',
      label: 'Days',
      align: 'center',
      render: (val) => (
        <span className="badge bg-light text-dark border px-2 py-1 fs-12 fw-semibold font-monospace">
          {val ?? 0} {val === 1 ? 'Day' : 'Days'}
        </span>
      ),
    },
    {
      key: 'working_location',
      label: 'Location',
      render: (_, row) => {
        const location = row?.employee?.employee_working_location;
        return <span className="text-muted fs-12">{location || '—'}</span>;
      },
    },
    {
      key: 'created_at',
      label: 'Applied On',
      render: (val, row) => {
        const formattedDate = val ? formatDateText(val) : '—';
        const creatorName = row?.created_by?.employee_full_name;
        return (
          <div className="d-flex flex-column">
            <span className="text-dark fs-12">{formattedDate}</span>
            {creatorName && (
              <span className="text-muted fs-11" title={`Created by ${creatorName}`}>
                by {creatorName}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (val) => <StatusBadge value={val} />,
    },
  ];
}

export function useLeaveManagementTableConfig({ basePath, companyId } = {}) {
  const columns = useMemo(
    () => buildLeaveManagementColumns({ basePath, companyId }),
    [basePath, companyId]
  );
  return { columns };
}

export default useLeaveManagementTableConfig;
