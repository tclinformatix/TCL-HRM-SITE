import { useMemo } from 'react';
import {
  defineColumn,
  makePercentColumn,
  makeQuantityColumn,
} from '@/core';
import { getMonthName } from '../utils/companySalaryAppraisalSettingsApi';

export const useCompanySalaryAppraisalSettingsTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'company_name',
        label: 'Company',
        underlineOnHover: true,
        render: (value, row) => (
          <span className="fw-semibold text-body-emphasis fs-13">
            {value ?? row?.company_name}
          </span>
        ),
      }),
      makePercentColumn({
        key: 'policy',
        label: 'Appraisal Policy',
        asBadge: true,
        getValue: (row, value) => value ?? row?.policy,
      }),
      defineColumn({
        key: 'schedule',
        label: 'Effective Schedule',
        render: (_, row) => {
          const monthName = getMonthName(row?.month);
          const day = row?.date;
          return (
            <span className="fw-medium text-body-emphasis fs-13">
              {monthName} {day ? `• Day ${day}` : ''}
            </span>
          );
        },
      }),
      makeQuantityColumn({
        key: 'skip_employees_count',
        label: 'Exempt Employees',
        align: 'center',
        decimals: 0,
        asBadge: true,
        badgeVariant: (count) => (count > 0 ? 'warning' : 'secondary'),
        unit: (count) => (count === 1 ? 'employee' : 'employees'),
        getValue: (row, value) => value ?? row?.skip_employees_count ?? 0,
      }),
    ],
    []
  );

  return { columns };
};

export default useCompanySalaryAppraisalSettingsTableConfig;
