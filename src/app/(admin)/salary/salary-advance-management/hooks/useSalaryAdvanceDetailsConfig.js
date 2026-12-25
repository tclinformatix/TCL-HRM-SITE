import { useMemo } from 'react';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

/**
 * Pure function to build salary advance details section configurations from record data.
 * Can be consumed standalone or inside the React hook.
 *
 * @param {object} details - Salary advance record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildSalaryAdvanceDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const creator = details?.created_by_info || {};

  const totalAmount = parseFloat(details?.advance_amount) || 0;
  const totalRecovered = parseFloat(details?.total_recovered) || 0;
  const recoveryProgress = totalAmount > 0 ? ((totalRecovered / totalAmount) * 100).toFixed(1) : '0';

  const sections = [
    // 1. Employee Profile
    {
      title: 'Employee Information',
      titleIcon: 'solar:user-id-broken',
      fields: [
        {
          label: 'Employee Name',
          value: employee?.employee_full_name || details?.employee_name || '—',
        },
        {
          label: 'Employee ID',
          value: employee?.employee_id || details?.employee || '—',
          type: 'code',
        },
        {
          label: 'Designation',
          value: employee?.designation || employee?.employee_designation || '—',
        },
        {
          label: 'Department',
          value: employee?.department || employee?.employee_department || '—',
        },
        {
          label: 'Company',
          value: employee?.company_name || '—',
        },
      ],
    },

    // 2. Advance Details
    {
      title: 'Advance Details',
      titleIcon: 'solar:hand-money-broken',
      fields: [
        {
          label: 'Advance Amount',
          value: details?.advance_amount,
          type: 'currency',
        },
        {
          label: 'Advance Date',
          value: details?.advance_date,
          type: 'date',
        },
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'status',
        },
        {
          label: 'Recovery Start Period',
          value: details?.recovery_start_period_name || details?.recovery_start_period || '—',
        },
        {
          label: 'Recovery Plan',
          value: details ? recoveryPlanLabel(details) : '—',
          type: 'code',
        },
        {
          label: isSinglePeriod(details) ? 'Deducted From Salary' : 'Installment Amount',
          value: details?.installment_amount,
          type: 'currency',
        },
      ],
    },

    // 3. Recovery Summary
    {
      title: 'Recovery Summary',
      titleIcon: 'solar:chart-2-broken',
      fields: [
        {
          label: 'Total Recovered',
          value: details?.total_recovered || 0,
          type: 'currency',
        },
        {
          label: 'Remaining Balance',
          value: details?.remaining_balance ?? details?.advance_amount,
          type: 'currency',
        },
        {
          label: 'Recovery Progress',
          value: `${recoveryProgress}%`,
          type: 'code',
        },
      ],
    },

    // 4. Reason & Remarks
    {
      title: 'Reason & Remarks',
      titleIcon: 'solar:notes-broken',
      fields: [
        {
          label: 'Reason for Advance',
          value: details?.reason || '—',
        },
        {
          label: 'Remarks',
          value: details?.remarks || '—',
        },
      ],
    },

    // 5. Audit Information
    {
      title: 'Audit & Tracking',
      titleIcon: 'solar:history-broken',
      fields: [
        {
          label: 'Created By',
          value: creator?.full_name || details?.created_by_name || details?.created_by || '—',
        },
        {
          label: 'Created At',
          value: details?.created_at,
          type: 'date',
        },
        {
          label: 'Last Updated At',
          value: details?.updated_at,
          type: 'date',
        },
      ],
    },
  ];

  return sections;
};

/**
 * Hook to memoize and return details section configs.
 *
 * @param {object} params
 * @param {object} params.details - Current advance record
 * @returns {{ sections: Array }}
 */
export const useSalaryAdvanceDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(() => {
    if (!details) return [];
    return buildSalaryAdvanceDetailsSections(details);
  }, [details]);

  return { sections };
};

export default useSalaryAdvanceDetailsConfig;
