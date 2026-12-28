import { formatCurrency, formatDateText } from '@/core';
import { HR_SALARY_APPRAISAL_CONFIG } from './module.config';
import { actionTypeMeta, salaryDirectionMeta, workflowStatusVariant } from '../utils/actionTypes';

export const HR_SALARY_APPRAISAL_DETAILS_ACTIONS = HR_SALARY_APPRAISAL_CONFIG.detailsActions;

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
  const salaryUnchanged = !isIncrement && !isDecrement;
  const action = actionTypeMeta(details?.action_type, details?.action_type_display);
  const salaryDirection = salaryDirectionMeta(
    details?.appraisal_type,
    details?.appraisal_type_display
  );

  const currentSalaryNum = Number(details?.current_salary || 0);
  const finalSalaryNum = Number(details?.final_salary || 0);
  const deltaAmount = Math.abs(finalSalaryNum - currentSalaryNum);
  const changePct = parseFloat(details?.change_by || 0);

  return [
    {
      title: 'Appraisal & Financial Highlights',
      titleIcon: 'solar:wallet-money-broken',
      guideAnchor: 'hr-salary-appraisal/detail.financial',
      collapsible: true,
      defaultCollapsed: false,
      xl: 12,
      fields: [
        {
          label: 'Action Type',
          value: action.label,
          type: 'badge',
          badgeBg: action.color,
          xl: 2,
        },
        {
          label: 'Current Base Salary',
          value: formatCurrency(currentSalaryNum),
          type: 'code',
          xl: 2,
        },
        {
          label: 'Salary Change',
          value: salaryDirection.label,
          type: 'badge',
          badgeBg: salaryDirection.color,
          xl: 2,
        },
        {
          label: 'Adjustment Rate',
          value: salaryUnchanged ? 'No change' : `${salaryDirection.sign}${changePct.toFixed(2)}%`,
          type: 'badge',
          badgeBg: isIncrement ? 'primary' : isDecrement ? 'warning' : 'secondary',
          xl: 2,
        },
        {
          label: 'Adjustment Delta',
          value: salaryUnchanged ? '—' : `${salaryDirection.sign}${formatCurrency(deltaAmount)}`,
          type: 'code',
          xl: 2,
        },
        {
          label: 'Final Approved Salary',
          value: formatCurrency(finalSalaryNum),
          type: 'code',
          xl: 2,
        },
      ],
    },
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'hr-salary-appraisal/detail.profile',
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
          value: details?.company_details?.name,
        },
        {
          label: 'Department',
          value: emp.employee_department_name || details?.current_department_details?.name,
        },
        {
          label: 'Designation',
          value: emp.employee_designation_name || details?.current_designation_details?.title,
        },
        {
          label: 'Employee Status',
          value: emp.employee_status,
          type: 'status',
        },
      ],
    },
    {
      title: 'Timeline & Policy Details',
      titleIcon: 'solar:calendar-date-broken',
      guideAnchor: 'hr-salary-appraisal/detail.timeline',
      collapsible: true,
      defaultCollapsed: false,
      xl: 6,
      fields: [
        {
          label: 'Approval Status',
          value: details?.approval_status || details?.auto_created_approval_status || undefined,
          status_display: details?.approval_status ? details?.approval_status_display : undefined,
          type: 'status',
          hidden: !details?.approval_status && details?.auto_created === false,
        },
        {
          label: 'Workflow Status',
          value: details?.workflow_status || (details?.is_applied ? 'applied' : 'scheduled'),
          variant: details?.workflow_status
            ? workflowStatusVariant(details.workflow_status)
            : workflowStatusVariant(details?.is_applied ? 'applied' : 'scheduled'),
          type: 'status',
        },
        {
          label: 'Applied Status',
          value: details?.is_applied ? 'Applied' : 'Pending Application',
          type: 'status',
        },
        {
          label: 'Effective From',
          value: details?.effective_from || undefined,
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
        {
          label: 'Supporting Document',
          value: details?.document || null,
          type: 'download',
          hidden: !details?.document,
          xl: 12,
        },
      ],
    },
  ];
};

/**
 * Detail Page Configuration: Employee Promotion and Appraisals
 *
 * Single source of truth for details page actions, title, subtitle, status, and sections schema.
 */
export const HR_SALARY_APPRAISAL_DETAIL_CONFIG = {
  guideId: 'hr-salary-appraisal/detail',

  // Actions covered by the details page (Single Source of Truth)
  actions: HR_SALARY_APPRAISAL_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    if (!emp) return 'Salary Appraisal Details';
    return emp.employee_id
      ? `${emp.employee_full_name || 'Salary Appraisal'} (${emp.employee_id})`
      : emp.employee_full_name || 'Salary Appraisal';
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
      const pct =
        (isIncrement || isDecrement) && record.change_by
          ? ` (${prefix}${Math.abs(numPct).toFixed(2)}%)`
          : '';
      return `Current: ${current} • Proposed: ${proposed}${pct}`;
    }
    const emp = record?.employee_details;
    return emp?.employee_id ? `Salary Appraisal • ID: ${emp.employee_id}` : 'Salary Appraisal';
  },

  // Direct Status resolver
  status: (record) => {
    if (record?.approval_status) return record.approval_status;
    if (record?.workflow_status) return record.workflow_status;
    if (record?.is_applied) return 'applied';
    if (record?.auto_created === false) return 'scheduled';

    const approvalStatus = record?.auto_created_approval_status;
    if (approvalStatus) {
      const normalized = String(approvalStatus).trim().toLowerCase();
      if (
        normalized.includes('pending') ||
        normalized.includes('reject') ||
        normalized.includes('cancel')
      ) {
        return approvalStatus;
      }
      if (record?.is_applied === false) {
        return 'scheduled';
      }
      return approvalStatus;
    }

    if (record?.is_applied === false) {
      return 'scheduled';
    }

    return record?.status;
  },

  status_display: (record) =>
    record?.approval_status ? record?.approval_status_display : undefined,

  signatoryStatus: (record) => record?.approval_status || '',

  // Declarative Details Sections Schema
  sections: (record) => buildHrSalaryAppraisalDetailsSections(record),
};

export const detailConfig = HR_SALARY_APPRAISAL_DETAIL_CONFIG;
export default HR_SALARY_APPRAISAL_DETAIL_CONFIG;
