import { useMemo } from 'react';
import { TableLink, StatusBadge, AppBadge, formatDateText } from '@/core';
import { TERMINATION_CONFIG } from '../config/module.config';

/**
 * Pure builder function for Employee Termination Management list table configuration.
 * Direct access to provided list API response contract without fallbacks.
 */
export const buildTerminationTableConfig = ({ basePath = TERMINATION_CONFIG.basePath } = {}) => {
  const columns = [
    {
      key: 'employee',
      label: 'Employee',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => {
        const emp = row?.employee_details || {};
        const fullName = emp?.employee_full_name;
        const employeeId = emp?.employee_id;
        const department = emp?.employee_department_name;
        const designation = emp?.employee_designation_name;

        return (
          <TableLink
            basePath={basePath}
            id={row?.id}
            variant="dark"
            className="fs-13"
            subText={
              employeeId ? (
                <span className="font-monospace">
                  {employeeId}
                  {department || designation ? ` • ${[department, designation].filter(Boolean).join(' - ')}` : ''}
                </span>
              ) : null
            }
          >
            {fullName}
          </TableLink>
        );
      },
    },
    {
      key: 'termination_type',
      label: 'Termination Type',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => (
        <AppBadge variant="secondary" size="sm" className="text-capitalize">
          {row?.termination_type_display}
        </AppBadge>
      ),
    },
    {
      key: 'termination_reason',
      label: 'Reason',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => (
        <span className="text-dark fs-13">
          {row?.termination_reason_display}
        </span>
      ),
    },
    {
      key: 'initiated_by',
      label: 'Initiated By',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => (
        <span className="text-muted fs-12 text-capitalize">
          {row?.initiated_by_display}
        </span>
      ),
    },
    {
      key: 'initiation_date',
      label: 'Initiation Date',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => (
        <span className="text-muted fs-12 font-monospace">
          {formatDateText(val)}
        </span>
      ),
    },
    {
      key: 'notice_period_type',
      label: 'Notice Type',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (_, row) => (
        <span className="text-muted fs-12 font-monospace">
          {row?.notice_period_type_display}
        </span>
      ),
    },
    {
      key: 'last_working_day',
      label: 'Last Working Day',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => (
        <span className="text-muted fs-12 font-monospace fw-medium">
          {formatDateText(val)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val, row) => (
        <StatusBadge value={val} status_display={row?.status_display} />
      ),
    },
  ];

  const actions = TERMINATION_CONFIG.listActions;

  return { columns, actions };
};

/**
 * Table configuration hook for Employee Termination Management list view.
 */
export const useTerminationTableConfig = ({ basePath } = {}) => {
  return useMemo(() => buildTerminationTableConfig({ basePath }), [basePath]);
};

export default useTerminationTableConfig;

