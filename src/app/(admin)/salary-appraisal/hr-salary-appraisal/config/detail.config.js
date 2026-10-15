import { DETAILS_ACTIONS } from '@/core';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDateText from '@/utils/formatDateText';

const { EDIT, DELETE, APPROVE, REJECT, HISTORY } = DETAILS_ACTIONS;

/**
 * Pure function to build salary appraisal details sections schema.
 * Re-exported for backward compatibility with existing unit tests.
 *
 * @param {object} details - Appraisal record data
 * @returns {Array} List of section configurations
 */
export const buildHrSalaryAppraisalDetailsSections = (details = {}) => {
  const emp = details?.employee_details || {};
  const isIncrement = (details?.appraisal_type || '').toLowerCase() === 'increment';
  const isDecrement = (details?.appraisal_type || '').toLowerCase() === 'decrement';

  const currentSalaryNum = Number(details?.current_salary || 0);
  const finalSalaryNum = Number(details?.final_salary || 0);
  const deltaAmount = Math.abs(finalSalaryNum - currentSalaryNum);
  const changePct = parseFloat(details?.change_by || 0);

  return [
    {
      title: 'Appraisal & Financial Highlights',
      titleIcon: 'solar:wallet-money-broken',
      collapsible: true,
      defaultCollapsed: false,
      xl: 12,
      fields: [
        {
          label: 'Current Base Salary',
          value: formatCurrency(currentSalaryNum),
          type: 'code',
          xl: 3,
        },
        {
          label: 'Appraisal Type',
          value: isIncrement ? 'Increment' : isDecrement ? 'Decrement' : details?.appraisal_type_display || '—',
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
          value: formatCurrency(finalSalaryNum),
          type: 'code',
          xl: 3,
        },
      ],
    },
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      collapsible: true,
      defaultCollapsed: false,
      xl: 6,
      fields: [
        {
          label: 'Full Name',
          value: emp.employee_full_name || '—',
          fwSemibold: true,
        },
        {
          label: 'Employee ID',
          value: emp.employee_id || '—',
          fontMonospace: true,
        },
        {
          label: 'Company',
          value: details?.company_details?.name || '—',
        },
        {
          label: 'Department',
          value: emp.employee_department_name || details?.current_department_details?.name || '—',
        },
        {
          label: 'Designation',
          value: emp.employee_designation_name || details?.current_designation_details?.title || '—',
        },
        {
          label: 'Employee Status',
          value: emp.employee_status || 'Active',
          type: 'badge',
          badgeBg: emp.employee_status === 'Active' ? 'success' : 'secondary',
        },
      ],
    },
    {
      title: 'Timeline & Policy Details',
      titleIcon: 'solar:calendar-date-broken',
      collapsible: true,
      defaultCollapsed: false,
      xl: 6,
      fields: [
        {
          label: 'Approval Status',
          value: details?.auto_created_approval_status || 'Pending',
          type: 'badge',
          badgeBg:
            details?.auto_created_approval_status === 'Approved'
              ? 'success'
              : details?.auto_created_approval_status === 'Rejected'
              ? 'danger'
              : 'warning',
        },
        {
          label: 'Applied Status',
          value: details?.is_applied ? 'Applied' : 'Pending Application',
          type: 'badge',
          badgeBg: details?.is_applied ? 'success' : 'secondary',
        },
        {
          label: 'Effective From',
          value: details?.effective_from ? formatDateText(details.effective_from) : '—',
          type: 'date',
        },
        {
          label: 'Effective To',
          value: details?.effective_to ? formatDateText(details.effective_to) : 'Indefinite duration',
        },
        {
          label: 'Policy Excluded',
          value: details?.is_skipped_from_policy ? 'Yes (Skipped from Policy)' : 'No',
          type: 'badge',
          badgeBg: details?.is_skipped_from_policy ? 'warning' : 'secondary',
        },
        {
          label: 'Creation Mode',
          value: details?.auto_created ? 'Auto Created' : 'Manual Entry',
        },
      ],
    },
  ];
};

/**
 * Detail Page Configuration: Employee Salary Appraisal Management
 *
 * Single source of truth for details page actions, title, subtitle, status, and sections schema.
 */
export const HR_SALARY_APPRAISAL_DETAIL_CONFIG = {
  // Actions covered by the details page
  actions: [
    EDIT,
    DELETE,
    APPROVE,
    REJECT,
    HISTORY,
  ],

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    return emp
      ? `${emp.employee_full_name || 'Salary Appraisal'} (${emp.employee_id || '—'})`
      : 'Salary Appraisal Details';
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    if (record?.current_salary && record?.final_salary) {
      const current = formatCurrency(record.current_salary);
      const proposed = formatCurrency(record.final_salary);
      const numPct = parseFloat(record.change_by || 0);
      const isIncrement = (record.appraisal_type || '').toLowerCase() === 'increment';
      const isDecrement = (record.appraisal_type || '').toLowerCase() === 'decrement';
      const prefix = isIncrement ? '+' : isDecrement ? '-' : '';
      const pct = record.change_by ? ` (${prefix}${Math.abs(numPct).toFixed(2)}%)` : '';
      return `Current: ${current} • Proposed: ${proposed}${pct}`;
    }
    const emp = record?.employee_details;
    return `Salary Appraisal • ID: ${emp?.employee_id || '—'}`;
  },

  // Direct Status resolver
  status: (record) =>
    record?.is_applied !== undefined
      ? record.is_applied
        ? 'applied'
        : 'scheduled'
      : record?.auto_created_approval_status || record?.status,

  // Declarative Details Sections Schema
  sections: (record) => buildHrSalaryAppraisalDetailsSections(record),
};

export const detailConfig = HR_SALARY_APPRAISAL_DETAIL_CONFIG;
export default HR_SALARY_APPRAISAL_DETAIL_CONFIG;
