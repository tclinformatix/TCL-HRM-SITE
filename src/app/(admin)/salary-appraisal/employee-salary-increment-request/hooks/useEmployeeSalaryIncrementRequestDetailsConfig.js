import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDateText from '@/utils/formatDateText';

/**
 * Pure function to build salary increment request details sections
 *
 * @param {object} details - Request record data
 * @returns {Array} List of section configurations
 */
export const buildEmployeeSalaryIncrementRequestDetailsSections = (details = {}) => {
  const employee = details?.employee_details;
  const currentBaseSalary = details?.current_salary ? parseFloat(details.current_salary) : 0;
  const incrementPct = details?.increment_percentage ? parseFloat(details.increment_percentage) : 0;
  const incrementAmt = details?.final_increment ? parseFloat(details.final_increment) : 0;
  const finalSalary = details?.final_salary ? parseFloat(details.final_salary) : 0;

  return [
    {
      title: 'Employee Overview',
      titleIcon: 'solar:user-broken',
      xl: 6,
      fields: [
        {
          label: 'Employee Name',
          value: employee?.employee_full_name || '—',
          fwSemibold: true,
        },
        {
          label: 'Employee ID',
          value: employee?.employee_id || '—',
          fontMonospace: true,
        },
        {
          label: 'Current Designation',
          value: details?.current_designation_details?.title || employee?.employee_designation_name || '—',
        },
        {
          label: 'Current Department',
          value: details?.current_department_details?.name || employee?.employee_department_name || '—',
        },
      ],
    },
    {
      title: 'Request Information & Status',
      titleIcon: 'solar:info-circle-broken',
      xl: 6,
      fields: [
        {
          label: 'Status',
          value: details?.status,
          status_display: details?.status_display,
          type: 'status',
        },
        {
          label: 'Origin / Submitter',
          value: details?.created_by_hr ? 'Created by HR' : 'Self-Requested',
        },
        {
          label: 'Application State',
          value: details?.is_applied ? 'applied' : 'pending_application',
          status_display: details?.is_applied ? 'Applied to Payroll' : 'Pending Payroll Application',
          type: 'status',
        },
        ...(details?.is_applied && details?.applied_at
          ? [
              {
                label: 'Applied At',
                value: formatDateText(details.applied_at),
                fontMonospace: true,
              },
            ]
          : []),
      ],
    },
    {
      title: 'Increment & Financial Details',
      titleIcon: 'solar:dollar-minimalistic-broken',
      xl: 12,
      fields: [
        {
          label: 'Current Base Salary',
          value: formatCurrency(currentBaseSalary),
          type: 'code',
          xl: 3,
        },
        {
          label: 'Increment Percentage',
          value: `+${incrementPct.toFixed(2)}%`,
          type: 'badge',
          badgeBg: 'success',
          xl: 3,
        },
        {
          label: 'Monthly Adjustment Amount',
          value: `+${formatCurrency(incrementAmt)}`,
          xl: 3,
        },
        {
          label: 'Proposed Final Salary',
          value: formatCurrency(finalSalary),
          type: 'code',
          xl: 3,
        },
        {
          label: 'Effective Start Date',
          value: details?.effective_from ? formatDateText(details.effective_from) : '—',
          type: 'date',
          xl: 6,
        },
        {
          label: 'Effective End Date',
          value: details?.effective_to ? formatDateText(details.effective_to) : 'Ongoing duration',
          xl: 6,
        },
        {
          label: 'Request Remarks / Rationale',
          value: details?.remarks || 'No remarks provided.',
          xl: 12,
        },
      ],
    },
  ];
};

/**
 * Declarative details sections hook
 */
export const useEmployeeSalaryIncrementRequestDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildEmployeeSalaryIncrementRequestDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useEmployeeSalaryIncrementRequestDetailsConfig;
