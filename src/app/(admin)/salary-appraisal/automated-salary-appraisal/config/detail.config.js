import { formatCurrency, formatDateText } from '@/core';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from './module.config';

export const AUTOMATED_SALARY_APPRAISAL_DETAILS_ACTIONS =
  AUTOMATED_SALARY_APPRAISAL_CONFIG.detailsActions.map((act) =>
    act === 'approve' ? { key: act, confirm: false } : act
  );

/**
 * Detail Page Configuration: Automated Salary Appraisal
 *
 * Single source of truth for details page actions, title, subtitle, status, and sections.
 * Clean, direct field access based strictly on the API response contract with zero fallbacks.
 */
export const AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG = {
  guideId: 'auto-created-appraisals/detail',

  // Actions covered by the details page (Single Source of Truth from module.config.js)
  actions: AUTOMATED_SALARY_APPRAISAL_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) =>
    record?.employee_details
      ? `${record.employee_details.employee_full_name} (${record.employee_details.employee_id})`
      : '',

  // Direct Subtitle resolver
  subtitle: (record) =>
    record?.company_details
      ? `${record.company_details.name} • ${record.appraisal_type_display}: ${record.change_by}%`
      : '',

  // Direct Status resolver
  status: (record) => record?.auto_created_approval_status,

  // Declarative Details Sections Schema
  sections: (record) => {
    if (!record) return [];

    const emp = record?.employee_details || {};
    const isIncrement = record.appraisal_type === 'increment';
    const isDecrement = record.appraisal_type === 'decrement';
    const currentSalaryNum = Number(record.current_salary || 0);
    const finalSalaryNum = Number(record.final_salary || 0);
    const deltaAmount = Math.abs(finalSalaryNum - currentSalaryNum);
    const changePct = Number(record.change_by || 0);

    return [
      {
        title: 'Appraisal & Financial Highlights',
        titleIcon: 'solar:wallet-money-broken',
        guideAnchor: 'auto-created-appraisals/detail.financial',
        collapsible: true,
        defaultCollapsed: false,
        fields: [
          {
            label: 'Current Base Salary',
            value: formatCurrency(record.current_salary),
            type: 'code',
            xl: 3,
          },
          {
            label: 'Appraisal Type',
            value: record.appraisal_type_display,
            type: 'badge',
            badgeBg: isIncrement ? 'success' : isDecrement ? 'danger' : 'secondary',
            xl: 2,
          },
          {
            label: 'Adjustment Rate',
            value: `${isIncrement ? '+' : isDecrement ? '-' : ''}${changePct.toFixed(2)}%`,
            type: 'badge',
            badgeBg: isIncrement ? 'primary' : 'warning',
            xl: 2,
          },
          {
            label: 'Adjustment Delta',
            value: `${isIncrement ? '+' : '-'}${formatCurrency(deltaAmount)}`,
            type: 'code',
            xl: 2,
          },
          {
            label: 'Final Approved Salary',
            value: formatCurrency(record.final_salary),
            type: 'code',
            xl: 3,
          },
          {
            label: 'Applied Status',
            value: record.is_applied ? 'Applied' : 'Pending',
            variant: record.is_applied ? 'success' : 'secondary',
            type: 'status',
            xl: 2,
          },
        ],
      },
      {
        title: 'Employee Profile',
        titleIcon: 'solar:user-id-broken',
        guideAnchor: 'auto-created-appraisals/detail.profile',
        collapsible: true,
        defaultCollapsed: false,
        xl: 6,
        fields: [
          {
            label: 'Full Name',
            value: emp.employee_full_name,
            fwSemibold: true,
          },
          {
            label: 'Employee ID',
            value: emp.employee_id,
            fontMonospace: true,
          },
          {
            label: 'Company',
            value: record?.company_details?.name,
          },
          {
            label: 'Department',
            value: emp.employee_department_name,
          },
          {
            label: 'Designation',
            value: emp.employee_designation_name,
          },
          {
            label: 'Employee Status',
            value: emp.employee_status,
            type: 'badge',
            badgeBg: emp.employee_status === 'Active' ? 'success' : 'secondary',
          },
        ],
      },
      {
        title: 'Timeline & Policy Details',
        titleIcon: 'solar:calendar-date-broken',
        guideAnchor: 'auto-created-appraisals/detail.timeline',
        collapsible: true,
        defaultCollapsed: false,
        xl: 6,
        fields: [
          {
            label: 'Approval Status',
            value: record.auto_created_approval_status,
            type: 'status',
          },
          {
            label: 'Effective From',
            value: formatDateText(record.effective_from),
          },
          {
            label: 'Effective To',
            value: formatDateText(record.effective_to),
          },
          {
            label: 'Policy Excluded',
            value: record.is_skipped_from_policy ? 'Yes' : 'No',
            type: 'badge',
            badgeBg: record.is_skipped_from_policy ? 'warning' : 'secondary',
          },
          {
            label: 'Created At',
            value: formatDateText(record.created_at),
          },
          {
            label: 'Applied At',
            value: formatDateText(record.applied_at),
          },
        ],
      },
    ];
  },
};

export const detailConfig = AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG;
export default AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG;
