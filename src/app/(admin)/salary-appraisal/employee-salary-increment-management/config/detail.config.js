import {
  formatCurrency,
  formatDateText,
  StatusBadge,
} from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from './module.config';

export const EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAILS_ACTIONS =
  EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.detailsActions;

/**
 * Pure function to build salary increment details sections schema.
 * Re-exported for backward compatibility with unit tests.
 *
 * @param {object} details - Increment record data
 * @returns {Array} List of section configurations
 */
export const buildSalaryIncrementDetailsSections = (details = {}) => {
  const emp = details?.employee_details || {};
  const currentBaseSalary =
    details?.current_salary != null ? Number(details.current_salary) : null;
  const incrementPct =
    details?.increment_percentage != null
      ? Number(details.increment_percentage)
      : null;
  const incrementAmt =
    details?.final_increment != null ? Number(details.final_increment) : null;
  const finalSalary =
    details?.final_salary != null ? Number(details.final_salary) : null;

  return [
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-salary-increment-management/detail.profile',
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
      title: 'Timeline & Lifecycle Status',
      titleIcon: 'solar:calendar-date-broken',
      guideAnchor: 'employee-salary-increment-management/detail.timeline',
      collapsible: true,
      defaultCollapsed: false,
      xl: 6,
      fields: [
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          variant:
            details?.status === 'approved'
              ? 'success'
              : details?.status === 'cancelled' || details?.status === 'rejected'
              ? 'danger'
              : 'info',
          type: 'status',
        },
        {
          label: 'Applied Status',
          value: details?.is_applied
            ? `Applied ${details?.applied_at ? `on ${formatDateText(details.applied_at)}` : ''}`
            : 'Pending',
          variant: details?.is_applied ? 'success' : 'secondary',
          type: 'status',
        },
        {
          label: 'Effective From',
          value: details?.effective_from || null,
          type: 'date',
        },
        {
          label: 'Effective To',
          value: details?.effective_to ? formatDateText(details.effective_to) : 'Indefinite duration',
        },
        {
          label: 'Created By HR',
          value: details?.created_by_hr ? 'Yes' : 'No',
        },
        {
          label: 'Supporting Document',
          value: details?.document || null,
          type: 'download',
          hidden: !details?.document,
          xl: 12,
        },
        ...(details?.remarks
          ? [
              {
                label: 'Remarks',
                value: details.remarks,
                type: 'textBlock',
                xl: 12,
              },
            ]
          : []),
      ],
    },
    {
      title: 'Salary Appraisal Breakdown',
      titleIcon: 'solar:wallet-money-broken',
      guideAnchor: 'employee-salary-increment-management/detail.breakdown',
      collapsible: true,
      defaultCollapsed: false,
      xl: 12,
      fields: [
        {
          label: 'Current Base Salary',
          value: currentBaseSalary != null ? formatCurrency(currentBaseSalary) : null,
          type: 'code',
          xl: 3,
        },
        {
          label: 'Increment Rate',
          value: incrementPct != null ? `+${incrementPct.toFixed(2)}%` : null,
          type: 'badge',
          badgeBg: 'primary',
          xl: 3,
        },
        {
          label: 'Increment Amount',
          value: incrementAmt != null ? `+${formatCurrency(incrementAmt)}` : null,
          xl: 3,
        },
        {
          label: 'Final Proposed Salary',
          value: finalSalary != null ? formatCurrency(finalSalary) : null,
          type: 'code',
          xl: 3,
        },
      ],
    },
  ];
};

/**
 * Detail Page Configuration: Employee Salary Increment Management
 *
 * Single source of truth for details page actions, title, subtitle, status, stats, and sections.
 * Clean, direct field access based strictly on the API response contract.
 */
export const EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG = {
  guideId: 'employee-salary-increment-management/detail',
  statsGuideAnchor: 'employee-salary-increment-management/detail.stats',

  // Actions covered by the details page (Single Source of Truth)
  actions: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    return emp?.employee_full_name
      ? `${emp.employee_full_name} (${emp.employee_id})`
      : 'Salary Increment Details';
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    if (!record?.current_salary) return '';
    const current = formatCurrency(record.current_salary);
    const proposed = formatCurrency(record.final_salary);
    const pct = record.increment_percentage ? ` (+${parseFloat(record.increment_percentage).toFixed(2)}%)` : '';
    return `Current: ${current} • Proposed: ${proposed}${pct}`;
  },

  // Direct Status resolver
  status: (record) => record?.status_display || record?.status,

  // Summary Stat Cards
  stats: [
    {
      label: 'Current Base Salary',
      icon: 'solar:wallet-money-broken',
      value: (record) => formatCurrency(record?.current_salary),
      variant: 'secondary',
    },
    {
      label: 'Increment Rate',
      icon: 'solar:graph-up-broken',
      value: (record) =>
        record?.increment_percentage != null
          ? `+${Number(record.increment_percentage).toFixed(2)}%`
          : null,
      variant: 'primary',
    },
    {
      label: 'Final Proposed Salary',
      icon: 'solar:dollar-minimalistic-broken',
      value: (record) => formatCurrency(record?.final_salary),
      variant: 'success',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status_display || record?.status} />,
    },
  ],

  // Declarative Details Sections Schema
  sections: (record) => buildSalaryIncrementDetailsSections(record),
};

export const detailConfig = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG;
export default EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG;
