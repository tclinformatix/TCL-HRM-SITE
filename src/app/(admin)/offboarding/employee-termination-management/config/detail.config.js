import { DETAILS_ACTIONS } from '@/core';

const { EDIT, SUBMIT, CANCEL, HISTORY } = DETAILS_ACTIONS;

/**
 * Pure function to build termination details section specifications from record data.
 * Can be called standalone or inside the React hook / detailConfig.
 *
 * @param {object} details - Termination record data
 * @returns {Array} List of section configurations
 */
export const buildTerminationDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || '—';
  const employeeId = employee?.employee_id || '';

  return [
    // 1. Employee Profile Summary Card
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      collapsible: true,
      defaultCollapsed: false,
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

    // 2. Termination Terms & Timeline Card
    {
      title: 'Termination Terms & Timeline',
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
          label: 'Termination Type',
          value: details?.termination_type_display || details?.termination_type || '—',
        },
        {
          label: 'Termination Reason',
          value: details?.termination_reason_display || details?.termination_reason || '—',
        },
        {
          label: 'Initiated By',
          value: details?.initiated_by_display || details?.initiated_by || '—',
        },
        {
          label: 'Initiated By User',
          value: details?.initiated_by_user || '—',
          type: 'code',
        },
        {
          label: 'Initiation Date',
          value: details?.initiation_date,
          type: 'date',
        },
        {
          label: 'Notice Period Policy',
          value: details?.notice_period_type_display || 'Standard',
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
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Payment in Lieu Amount',
          value: details?.payment_in_lieu_amount,
          type: 'currency',
          hidden: !details?.payment_in_lieu_amount,
        },
        {
          label: 'Settlement Amount',
          value: details?.settlement_amount,
          type: 'currency',
          hidden: !details?.settlement_amount,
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
          fileName: `termination_letter_${employeeId || details?.id || 'document'}.pdf`,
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
          fileName: `supporting_docs_${employeeId || details?.id || 'document'}.pdf`,
          buttonLabel: 'Download Supporting Documents',
          hidden: !details?.supporting_documents,
          xl: 6,
          lg: 6,
          md: 12,
        },
      ],
    },
  ];

  return sections;
};

/**
 * Universal Details Page Configuration for Employee Termination Management
 */
export const TERMINATION_DETAIL_CONFIG = {
  // Declarative actions enabled for the details header
  actions: [EDIT, SUBMIT, CANCEL, HISTORY],

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    const fullName = emp?.employee_full_name || emp?.name || 'Employee';
    return `${fullName} - Termination`;
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    const emp = record?.employee_details;
    const id = emp?.employee_id || emp?.code;
    const dept = emp?.employee_department_name || emp?.department;
    const desig = emp?.employee_designation_name || emp?.designation;
    const roleInfo = [dept, desig].filter(Boolean).join(' • ');
    if (id) {
      return roleInfo ? `Termination • ID: ${id} • ${roleInfo}` : `Termination • ID: ${id}`;
    }
    return 'Employee Termination Management';
  },

  // Direct Status resolver
  status: (record) => record?.status_display || record?.status,

  // Declarative Details Sections Schema
  sections: (record) => buildTerminationDetailsSections(record),
};

export const detailConfig = TERMINATION_DETAIL_CONFIG;
export default TERMINATION_DETAIL_CONFIG;
