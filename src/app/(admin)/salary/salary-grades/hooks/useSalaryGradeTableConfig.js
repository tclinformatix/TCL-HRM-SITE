import { useMemo } from 'react';
import {
  defineColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeStatusColumn,
} from '@/core';

export function useSalaryGradeTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'grade_code',
        label: 'Grade Code',
        asBadge: false,
        copyable: true,
        getValue: (row) => row?.grade_code,
      }),
      defineColumn({
        key: 'grade_name',
        label: 'Grade Name',
        render: (val, row) => (
          <span className="fw-semibold text-body-emphasis fs-13">
            {row?.grade_name ?? val}
          </span>
        ),
      }),
      makeCurrencyColumn({
        key: 'min_salary',
        label: 'Min Salary',
        weight: 'medium',
        getValue: (row) => row?.min_salary,
      }),
      makeCurrencyColumn({
        key: 'max_salary',
        label: 'Max Salary',
        weight: 'medium',
        getValue: (row) => row?.max_salary,
      }),
      makeStatusColumn({
        key: 'is_active',
        getValue: (row) => (row?.is_active ? 'active' : 'inactive'),
      }),
    ],
    []
  );

  return { columns };
}

export default useSalaryGradeTableConfig;
