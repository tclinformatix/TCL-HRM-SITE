import { useMemo } from 'react';

/**
 * Pure function to build applicant loan details sections for DetailsGrid.
 *
 * @param {object} details - Loan details record
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildMyLoanDetailsSections = (details = {}) => {
  const sections = [
    // 1. Loan Overview Card
    {
      title: 'Loan Details',
      titleIcon: 'solar:hand-money-broken',
      fields: [
        {
          label: 'Loan Type',
          value: details?.loan_type_name || details?.loan_type || '—',
        },
        {
          label: 'Application Date',
          value: details?.loan_date,
          type: 'date',
        },
        {
          label: 'Loan Amount',
          value: details?.loan_amount,
          type: 'currency',
        },
        {
          label: 'Interest Rate',
          value:
            details?.interest_rate !== undefined && details?.interest_rate !== null
              ? `${details.interest_rate}%`
              : '0%',
          type: 'code',
        },
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'status',
        },
      ],
    },

    // 2. Repayment Terms Card
    {
      title: 'Repayment Terms',
      titleIcon: 'solar:calendar-broken',
      fields: [
        {
          label: 'Repayment Start Date',
          value: details?.repayment_start_date,
          type: 'date',
        },
        {
          label: 'Total Installments',
          value: details?.total_installments ? `${details.total_installments} Months` : '—',
          type: 'code',
        },
        {
          label: 'Installment Amount',
          value: details?.installment_amount,
          type: 'currency',
        },
        {
          label: 'Total Paid / Recovered',
          value: details?.total_paid,
          type: 'currency',
        },
        {
          label: 'Remaining Principal',
          value: details?.remaining_balance,
          type: 'currency',
        },
      ],
    },
  ];

  // 3. Purpose & Reason (if present)
  if (details?.purpose_display || details?.purpose || details?.reason) {
    sections.push({
      title: 'Purpose & Reason',
      titleIcon: 'solar:document-text-broken',
      fields: [
        ...(details?.purpose_display || details?.purpose
          ? [
              {
                label: 'Purpose',
                value: details.purpose_display || details.purpose,
              },
            ]
          : []),
        ...(details?.reason
          ? [
              {
                label: "Applicant's Reason",
                value: details.reason,
                type: 'paragraph',
              },
            ]
          : []),
      ],
    });
  }

  // 4. Additional Remarks (if present)
  if (details?.remarks) {
    sections.push({
      title: 'Additional Remarks',
      titleIcon: 'solar:notes-broken',
      fields: [
        {
          label: 'Remarks',
          value: details.remarks,
          type: 'paragraph',
        },
      ],
    });
  }

  return sections;
};

/**
 * Hook to return memoized applicant loan details section configurations.
 */
export const useMyLoanDetailsConfig = ({ details }) => {
  const sections = useMemo(() => buildMyLoanDetailsSections(details), [details]);
  return { sections };
};

export default useMyLoanDetailsConfig;
