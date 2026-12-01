import { useMemo } from 'react';
import { AppBadge, StatusBadge, formatDateText, formatCurrency } from '@/core';
import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { actionTypeMeta, salaryDirectionMeta } from '../utils/actionTypes';

/**
 * Table configuration hook for Employee Promotion and Appraisals list view.
 *
 * Note: Following enterprise architecture and requirements, Edit and Delete
 * actions are strictly isolated to the Details Page via DetailsPageHeader / DetailsActionsRenderer.
 */
export const useHrSalaryAppraisalTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_value, row) => {
          const emp = row?.employee_details || {};
          return (
            <div className="d-flex flex-column py-1">
              <span className="fw-semibold text-body-emphasis fs-13">
                {emp.employee_full_name || '—'}
              </span>
              <div className="d-flex align-items-center flex-wrap gap-2 row-gap-0 text-muted fs-11 mt-1">
                {emp.employee_id && (
                  <span className="font-monospace text-primary fw-medium">
                    {emp.employee_id}
                  </span>
                )}
                {emp.employee_designation_name && (
                  <>
                    <span>•</span>
                    <span>{emp.employee_designation_name}</span>
                  </>
                )}
                {emp.employee_department_name && (
                  <>
                    <span>•</span>
                    <span>{emp.employee_department_name}</span>
                  </>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: 'action_type',
        label: 'Action',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const action = actionTypeMeta(value, row?.action_type_display);
          const designationChanged =
            row?.final_designation_title &&
            row?.final_designation_title !== row?.current_designation_title;

          return (
            <div className="d-flex flex-column align-items-center gap-1">
              <AppBadge variant={action.color} size="sm" icon={action.icon}>
                {action.label}
              </AppBadge>
              {designationChanged && (
                <span className="text-muted fs-11">
                  {row?.current_designation_title || '—'} → {row.final_designation_title}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'appraisal_type',
        label: 'Salary',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const direction = salaryDirectionMeta(
            value || row?.appraisal_type,
            row?.appraisal_type_display
          );
          const type = String(value || row?.appraisal_type || '').toLowerCase();
          const icon =
            type === 'increment'
              ? 'solar:arrow-up-linear'
              : type === 'decrement'
                ? 'solar:arrow-down-linear'
                : 'solar:minus-circle-linear';

          return (
            <AppBadge variant={direction.color} size="sm" icon={icon}>
              {direction.label}
            </AppBadge>
          );
        },
      },
      {
        key: 'current_salary',
        label: 'Current Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value) => (
          <span className="fs-13 text-secondary font-monospace">
            {formatCurrency(value)}
          </span>
        ),
      },
      {
        key: 'change_by',
        label: 'Change (%)',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const type = (row?.appraisal_type || '').toLowerCase();
          const isIncrement = type === 'increment';
          const isDecrement = type === 'decrement';
          const prefix = isIncrement ? '+' : isDecrement ? '-' : '';
          const num = parseFloat(value || 0);
          if (!isIncrement && !isDecrement) {
            return <span className="text-muted fs-12">No change</span>;
          }

          return (
            <AppBadge
              variant={isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary'}
              size="sm"
              className="font-monospace"
            >
              {prefix}
              {num.toFixed(2)}%
            </AppBadge>
          );
        },
      },
      {
        key: 'final_salary',
        label: 'Final Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value) => (
          <span className="fs-13 fw-bold text-body-emphasis font-monospace">
            {formatCurrency(value)}
          </span>
        ),
      },
      {
        key: 'effective_from',
        label: 'Effective Period',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <div className="d-flex flex-column fs-12 font-monospace text-muted">
            <span className="text-body-emphasis fw-medium">
              From: {value ? formatDateText(value) : '—'}
            </span>
            {row?.effective_to && (
              <span className="fs-11 text-muted">
                To: {formatDateText(row.effective_to)}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'is_applied',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => (
          <StatusBadge
            value={
              value !== undefined
                ? value
                  ? 'applied'
                  : 'scheduled'
                : row?.auto_created_approval_status || row?.status
            }
          />
        ),
      },
    ],
    []
  );

  const actions = HR_SALARY_APPRAISAL_CONFIG.listActions;

  return { columns, actions };
};

export default useHrSalaryAppraisalTableConfig;
