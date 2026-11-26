import React, { useMemo } from 'react';

/**
 * Sub-Table Column Configuration: Assigned Employees on a Work Shift.
 */
export function useAssignedEmployeesTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'employee_id',
        label: 'Employee ID',
        render: (val) => <span className="font-monospace fw-medium text-body">{val || '—'}</span>,
      },
      {
        key: 'name',
        label: 'Full Name',
        render: (_, row) => {
          const fullName =
            [row?.employee_first_name, row?.employee_middle_name, row?.employee_last_name]
              .filter(Boolean)
              .join(' ') || row?.employee_full_name;
          return <span className="fw-semibold text-body">{fullName || '—'}</span>;
        },
      },
      {
        key: 'department',
        label: 'Department',
        render: (_, row) => (
          <span>
            {row?.department?.name ||
              row?.department_name ||
              row?.employee_department_name ||
              '—'}
          </span>
        ),
      },
      {
        key: 'designation',
        label: 'Designation',
        render: (_, row) => (
          <span>
            {row?.designation?.name ||
              row?.designation_name ||
              row?.employee_designation_name ||
              '—'}
          </span>
        ),
      },
    ],
    []
  );

  return { columns };
}

export default useAssignedEmployeesTableConfig;
