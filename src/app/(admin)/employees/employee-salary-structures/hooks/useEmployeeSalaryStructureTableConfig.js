import { useMemo } from 'react';
import {
  defineColumn,
  StatusBadge,
  formatDateText,
  formatCurrency,
} from '@/core';

export const useEmployeeSalaryStructureTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        align: 'left',
        minWidth: 220,
        render: (_, row) => {
          const emp = row?.employee_details || {};
          const fullName = row?.employee_full_name || emp?.employee_full_name || row?.employee || '—';
          const employeeId = row?.employee_code || emp?.employee_id || row?.employee || '';
          const department = emp?.department || '';
          const designation = emp?.designation || '';

          return (
            <div className="d-flex flex-column">
              <span className="fw-semibold text-body-emphasis fs-13">{fullName}</span>
              <span className="text-muted fs-11 font-monospace">
                {employeeId}
                {department || designation
                  ? ` • ${[department, designation].filter(Boolean).join(' - ')}`
                  : ''}
              </span>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'salary_structure',
        label: 'Salary Structure',
        align: 'left',
        minWidth: 200,
        render: (_, row) => {
          const struct = row?.salary_structure_details || {};
          const structureName =
            row?.structure_name ||
            struct?.structure_name ||
            (typeof row?.salary_structure === 'string'
              ? row.salary_structure
              : `Structure #${row?.salary_structure || '—'}`);
          const gradeName = struct?.salary_grade_name || '';
          const salaryType = row?.salary_type || struct?.salary_type || 'BASE_SALARY';

          return (
            <div className="d-flex flex-column">
              <span className="fw-semibold text-body-emphasis fs-13">{structureName}</span>
              <span className="text-muted fs-11 font-monospace">
                {gradeName ? `${gradeName} • ` : ''}
                {salaryType.replace(/_/g, ' ')}
              </span>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'base_salary',
        label: 'Base Salary',
        align: 'right',
        minWidth: 150,
        render: (_, row) => {
          const struct = row?.salary_structure_details || {};
          const isCustom =
            row?.custom_base_salary !== null &&
            row?.custom_base_salary !== undefined &&
            row?.custom_base_salary !== '';
          const salary = isCustom
            ? row.custom_base_salary
            : row?.base_salary || struct?.base_salary;

          return (
            <div className="d-flex align-items-center justify-content-end gap-1">
              <span className="fw-semibold text-body-emphasis fs-13 font-monospace">
                {salary !== null && salary !== undefined ? formatCurrency(salary) : '—'}
              </span>
              {isCustom && (
                <span className="badge bg-warning-subtle text-warning fs-10 px-1 py-0.5 rounded">
                  Custom
                </span>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'effective_from',
        label: 'Effective From',
        align: 'center',
        minWidth: 120,
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {val ? formatDateText(val) : '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'effective_to',
        label: 'Effective To',
        align: 'center',
        minWidth: 120,
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {val ? formatDateText(val) : <span className="text-success">Present / Open</span>}
          </span>
        ),
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        minWidth: 100,
        render: (val) => <StatusBadge value={val ? 'active' : 'inactive'} />,
      }),
    ],
    []
  );

  return { columns };
};

export default useEmployeeSalaryStructureTableConfig;
