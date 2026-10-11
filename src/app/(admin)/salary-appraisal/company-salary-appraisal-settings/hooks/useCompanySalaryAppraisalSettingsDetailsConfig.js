import { useMemo } from 'react';
import { getMonthName } from '../utils/companySalaryAppraisalSettingsApi';

/**
 * Pure function to build salary appraisal settings details sections
 *
 * @param {object} details - Setting record data
 * @returns {Array} List of section configurations
 */
export const buildCompanySalaryAppraisalSettingsDetailsSections = (details = {}) => {
  const companyName = details?.company_name || details?.company_details?.name || '—';
  const policyVal = details?.policy !== undefined && details?.policy !== null ? parseFloat(details.policy) : null;
  const policyFormatted = policyVal !== null && !isNaN(policyVal) ? `${policyVal.toFixed(2)}%` : '0.00%';
  const monthName = getMonthName(details?.month);
  const day = details?.date !== undefined && details?.date !== null ? details.date : '—';
  const exemptCount =
    details?.skip_employees_count ??
    (Array.isArray(details?.skip_employees_details)
      ? details.skip_employees_details.length
      : Array.isArray(details?.skip_employees)
      ? details.skip_employees.length
      : 0);

  return [
    {
      title: 'Appraisal Policy & Schedule',
      titleIcon: 'solar:settings-minimalistic-broken',
      fields: [
        {
          label: 'Company',
          value: companyName,
        },
        {
          label: 'Appraisal Policy',
          value: policyFormatted,
          type: 'badge',
          badgeBg: 'primary',
        },
        {
          label: 'Execution Schedule',
          value: `${monthName} • Day ${day}`,
        },
        {
          label: 'Execution Month',
          value: monthName,
        },
        {
          label: 'Execution Day of Month',
          value: `Day ${day}`,
          type: 'code',
        },
        {
          label: 'Exempted Employees',
          value: `${exemptCount} ${exemptCount === 1 ? 'employee' : 'employees'} exempted from auto-runs`,
          type: 'badge',
          badgeBg: exemptCount > 0 ? 'warning' : 'secondary',
        },
      ],
    },
  ];
};

/**
 * Declarative details sections hook
 */
export const useCompanySalaryAppraisalSettingsDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildCompanySalaryAppraisalSettingsDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useCompanySalaryAppraisalSettingsDetailsConfig;
