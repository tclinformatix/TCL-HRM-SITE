import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure builder function for Employee Resignation Management list table columns.
 * Direct access to provided list API response contract without fallbacks.
 */
export const buildResignationTableConfig = ({
  basePath = '/offboarding/employee-resignation-management',
} = {}) => {
  const columns = [
    makeEmployeeColumn({
      basePath,
      underlineOnHover: true,
    }),
    defineColumn({
      key: 'resignation_reason',
      label: 'Reason',
      render: (_, row) => (
        <span className="text-body-emphasis fs-13">
          {row?.resignation_reason_display || '—'}
        </span>
      ),
    }),
    makeBadgeColumn({
      key: 'notice_period_type',
      label: 'Notice Type',
      align: 'start',
      variant: 'secondary',
      displayKey: 'notice_period_type_display',
      badgeClassName: 'text-capitalize',
    }),
    makeDateColumn({
      key: 'submission_date',
      label: 'Submission Date',
      align: 'center',
    }),
    makeDateColumn({
      key: 'last_working_day',
      label: 'Last Working Day',
      align: 'center',
    }),
    makeStatusColumn(),
  ];

  return { columns };
};

/**
 * Table configuration hook for Employee Resignation Management list view.
 * Returns only `{ columns }` per Actions Inheritance Protocol.
 */
export const useResignationTableConfig = ({ basePath } = {}) => {
  return useMemo(() => buildResignationTableConfig({ basePath }), [basePath]);
};

export default useResignationTableConfig;
