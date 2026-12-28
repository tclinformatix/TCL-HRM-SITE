import { useMemo } from 'react';
import {
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makePercentColumn,
  makeStatusColumn,
  makeTextMetaColumn,
} from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '../config/module.config';

export const useSalaryIncrementManagementTableConfig = () => {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        underlineOnHover: true,
        showMeta: false,
        showStatus: true,
      }),
      makeTextMetaColumn({
        key: 'designation_department',
        label: 'Designation & Department',
        getPrimary: (row) => row?.employee_details?.employee_designation_name,
        getSecondary: (row) => row?.employee_details?.employee_department_name,
      }),
      makeCurrencyColumn({
        key: 'current_salary',
        label: 'Current Salary',
        weight: 'medium',
        size: '12',
      }),
      makePercentColumn({
        key: 'increment_percentage',
        label: 'Increment %',
        showPlus: true,
        asBadge: true,
      }),
      makeCurrencyColumn({
        key: 'final_salary',
        label: 'Final Salary',
        tone: 'success',
        weight: 'bold',
      }),
      makeDateColumn({
        key: 'effective_from',
        label: 'Effective Date',
      }),
      makeStatusColumn({
        key: 'is_applied',
        label: 'Applied',
        // Otherwise the badge shows the row's `status_display` (the approval status)
        displayKey: null,
        getValue: (row, val) => {
          if (val) return 'applied';
          // A rejected or cancelled request will never be applied
          return ['rejected', 'cancelled'].includes(row?.status) ? null : 'pending';
        },
      }),
      makeStatusColumn(),
    ],
    []
  );

  const actions = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.listActions;

  return { columns, actions };
};

export default useSalaryIncrementManagementTableConfig;
