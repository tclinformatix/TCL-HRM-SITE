import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makePercentColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure column definition builder for Employee Salary Increment Requests.
 *
 * Per Enterprise standards:
 * - List view only provides read/navigation actions (View Details, Record Audit History).
 * - Workflow and modification actions (Edit, Cancel, Submit) are strictly handled on the Details Page.
 */
export const buildEmployeeSalaryIncrementRequestTableConfig = () => {
  const columns = [
    makeEmployeeColumn({
      underlineOnHover: true,
    }),
    makeCurrencyColumn({
      key: 'current_salary',
      label: 'Current Salary',
      tone: 'muted',
      weight: 'normal',
      getValue: (row, value) => value ?? row?.current_salary,
    }),
    makePercentColumn({
      key: 'increment_percentage',
      label: 'Increment (%)',
      showPlus: true,
      asBadge: true,
      badgeVariant: 'success',
      getValue: (row, value) => value ?? row?.increment_percentage,
    }),
    makeCurrencyColumn({
      key: 'final_salary',
      label: 'Final Salary',
      weight: 'semibold',
      getValue: (row, value) => value ?? row?.final_salary,
    }),
    makeDateColumn({
      key: 'effective_from',
      label: 'Effective Date',
      getValue: (row, value) => value ?? row?.effective_from,
    }),
    makeBadgeColumn({
      key: 'created_by_hr',
      label: 'Origin',
      getValue: (row, value) => Boolean(value ?? row?.created_by_hr),
      labelMap: { true: 'HR', false: 'Self' },
      variantMap: { true: 'info', false: 'secondary' },
    }),
    makeStatusColumn(),
  ];

  return { columns };
};

/**
 * React hook wrapper for table configuration.
 */
export const useEmployeeSalaryIncrementRequestTableConfig = () => {
  return useMemo(() => buildEmployeeSalaryIncrementRequestTableConfig(), []);
};

export default useEmployeeSalaryIncrementRequestTableConfig;
