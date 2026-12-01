import { useMemo } from 'react';
import { AppBadge, StatusBadge, formatDateText, formatCurrency } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '../config/module.config';

export const useSalaryIncrementManagementTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => {
          const emp = row?.employee_details || {};
          const fullName = emp.employee_full_name;
          const employeeId = emp.employee_id;
          const status = emp.employee_status;

          return (
            <div className="d-flex flex-column gap-1">
              <div className="d-flex align-items-center flex-wrap gap-2 row-gap-1">
                <span className="fw-semibold text-body-emphasis fs-13">
                  {fullName}
                </span>
                {status && <StatusBadge value={status} />}
              </div>
              {employeeId && (
                <span className="text-muted fs-11 font-monospace">
                  {employeeId}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'designation_department',
        label: 'Designation & Department',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => {
          const emp = row?.employee_details || {};
          const designation = emp.employee_designation_name;
          const department = emp.employee_department_name;

          return (
            <div className="d-flex flex-column">
              {designation && (
                <span className="fw-medium text-body-emphasis fs-12">
                  {designation}
                </span>
              )}
              {department && (
                <span className="text-muted fs-11">
                  {department}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'current_salary',
        label: 'Current Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val) =>
          val != null ? (
            <span className="fw-medium text-body-emphasis fs-12 font-monospace">
              {formatCurrency(val)}
            </span>
          ) : null,
      },
      {
        key: 'increment_percentage',
        label: 'Increment %',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) =>
          val != null ? (
            <AppBadge variant="primary" size="sm">
              +{Number(val).toFixed(2)}%
            </AppBadge>
          ) : null,
      },
      {
        key: 'final_salary',
        label: 'Final Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val) =>
          val != null ? (
            <span className="fw-bold text-success fs-13 font-monospace">
              {formatCurrency(val)}
            </span>
          ) : null,
      },
      {
        key: 'effective_from',
        label: 'Effective Date',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (val) =>
          val ? (
            <span className="text-muted fs-12 font-monospace">
              {formatDateText(val)}
            </span>
          ) : null,
      },
      {
        key: 'is_applied',
        label: 'Applied',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => (
          <StatusBadge
            value={val ? 'applied' : 'pending_application'}
          />
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => (
          <StatusBadge value={row?.status_display || value} />
        ),
      },
    ],
    []
  );

  const actions = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.listActions;

  return { columns, actions };
};

export default useSalaryIncrementManagementTableConfig;
