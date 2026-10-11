import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDateText from '@/utils/formatDateText';

/**
 * Pure function to build salary increment details sections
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
          type: 'badge',
          badgeBg: emp.employee_status === 'Active' ? 'success' : 'secondary',
        },
      ],
    },
    {
      title: 'Timeline & Lifecycle Status',
      titleIcon: 'solar:calendar-date-broken',
      xl: 6,
      fields: [
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'badge',
          badgeBg: 'info',
        },
        {
          label: 'Applied Status',
          value: details?.is_applied
            ? `Applied ${details?.applied_at ? `on ${formatDateText(details.applied_at)}` : ''}`
            : 'Pending Application',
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
          label: 'Created By HR',
          value: details?.created_by_hr ? 'Yes' : 'No',
        },
        {
          label: 'Remarks',
          value: details?.remarks || 'No remarks provided.',
        },
      ],
    },
    {
      title: 'Salary Appraisal Breakdown',
      titleIcon: 'solar:wallet-money-broken',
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
 * Declarative details sections hook
 */
export const useSalaryIncrementDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildSalaryIncrementDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useSalaryIncrementDetailsConfig;
