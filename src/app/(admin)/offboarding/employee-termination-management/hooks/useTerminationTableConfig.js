import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure builder function for Employee Termination Management list table columns.
 * Direct access to provided list API response contract without fallbacks.
 */
export const buildTerminationTableConfig = ({
  basePath = '/offboarding/employee-termination-management',
} = {}) => {
  const columns = [
    makeEmployeeColumn({
      basePath,
      underlineOnHover: true,
    }),
    makeBadgeColumn({
      key: 'termination_type',
      label: 'Termination Type',
      align: 'start',
      variant: 'secondary',
      displayKey: 'termination_type_display',
      badgeClassName: 'text-capitalize',
    }),
    defineColumn({
      key: 'termination_reason',
      label: 'Reason',
      render: (_, row) => (
        <span className="text-body-emphasis fs-13">
          {row?.termination_reason_display || '—'}
        </span>
      ),
    }),
    defineColumn({
      key: 'initiated_by',
      label: 'Initiated By',
      render: (_, row) => (
        <span className="text-muted fs-12 text-capitalize">
          {row?.initiated_by_display || '—'}
        </span>
      ),
    }),
    makeDateColumn({
      key: 'initiation_date',
      label: 'Initiation Date',
      align: 'center',
    }),
    defineColumn({
      key: 'notice_period_type',
      label: 'Notice Type',
      align: 'center',
      render: (_, row) => (
        <span className="text-muted fs-12 font-monospace">
          {row?.notice_period_type_display || '—'}
        </span>
      ),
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
 * Table configuration hook for Employee Termination Management list view.
 * Returns only `{ columns }` per Actions Inheritance Protocol.
 */
export const useTerminationTableConfig = ({ basePath } = {}) => {
  return useMemo(() => buildTerminationTableConfig({ basePath }), [basePath]);
};

export default useTerminationTableConfig;
