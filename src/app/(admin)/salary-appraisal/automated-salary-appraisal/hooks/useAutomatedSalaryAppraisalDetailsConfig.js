import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDateText from '@/utils/formatDateText';

/**
 * Pure function to build automated salary appraisal details sections
 *
 * @param {object} details - Appraisal record data
 * @returns {Array} List of section configurations
 */
export const buildAutomatedSalaryAppraisalDetailsSections = (details = {}) => {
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
          label: 'Appraisal Cycle',
          value: details?.evaluation_cycle || details?.policy_details?.cycle_name || 'Standard Automated Appraisal Cycle',
        },
      ],
    },
  ];
};

/**
 * Declarative details sections hook
 */
export const useAutomatedSalaryAppraisalDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildAutomatedSalaryAppraisalDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useAutomatedSalaryAppraisalDetailsConfig;
