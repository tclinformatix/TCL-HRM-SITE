import { useMemo } from 'react';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

/**
 * Pure function to build My Advance details section configurations for DetailsGrid.
 *
 * @param {object} details - Salary advance record details
 * @param {object} portfolioEntry - Matching entry from portfolio (if available)
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildMyAdvanceDetailsSections = (details = {}, portfolioEntry = null) => {
  const advance = portfolioEntry || details || {};
  const totalAmount = parseFloat(details?.advance_amount ?? advance?.advance_amount) || 0;
  const rawRecovered =
    details?.total_recovered ?? advance?.recovered_amount ?? advance?.total_recovered;
  const totalRecovered = parseFloat(rawRecovered) || 0;
  const remainingBalance =
    details?.remaining_balance ?? advance?.remaining_balance ?? totalAmount - totalRecovered;
  const isConverted = details?.status === 'CONVERTED' || advance?.status === 'CONVERTED';
  const progress = isConverted
    ? '100.0'
    : totalAmount > 0
      ? ((totalRecovered / totalAmount) * 100).toFixed(1)
      : '0';

  const sections = [
    // 1. Advance Details
    {
      title: 'Advance Details',
      titleIcon: 'solar:hand-money-broken',
      fields: [
        {
          label: 'Advance Amount',
          value: details?.advance_amount ?? advance?.advance_amount,
          type: 'currency',
        },
        {
          label: 'Advance Date',
          value: details?.advance_date ?? advance?.advance_date,
          type: 'date',
        },
        {
          label: 'Recovery Plan',
          value: recoveryPlanLabel(advance),
        },
        {
          label: isSinglePeriod(advance) ? 'Deducted From Salary' : 'Installment Amount',
          value: details?.installment_amount ?? advance?.installment_amount,
          type: 'currency',
        },
        {
          label: 'Purpose',
          value: details?.purpose_display || details?.purpose || 'Salary Advance',
        },
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'status',
        },
      ],
    },

    // 2. Recovery Information
    {
      title: 'Recovery Information',
      titleIcon: 'solar:calendar-broken',
      fields: [
        {
          label: 'Recovery Start Period',
          value:
            details?.recovery_period_name ||
            details?.recovery_start_period_name ||
            advance?.recovery_period_name ||
            null,
          hidden:
            !details?.recovery_period_name &&
            !details?.recovery_start_period_name &&
            !advance?.recovery_period_name,
        },
        {
          label: 'Total Recovered',
          value: rawRecovered !== undefined && rawRecovered !== null ? totalRecovered : 0,
          type: 'currency',
        },
        {
          label: 'Remaining Balance',
          value: remainingBalance,
          type: 'currency',
        },
        {
          label: 'Recovery Progress',
          value: `${progress}%`,
        },
      ],
    },

    // 3. Approval Status
    {
      title: 'Approval Status',
      titleIcon: 'solar:shield-check-broken',
      fields: [
        {
          label: 'Approval Status',
          value: details?.status_display || details?.status,
          type: 'status',
        },
        {
          label: 'Approved By',
          value: details?.approved_by_name || null,
          hidden: !details?.approved_by_name,
        },
        {
          label: 'Approved Date',
          value: details?.approved_at,
          type: 'date',
          hidden: !details?.approved_at,
        },
        {
          label: 'Submitted Date',
          value: details?.created_at,
          type: 'date',
          hidden: !details?.created_at,
        },
      ],
    },
  ];

  if (details?.reason || details?.remarks) {
    sections.push({
      title: 'Additional Information',
      titleIcon: 'solar:document-text-broken',
      fields: [
        ...(details?.reason
          ? [
              {
                label: 'Reason',
                value: details.reason,
                colProps: { md: 12 },
              },
            ]
          : []),
        ...(details?.remarks
          ? [
              {
                label: 'Remarks',
                value: details.remarks,
                colProps: { md: 12 },
              },
            ]
          : []),
      ],
    });
  }

  return sections;
};

/**
 * Hook to return declarative DetailsGrid sections for an employee's salary advance.
 */
export const useMyAdvanceDetailsConfig = (details, portfolioEntry) => {
  const sections = useMemo(
    () => buildMyAdvanceDetailsSections(details, portfolioEntry),
    [details, portfolioEntry]
  );

  return { sections };
};

export default useMyAdvanceDetailsConfig;
