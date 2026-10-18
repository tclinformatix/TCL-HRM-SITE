import { DETAILS_ACTIONS } from '@/core';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDateText from '@/utils/formatDateText';

const { EDIT, SUBMIT, CANCEL, HISTORY } = DETAILS_ACTIONS;

/**
 * Pure function to build salary increment details sections schema.
 * Re-exported for backward compatibility with unit tests.
 *
 * @param {object} details - Increment record data
 * @returns {Array} List of section configurations
 */
export const buildSalaryIncrementDetailsSections = (details = {}) => {
  const emp = details?.employee_details || {};
  const currentBaseSalary = details?.current_salary ? parseFloat(details.current_salary) : 0;
  const incrementPct = details?.increment_percentage ? parseFloat(details.increment_percentage) : 0;
  const incrementAmt = details?.final_increment ? parseFloat(details.final_increment) : 0;
  const finalSalary = details?.final_salary ? parseFloat(details.final_salary) : 0;

  return [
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
          type: 'status',
        },
      ],
    },
    {
      title: 'Timeline & Lifecycle Status',
      titleIcon: 'solar:calendar-date-broken',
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
            : 'Pending Application',
          variant: details?.is_applied ? 'success' : 'secondary',
          type: 'status',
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
          label: 'Created By HR',
          value: details?.created_by_hr ? 'Yes' : 'No',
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
      collapsible: true,
      defaultCollapsed: false,
      xl: 12,
      fields: [
        {
          label: 'Current Base Salary',
          value: formatCurrency(currentBaseSalary),
          type: 'code',
          xl: 3,
        },
        {
          label: 'Increment Rate',
          value: `+${incrementPct.toFixed(2)}%`,
          type: 'badge',
          badgeBg: 'primary',
          xl: 3,
        },
        {
          label: 'Increment Amount',
          value: `+${formatCurrency(incrementAmt)}`,
          xl: 3,
        },
        {
          label: 'Final Proposed Salary',
          value: formatCurrency(finalSalary),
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
 * Single source of truth for details page actions, title, subtitle, status, and sections.
 * Clean, direct field access based strictly on the API response contract.
 */
export const EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG = {
  // Actions covered by the details page
  actions: [
    EDIT,
    SUBMIT,
    CANCEL,
    HISTORY,
  ],

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    return emp
      ? `${emp.employee_full_name || 'Salary Increment'} (${emp.employee_id || '—'})`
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

  // Declarative Details Sections Schema
  sections: (record) => buildSalaryIncrementDetailsSections(record),
};

export const detailConfig = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG;
export default EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG;
