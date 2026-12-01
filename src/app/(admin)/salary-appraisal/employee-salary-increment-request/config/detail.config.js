import { formatCurrency, formatDateText } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from './module.config';

export const EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAILS_ACTIONS =
  EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.detailsActions;

/**
 * Detail Page Configuration: My Salary Increment Requests
 *
 * Single source of truth for details page actions, title, subtitle, status, and sections.
 * Clean, direct field access based strictly on the API response contract with zero fallbacks.
 */
export const EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG = {
  guideId: 'employee-salary-increment-request/detail',

  // Actions covered by the details page (Single Source of Truth)
  actions: EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) =>
    record?.employee_details
      ? `${record.employee_details.employee_full_name} (${record.employee_details.employee_id})`
      : '',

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
  sections: (record) => {
    if (!record) return [];

    const employee = record?.employee_details;
    const currentBaseSalary = record?.current_salary != null ? Number(record.current_salary) : null;
    const incrementPct = record?.increment_percentage != null ? Number(record.increment_percentage) : null;
    const incrementAmt = record?.final_increment != null ? Number(record.final_increment) : null;
    const finalSalary = record?.final_salary != null ? Number(record.final_salary) : null;

    return [
      {
        title: 'Employee Overview',
        titleIcon: 'solar:user-broken',
        guideAnchor: 'employee-salary-increment-request/detail.employee',
        collapsible: true,
        defaultCollapsed: false,
        fields: [
          {
            label: 'Employee Name',
            value: employee?.employee_full_name,
            fwSemibold: true,
            xl: 3,
          },
          {
            label: 'Employee ID',
            value: employee?.employee_id,
            fontMonospace: true,
            type: 'code',
            xl: 3,
          },
          {
            label: 'Current Designation',
            value: record?.current_designation_details?.title || employee?.employee_designation_name,
            xl: 3,
          },
          {
            label: 'Current Department',
            value: record?.current_department_details?.name || employee?.employee_department_name,
            xl: 3,
          },
        ],
      },
      {
        title: 'Request Information & Status',
        titleIcon: 'solar:info-circle-broken',
        guideAnchor: 'employee-salary-increment-request/detail.status',
        collapsible: true,
        defaultCollapsed: false,
        fields: [
          {
            label: 'Request Status',
            value: record?.status_display || record?.status,
            type: 'badge',
            badgeBg:
              record?.status === 'approved'
                ? 'success'
                : record?.status === 'cancelled' || record?.status === 'rejected'
                ? 'danger'
                : 'warning',
            xl: 3,
          },
          {
            label: 'Origin / Submitter',
            value: record?.created_by_hr ? 'Created by HR' : 'Self-Requested',
            type: 'badge',
            badgeBg: record?.created_by_hr ? 'info' : 'secondary',
            xl: 3,
          },
          {
            label: 'Payroll Application State',
            value: record?.is_applied ? 'applied' : 'pending_application',
            status_display: record?.is_applied ? 'Applied to Payroll' : 'Pending Payroll Application',
            type: 'status',
            xl: 3,
          },
          {
            label: 'Request Submission Date',
            value: record?.created_at || null,
            type: 'date',
            xl: 3,
          },
          ...(record?.is_applied && record?.applied_at
            ? [
                {
                  label: 'Applied to Payroll At',
                  value: formatDateText(record.applied_at),
                  fontMonospace: true,
                  xl: 3,
                },
              ]
            : []),
        ],
      },
      {
        title: 'Increment & Financial Details',
        titleIcon: 'solar:wallet-money-broken',
        guideAnchor: 'employee-salary-increment-request/detail.financial',
        collapsible: true,
        defaultCollapsed: false,
        fields: [
          {
            label: 'Current Base Salary',
            value: currentBaseSalary != null ? formatCurrency(currentBaseSalary) : null,
            type: 'code',
            xl: 3,
          },
          {
            label: 'Increment Percentage',
            value: incrementPct != null ? `+${incrementPct.toFixed(2)}%` : null,
            type: 'badge',
            badgeBg: 'success',
            xl: 3,
          },
          {
            label: 'Monthly Adjustment Amount',
            value: incrementAmt != null ? `+${formatCurrency(incrementAmt)}` : null,
            xl: 3,
          },
          {
            label: 'Proposed Final Salary',
            value: finalSalary != null ? formatCurrency(finalSalary) : null,
            type: 'code',
            xl: 3,
          },
          {
            label: 'Effective Start Date',
            value: record?.effective_from || null,
            type: 'date',
            xl: 6,
          },
          {
            label: 'Effective End Date',
            value: record?.effective_to ? formatDateText(record.effective_to) : 'Ongoing duration',
            xl: 6,
          },
          ...(record?.remarks
            ? [
                {
                  label: 'Request Remarks / Rationale',
                  value: record.remarks,
                  type: 'textBlock',
                  xl: 12,
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG;
