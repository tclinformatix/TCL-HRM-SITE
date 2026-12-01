import { StatusBadge, formatDateText } from '@/core';
import { exitDateFor } from '@/utils/dhakaDate';
import { RESIGNATION_CONFIG } from './module.config';

export const RESIGNATION_DETAILS_ACTIONS = RESIGNATION_CONFIG.detailsActions;

const ALLOWED_ATTACHMENT_EXTS = new Set(['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png']);

const hasPositiveAmount = (val) => {
  if (val === null || val === undefined || val === '') return false;
  const num = Number(val);
  return Number.isFinite(num) && num > 0;
};

const buildAttachmentFileName = (attachmentUrl, stem) => {
  if (typeof attachmentUrl !== 'string' || !attachmentUrl.trim()) return stem;
  const cleanPath = attachmentUrl.split(/[?#]/)[0];
  const segment = cleanPath.split('/').pop() || '';
  const dotIdx = segment.lastIndexOf('.');
  const ext = dotIdx > 0 ? segment.slice(dotIdx + 1).toLowerCase() : '';
  return ALLOWED_ATTACHMENT_EXTS.has(ext) ? `${stem}.${ext}` : stem;
};

/**
 * Pure function to build resignation details section specifications from record data.
 *
 * @param {object} details - Resignation record data
 * @returns {Array} List of section configurations
 */
export const buildResignationDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name;
  const employeeId = employee?.employee_id;

  return [
    // 1. Employee Profile Summary Card
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-resignation-management/detail.profile',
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
    },

    // 2. Resignation Terms & Timeline Card
    {
      title: 'Resignation Terms & Timeline',
      titleIcon: 'solar:calendar-date-broken',
      guideAnchor: 'employee-resignation-management/detail.terms',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Status',
          value: details?.status_display,
          type: 'status',
        },
        {
          label: 'Resignation Reason',
          value: details?.resignation_reason_display,
        },
        {
          label: 'Notice Period Type',
          value: details?.notice_period_type_display,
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
          hidden: !hasPositiveAmount(details?.payment_in_lieu_amount),
        },
      ],
    },

    // 3. Statement, Comments & Attachment Card
    {
      title: 'Statement & Comments',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'employee-resignation-management/detail.statement',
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
          fileName: buildAttachmentFileName(
            details?.resignation_letter,
            `resignation_letter_${employeeId ?? details?.id ?? 'document'}`
          ),
          buttonLabel: 'Download Resignation Letter',
          hidden: !details?.resignation_letter,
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
 * Universal Details Page Configuration for Employee Resignation Management
 */
export const RESIGNATION_DETAIL_CONFIG = {
  guideId: 'employee-resignation-management/detail',
  statsGuideAnchor: 'employee-resignation-management/detail.stats',

  // Declarative actions enabled for the details header (Single Source of Truth)
  actions: RESIGNATION_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => {
    const name = record?.employee_details?.employee_full_name;
    return name ? `${name} - Resignation` : 'Resignation Request';
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    const emp = record?.employee_details;
    const id = emp?.employee_id;
    const dept = emp?.employee_department_name;
    const desig = emp?.employee_designation_name;
    const roleInfo = [dept, desig].filter(Boolean).join(' • ');
    const idLabel = id ? `ID: ${id}` : '';
    const parts = ['Employee Resignation', idLabel, roleInfo].filter(Boolean);
    return parts.join(' • ');
  },

  // Direct Status resolver
  status: (record) => record?.status_display,

  // Summary Stat Cards
  stats: [
    {
      label: 'Resignation Reason',
      icon: 'solar:document-text-broken',
      value: (record) => record?.resignation_reason_display,
      variant: 'primary',
    },
    {
      label: 'Notice Policy',
      icon: 'solar:clock-circle-broken',
      value: (record) => record?.notice_period_type_display,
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
      render: (record) => <StatusBadge value={record?.status} status_display={record?.status_display} />,
    },
  ],

  // Declarative Details Sections Schema
  sections: (record) => buildResignationDetailsSections(record),
};

export const detailConfig = RESIGNATION_DETAIL_CONFIG;
export default RESIGNATION_DETAIL_CONFIG;
