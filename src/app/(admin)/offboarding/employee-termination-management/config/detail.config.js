import { StatusBadge, formatDateText } from '@/core';
import { exitDateFor } from '@/utils/dhakaDate';
import { TERMINATION_CONFIG } from './module.config';

export const TERMINATION_DETAILS_ACTIONS = TERMINATION_CONFIG.detailsActions;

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
 * Pure function to build termination details section specifications from record data.
 *
 * @param {object} details - Termination record data
 * @returns {Array} List of section configurations
 */
export const buildTerminationDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name;
  const employeeId = employee?.employee_id;

  return [
    // 1. Employee Profile Summary Card
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-termination-management/detail.profile',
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

    // 2. Termination Terms & Timeline Card
    {
      title: 'Termination Terms & Timeline',
      titleIcon: 'solar:calendar-date-broken',
      guideAnchor: 'employee-termination-management/detail.terms',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Status',
          value: details?.status_display,
          type: 'status',
        },
        {
          label: 'Termination Type',
          value: details?.termination_type_display,
        },
        {
          label: 'Termination Reason',
          value: details?.termination_reason_display,
        },
        {
          label: 'Initiated By',
          value: details?.initiated_by_display,
        },
        {
          label: 'Initiated By User',
          value: details?.initiated_by_user,
          type: 'code',
        },
        {
          label: 'Initiation Date',
          value: details?.initiation_date,
          type: 'date',
        },
        {
          label: 'Notice Period Policy',
          value: details?.notice_period_type_display,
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
          label: 'Notice Start Date',
          value: details?.notice_period_start_date,
          type: 'date',
        },
        {
          label: 'Last Working Day',
          value: details?.last_working_day,
          type: 'date',
        },
        {
          label: 'Becomes Terminated On',
          value: details?.last_working_day ? exitDateFor(details.last_working_day) : null,
          type: 'date',
        },
        {
          label: 'Effective Date',
          value: details?.effective_date,
          type: 'date',
        },
      ],
    },

    // 3. Financial & Agreement Overview Card
    {
      title: 'Financial & Agreement Overview',
      titleIcon: 'solar:wallet-money-broken',
      guideAnchor: 'employee-termination-management/detail.financial',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Payment in Lieu Amount',
          value: details?.payment_in_lieu_amount,
          type: 'currency',
          hidden: !hasPositiveAmount(details?.payment_in_lieu_amount),
        },
        {
          label: 'Settlement Amount',
          value: details?.settlement_amount,
          type: 'currency',
          hidden: !hasPositiveAmount(details?.settlement_amount),
        },
        {
          label: 'Mutual Agreement',
          value: details?.employee_agreement ? 'Acknowledged' : 'Pending Acknowledgment',
          type: 'badge',
          badgeBg: details?.employee_agreement ? 'success' : 'secondary',
        },
        {
          label: 'Agreement Date',
          value: details?.employee_agreement_date,
          type: 'date',
        },
      ],
    },

    // 4. Statement, Comments & Attached Documents Card
    {
      title: 'Statement, Comments & Documents',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'employee-termination-management/detail.statement',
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
          label: 'Termination Letter',
          value: details?.termination_letter || null,
          type: 'download',
          fileName: buildAttachmentFileName(
            details?.termination_letter,
            `termination_letter_${employeeId ?? details?.id ?? 'document'}`
          ),
          buttonLabel: 'Download Termination Letter',
          hidden: !details?.termination_letter,
          xl: 6,
          lg: 6,
          md: 12,
        },
        {
          label: 'Supporting Documents',
          value: details?.supporting_documents || null,
          type: 'download',
          fileName: buildAttachmentFileName(
            details?.supporting_documents,
            `supporting_docs_${employeeId ?? details?.id ?? 'document'}`
          ),
          buttonLabel: 'Download Supporting Documents',
          hidden: !details?.supporting_documents,
          xl: 6,
          lg: 6,
          md: 12,
        },
      ],
    },
  ];
};

/**
 * Universal Details Page Configuration for Employee Termination Management
 */
export const TERMINATION_DETAIL_CONFIG = {
  guideId: 'employee-termination-management/detail',
  statsGuideAnchor: 'employee-termination-management/detail.stats',

  // Declarative actions enabled for the details header (Single Source of Truth)
  actions: TERMINATION_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => {
    const fullName = record?.employee_details?.employee_full_name;
    return fullName ? `${fullName} - Termination` : 'Termination Record';
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    const emp = record?.employee_details;
    const id = emp?.employee_id;
    const dept = emp?.employee_department_name;
    const desig = emp?.employee_designation_name;
    const roleInfo = [dept, desig].filter(Boolean).join(' • ');
    if (id) {
      return roleInfo ? `Termination • ID: ${id} • ${roleInfo}` : `Termination • ID: ${id}`;
    }
    return 'Employee Termination Management';
  },

  // Direct Status resolver
  status: (record) => record?.status_display,

  // Summary Stat Cards
  stats: [
    {
      label: 'Termination Type',
      icon: 'solar:user-block-broken',
      value: (record) => record?.termination_type_display,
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
  sections: (record) => buildTerminationDetailsSections(record),
};

export const detailConfig = TERMINATION_DETAIL_CONFIG;
export default TERMINATION_DETAIL_CONFIG;
