import { useMemo } from 'react';

/**
 * Pure function to build resignation details section specifications from record data.
 * Can be called standalone or inside the React hook.
 *
 * @param {object} details - Resignation record data
 * @returns {Array} List of section configurations
 */
export const buildResignationDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || 'Employee';
  const employeeId = employee?.employee_id || '';

  return [
    // 1. Employee Profile Summary Card
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      fields: [
        { label: 'Full Name', value: fullName },
        { label: 'Employee ID', value: employeeId, type: 'code' },
        {
          label: 'Department',
          value: employee?.employee_department_name || employee?.department || '—',
        },
        {
          label: 'Designation',
          value: employee?.employee_designation_name || employee?.designation || '—',
        },
        {
          label: 'Employee Status',
          value: employee?.employee_status || 'Active',
          type: 'badge',
          badgeBg: 'info',
        },
      ],
    },

    // 2. Resignation Terms & Timeline Card
    {
      title: 'Resignation Terms & Timeline',
      titleIcon: 'solar:calendar-date-broken',
      fields: [
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          type: 'status',
        },
        {
          label: 'Resignation Reason',
          value: details?.resignation_reason_display || details?.resignation_reason || '—',
        },
        {
          label: 'Notice Period Type',
          value: details?.notice_period_type_display || details?.notice_period_type || 'Standard',
        },
        {
          label: 'Submission Date',
          value: details?.submission_date,
          type: 'date',
        },
        {
          label: 'Notice Period Start Date',
          value: details?.notice_period_start_date,
          type: 'date',
        },
        {
          label: 'Last Working Day',
          value: details?.last_working_day,
          type: 'date',
        },
        {
          label: 'Standard Notice Period',
          value:
            details?.standard_notice_period_days !== null && details?.standard_notice_period_days !== undefined
              ? `${details.standard_notice_period_days} Days`
              : null,
          type: 'code',
        },
        {
          label: 'Actual Notice Period',
          value:
            details?.actual_notice_period_days !== null && details?.actual_notice_period_days !== undefined
              ? `${details.actual_notice_period_days} Days`
              : null,
          type: 'code',
        },
        {
          label: 'Payment in Lieu Amount',
          value: details?.payment_in_lieu_amount,
          type: 'currency',
          hidden: details?.notice_period_type !== 'payment_in_lieu',
        },
      ],
    },

    // 3. Statement, Comments & Attachment Card
    {
      title: 'Statement & Comments',
      titleIcon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Reason Details',
          value: details?.reason_details,
          type: 'textBlock',
          placeholder: 'No detailed reason statement provided.',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Employee Comments',
          value: details?.employee_comments,
          type: 'textBlock',
          placeholder: 'No remarks provided.',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Attached Resignation Letter',
          value: details?.resignation_letter,
          type: 'download',
          fileName: `resignation_letter_${employeeId || details?.id || 'document'}.pdf`,
          buttonLabel: 'Download Resignation Letter',
          placeholder: 'No document attached',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ],
    },
  ];
};

/**
 * useResignationDetailsConfig Hook
 * Declarative details section configuration for Employee Resignation Management.
 * Separates presentation logic, field formatting, and conditional visibility from the page component.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useResignationDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildResignationDetailsSections(details), [details]);
  return { sections };
};

export default useResignationDetailsConfig;
