import { useMemo } from 'react';
import { TableLink, StatusBadge, AppBadge, formatDateText } from '@/core';
import { TERMINATION_CONFIG } from '../config/module.config';

/**
 * Pure builder function for Employee Termination Management list table configuration.
 */
export const buildTerminationTableConfig = () => {
  const columns = [
    {
      key: 'employee',
      label: 'Employee',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => {
        const emp = row?.employee_details || {};
        const fullName = emp?.employee_full_name || emp?.name || emp?.employee_name || '—';
        const employeeId = emp?.employee_id || emp?.code || '';
        const department = emp?.employee_department_name || emp?.department || '';
        const designation = emp?.employee_designation_name || emp?.designation || '';

        return (
          <TableLink
            basePath={TERMINATION_CONFIG.basePath}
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
      render: (val, row) => (
        <AppBadge variant="secondary" size="sm" className="text-capitalize">
          {row?.termination_type_display || (val ? String(val).replace(/_/g, ' ') : '—')}
        </AppBadge>
      ),
    },
    {
      key: 'termination_reason',
      label: 'Reason',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <span className="text-dark fs-13">
          {row?.termination_reason_display || (val ? String(val).replace(/_/g, ' ') : '—')}
        </span>
      ),
    },
    {
      key: 'initiated_by',
      label: 'Initiated By',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <span className="text-muted fs-12 text-capitalize">
          {row?.initiated_by_display || (val ? String(val).replace(/_/g, ' ') : '—')}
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
          {val ? formatDateText(val) : '—'}
        </span>
      ),
    },
    {
      key: 'notice_period_type',
      label: 'Notice Type',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val, row) => (
        <span className="text-muted fs-12 font-monospace">
          {row?.notice_period_type_display || (val ? String(val) : '—')}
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
          {val ? formatDateText(val) : '—'}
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
        <StatusBadge value={val || 'draft'} status_display={row?.status_display} />
      ),
    },
  ];

  const actions = TERMINATION_CONFIG.listActions;

  return { columns, actions };
};

/**
 * Table configuration hook for Employee Termination Management list view.
 */
export const useTerminationTableConfig = () => {
  return useMemo(() => buildTerminationTableConfig(), []);
};

export default useTerminationTableConfig;
