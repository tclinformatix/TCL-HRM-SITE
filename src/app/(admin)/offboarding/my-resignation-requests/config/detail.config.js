import { StatusBadge, formatDateText } from '@/core';
import { exitDateFor } from '@/utils/dhakaDate';
import { MY_RESIGNATION_CONFIG } from './module.config';

export const MY_RESIGNATION_DETAILS_ACTIONS = MY_RESIGNATION_CONFIG.detailsActions;

/**
 * Pure function to build resignation details section specifications from record data.
 * Can be called standalone or inside the React hook / detailConfig.
 *
 * @param {object} details - Resignation record data
 * @returns {Array} List of section configurations
 */
export const buildMyResignationDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name;
  const employeeId = employee?.employee_id;

  const sections = [];

  // 1. Employee Profile (included if employee details are returned by the backend)
  if (fullName || employeeId) {
    sections.push({
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        { label: 'Full Name', value: fullName },
        { label: 'Employee ID', value: employeeId, type: 'code' },
        {
          label: 'Department',
          value: employee?.employee_department_name,
        },
        {
          label: 'Designation',
          value: employee?.employee_designation_name,
        },
        {
          label: 'Employee Status',
          value: employee?.employee_status,
          type: 'status',
        },
      ],
    });
  }

  // 2. Resignation Terms & Timeline Card
  sections.push({
    title: 'Resignation Terms & Timeline',
    titleIcon: 'solar:calendar-date-broken',
    collapsible: true,
    defaultCollapsed: false,
    fields: [
      {
        label: 'Status',
        value: details?.status_display || details?.status,
        type: 'status',
      },
      {
        label: 'Resignation Reason',
        value: details?.resignation_reason_display || details?.resignation_reason,
      },
      {
        label: 'Notice Period Type',
        value: details?.notice_period_type_display || details?.notice_period_type,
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
        label: 'Becomes Resigned On',
        value: details?.last_working_day ? exitDateFor(details.last_working_day) : null,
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
        hidden: !details?.payment_in_lieu_amount,
      },
    ],
  });

  // 3. Statement, Comments & Attachment Card
  sections.push({
    title: 'Statement & Comments',
    titleIcon: 'solar:document-text-broken',
    collapsible: true,
    defaultCollapsed: false,
    fields: [
      {
        label: 'Reason Details',
        value: details?.reason_details || null,
        type: 'textBlock',
        hidden: !details?.reason_details,
        xl: 12,
        lg: 12,
        md: 12,
        sm: 12,
      },
      {
        label: 'Employee Comments',
        value: details?.employee_comments || null,
        type: 'textBlock',
        hidden: !details?.employee_comments,
        xl: 12,
        lg: 12,
        md: 12,
        sm: 12,
      },
      {
        label: 'Attached Resignation Letter',
        value: details?.resignation_letter || null,
        type: 'download',
        fileName: `resignation_letter_${employeeId || details?.id || 'document'}.pdf`,
        buttonLabel: 'Download Resignation Letter',
        hidden: !details?.resignation_letter,
        xl: 12,
        lg: 12,
        md: 12,
        sm: 12,
      },
    ],
  });

  return sections;
};

/**
 * Universal Details Page Configuration for My Resignation Requests
 */
export const MY_RESIGNATION_DETAIL_CONFIG = {
  // Declarative actions enabled for the details header (Single Source of Truth)
  actions: MY_RESIGNATION_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => {
    const reason = record?.resignation_reason_display || record?.resignation_reason || 'Resignation Request';
    return `My Resignation Request - ${reason}`;
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    const emp = record?.employee_details;
    const id = emp?.employee_id;
    const dept = emp?.employee_department_name;
    const desig = emp?.employee_designation_name;
    const roleInfo = [dept, desig].filter(Boolean).join(' • ');
    if (id) {
      return roleInfo ? `My Resignation • ID: ${id} • ${roleInfo}` : `My Resignation • ID: ${id}`;
    }
    return 'My Resignation Requests';
  },

  // Direct Status resolver
  status: (record) => record?.status_display || record?.status,

  // Summary Stat Cards
  stats: [
    {
      label: 'Resignation Reason',
      icon: 'solar:document-text-broken',
      value: (record) => record?.resignation_reason_display || record?.resignation_reason,
      variant: 'primary',
    },
    {
      label: 'Notice Policy',
      icon: 'solar:clock-circle-broken',
      value: (record) => record?.notice_period_type_display || record?.notice_period_type,
      variant: 'info',
    },
    {
      label: 'Last Working Day',
      icon: 'solar:calendar-broken',
      value: (record) => formatDateText(record?.last_working_day),
      variant: 'warning',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => <StatusBadge value={record?.status_display || record?.status} />,
    },
  ],

  // Declarative Details Sections Schema
  sections: (record) => buildMyResignationDetailsSections(record),
};

export const detailConfig = MY_RESIGNATION_DETAIL_CONFIG;
export default MY_RESIGNATION_DETAIL_CONFIG;
