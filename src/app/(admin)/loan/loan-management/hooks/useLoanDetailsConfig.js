import { useMemo } from 'react';

/**
 * Pure function to build loan details section configurations from record data.
 * Can be consumed standalone or inside the React hook.
 *
 * @param {object} details - Loan record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildLoanDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const creator = details?.created_by_info || {};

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

    // 2. Loan Details
    {
      title: 'Loan Details',
      titleIcon: 'solar:hand-money-broken',
      fields: [
        {
          label: 'Loan Type',
          value: details?.loan_type_name || '—',
        },
        {
          label: 'Loan Date',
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
          value: details?.interest_rate !== undefined && details?.interest_rate !== null ? `${details.interest_rate}%` : '0%',
          type: 'code',
        },
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'status',
        },
      ],
    },

    // 3. Repayment Terms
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

  // 4. Creator Information (if present)
  if (creator && Object.keys(creator).length > 0 && (creator.employee_full_name || creator.employee_id)) {
    sections.push({
      title: 'Creator Information',
      titleIcon: 'solar:user-check-broken',
      fields: [
        {
          label: 'Created By',
          value: creator.employee_full_name || '—',
        },
        {
          label: 'Creator ID',
          value: creator.employee_id || '—',
          type: 'code',
        },
        {
          label: 'Designation',
          value: creator.employee_designation || '—',
        },
        {
          label: 'Department',
          value: creator.employee_department || '—',
        },
      ],
    });
  }

  // 5. Purpose & Reason (if present)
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

  // 6. Additional Remarks (if present)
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
 * Hook to return memoized loan details section configurations.
 */
export const useLoanDetailsConfig = ({ details }) => {
  const sections = useMemo(() => buildLoanDetailsSections(details), [details]);
  return { sections };
};

export default useLoanDetailsConfig;
