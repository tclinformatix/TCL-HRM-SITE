import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makePercentColumn,
  makeStatusColumn,
  smartHumanizeLabel,
} from '@/core';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';

/**
 * Pure builder function for Automated Salary Appraisals list table configuration.
 *
 * Direct access to provided list API response contract with zero fallbacks.
 */
export const buildAutomatedSalaryAppraisalTableConfig = () => {
  const columns = [
    makeEmployeeColumn({
      underlineOnHover: true,
    }),
    makeBadgeColumn({
      key: 'appraisal_type',
      label: 'Type',
      variant: (_, row) => {
        const type = String(row?.appraisal_type || '').toLowerCase();
        return type === 'increment' ? 'success' : type === 'decrement' ? 'danger' : 'secondary';
      },
      icon: (_, row) => {
        const type = String(row?.appraisal_type || '').toLowerCase();
        return type === 'increment'
          ? 'solar:arrow-up-linear'
          : type === 'decrement'
            ? 'solar:arrow-down-linear'
            : 'solar:transfer-horizontal-linear';
      },
      getValue: (row) => {
        const type = String(row?.appraisal_type || '').toLowerCase();
        if (type === 'increment') return 'Increment';
        if (type === 'decrement') return 'Decrement';
        return smartHumanizeLabel(row?.appraisal_type_display || row?.appraisal_type);
      },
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
        const type = String(row?.appraisal_type || '').toLowerCase();
        return type === 'increment' ? 'success' : type === 'decrement' ? 'danger' : 'secondary';
      },
      getValue: (row, value) => {
        const num = Number(value ?? 0);
        const type = String(row?.appraisal_type || '').toLowerCase();
        return type === 'decrement' ? -Math.abs(num) : num;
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
      key: 'is_applied',
      label: 'Applied',
      getValue: (_, value) => (value ? 'applied' : 'pending_application'),
    }),
    makeStatusColumn({
      key: 'auto_created_approval_status',
      displayKey: null,
    }),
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
