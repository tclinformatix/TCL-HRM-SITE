import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makePercentColumn,
  makeStatusColumn,
} from '@/core';
import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { actionTypeMeta, salaryDirectionMeta, workflowStatusVariant } from '../utils/actionTypes';

/**
 * Table configuration hook for Employee Promotion and Appraisals list view.
 *
 * Note: Following enterprise architecture and requirements, Edit and Delete
 * actions are strictly isolated to the Details Page via DetailsPageHeader / DetailsActionsRenderer.
 */
export const useHrSalaryAppraisalTableConfig = () => {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'action_type',
        label: 'Action',
        align: 'center',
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
      }),
      makeBadgeColumn({
        key: 'appraisal_type',
        label: 'Salary',
        variant: (value, row) =>
          salaryDirectionMeta(value || row?.appraisal_type, row?.appraisal_type_display).color,
        icon: (value, row) => {
          const type = String(value || row?.appraisal_type || '').toLowerCase();
          return type === 'increment'
            ? 'solar:arrow-up-linear'
            : type === 'decrement'
              ? 'solar:arrow-down-linear'
              : 'solar:minus-circle-linear';
        },
        getValue: (row, value) =>
          salaryDirectionMeta(value || row?.appraisal_type, row?.appraisal_type_display).label,
      }),
      makeCurrencyColumn({
        key: 'current_salary',
        label: 'Current Salary',
        tone: 'secondary',
        weight: 'normal',
      }),
      makePercentColumn({
        key: 'change_by',
        label: 'Change (%)',
        showPlus: true,
        asBadge: true,
        badgeVariant: (_, row) => {
          const type = (row?.appraisal_type || '').toLowerCase();
          return type === 'increment' ? 'success' : type === 'decrement' ? 'danger' : 'secondary';
        },
        render: (value, row) => {
          const type = (row?.appraisal_type || '').toLowerCase();
          const isIncrement = type === 'increment';
          const isDecrement = type === 'decrement';
          if (!isIncrement && !isDecrement) {
            return <span className="text-muted fs-12">No change</span>;
          }
          const prefix = isIncrement ? '+' : '-';
          const num = parseFloat(value || 0);
          return (
            <AppBadge
              variant={isIncrement ? 'success' : 'danger'}
              size="sm"
              className="font-monospace"
            >
              {prefix}
              {num.toFixed(2)}%
            </AppBadge>
          );
        },
      }),
      makeCurrencyColumn({
        key: 'final_salary',
        label: 'Final Salary',
        weight: 'bold',
      }),
      makeDateColumn({
        key: 'effective_from',
        label: 'Effective Period',
        endKey: 'effective_to',
        rangeLayout: 'stacked',
      }),
      makeStatusColumn({
        key: 'approval_status',
        label: 'Approval Status',
        displayKey: 'approval_status_display',
      }),
      makeStatusColumn({
        key: 'workflow_status',
        label: 'Workflow Status',
        displayKey: null,
        variant: (value) => workflowStatusVariant(value),
      }),
    ],
    []
  );

  const actions = HR_SALARY_APPRAISAL_CONFIG.listActions;

  return { columns, actions };
};

export default useHrSalaryAppraisalTableConfig;
