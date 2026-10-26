import { useMemo } from 'react';
import { StatusBadge, formatCurrency } from '@/core';
import { SALARY_GRADE_CONFIG } from '../config/module.config';

export function useSalaryGradeTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'grade_code',
        label: 'Grade Code',
        headerClassName: 'text-start',
        className: 'text-start',
        copyable: true,
        render: (val, row) => (
          <span className="text-muted fs-12 font-monospace fw-medium">
            {row?.grade_code}
          </span>
        ),
      },
      {
        key: 'grade_name',
        label: 'Grade Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (val, row) => (
          <span className="fw-semibold text-dark fs-13">
            {row?.grade_name}
          </span>
        ),
      },
      {
        key: 'min_salary',
        label: 'Min Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val, row) => (
          <span className="text-dark fs-13 font-monospace fw-medium">
            {row?.min_salary !== null && row?.min_salary !== undefined
              ? formatCurrency(row.min_salary)
              : null}
          </span>
        ),
      },
      {
        key: 'max_salary',
        label: 'Max Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val, row) => (
          <span className="text-dark fs-13 font-monospace fw-medium">
            {row?.max_salary !== null && row?.max_salary !== undefined
              ? formatCurrency(row.max_salary)
              : null}
          </span>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val, row) => (
          <StatusBadge value={row?.is_active ? 'active' : 'inactive'} />
        ),
      },
    ],
    []
  );

  const actions = SALARY_GRADE_CONFIG.listActions;

  return { columns, actions };
}

export default useSalaryGradeTableConfig;
