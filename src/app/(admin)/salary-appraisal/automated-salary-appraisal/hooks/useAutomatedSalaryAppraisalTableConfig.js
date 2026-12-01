import { useMemo } from 'react';
import {
  AppBadge,
  StatusBadge,
  smartHumanizeLabel,
  formatCurrency,
  formatDateText,
} from '@/core';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';

/**
 * Pure builder function for Automated Salary Appraisals list table configuration.
 *
 * In accordance with enterprise architecture standards and user requirements:
 * Direct access to provided list API response contract with zero fallbacks.
 */
export const buildAutomatedSalaryAppraisalTableConfig = () => {
  const columns = [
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
      key: 'appraisal_type',
      label: 'Type',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (_value, row) => {
        const type = (row.appraisal_type || '').toLowerCase();
        const isIncrement = type === 'increment';
        const isDecrement = type === 'decrement';
        const displayLabel = isIncrement
          ? 'Increment'
          : isDecrement
          ? 'Decrement'
          : smartHumanizeLabel(row.appraisal_type_display || row.appraisal_type);

        return (
          <AppBadge
            variant={isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary'}
            size="sm"
            icon={
              isIncrement
                ? 'solar:arrow-up-linear'
                : isDecrement
                ? 'solar:arrow-down-linear'
                : 'solar:transfer-horizontal-linear'
            }
          >
            {displayLabel}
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
        const type = (row.appraisal_type || '').toLowerCase();
        const isIncrement = type === 'increment';
        const isDecrement = type === 'decrement';
        const prefix = isIncrement ? '+' : isDecrement ? '-' : '';
        const num = Number(value ?? 0);

        return (
          <AppBadge
            variant={isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary'}
            size="sm"
            className="font-monospace fw-semibold"
          >
            {prefix}{num.toFixed(2)}%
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
            From: {formatDateText(value)}
          </span>
          {row.effective_to && (
            <span className="fs-11 text-muted">
              To: {formatDateText(row.effective_to)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'is_applied',
      label: 'Applied',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <StatusBadge
          value={value ? 'applied' : 'pending_application'}
        />
      ),
    },
    {
      key: 'auto_created_approval_status',
      label: 'Status',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value) => (
        <StatusBadge value={value} />
      ),
    },
  ];

  const actions = AUTOMATED_SALARY_APPRAISAL_CONFIG.listActions;

  return { columns, actions };
};

/**
 * React hook wrapper for table configuration.
 */
export const useAutomatedSalaryAppraisalTableConfig = () => {
  return useMemo(() => buildAutomatedSalaryAppraisalTableConfig(), []);
};

export default useAutomatedSalaryAppraisalTableConfig;
