import { DETAILS_ACTIONS } from '@/core';
import formatDateText from '@/utils/formatDateText';

const { EDIT, SUBMIT, CANCEL, HISTORY } = DETAILS_ACTIONS;

/**
 * Pure function to build employee investment details section configurations from record data.
 * Can be called standalone or inside the React hook / detailConfig.
 *
 * @param {object} details - Investment record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildEmployeeInvestmentDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || '—';
  const employeeId = employee?.employee_id || '';

  const sections = [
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
          label: 'Employment Status',
          value: employee?.employee_status || 'Active',
          type: 'badge',
          badgeBg: 'info',
        },
        {
          label: 'Declaration Origin',
          value: details?.created_by_hr ? 'Declared by HR' : 'Employee Self-Service',
        },
      ],
    },

    // 2. Investment Overview & Financial Terms Card
    {
      title: 'Investment Overview & Financial Terms',
      titleIcon: 'solar:wallet-money-broken',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Declaration Status',
          value: details?.declaration_status_display || details?.declaration_status || details?.status,
          type: 'status',
        },
        {
          label: 'Investment Type',
          value: details?.investment_type_display || details?.investment_type || '—',
        },
        {
          label: 'Fiscal Year',
          value: details?.fiscal_year || '—',
          type: 'code',
        },
        {
          label: 'Investment Amount',
          value: details?.investment_amount,
          type: 'currency',
        },
        {
          label: 'Investment Date',
          value: details?.investment_date,
          type: 'date',
        },
        ...(details?.maturity_date
          ? [
              {
                label: 'Maturity Date',
                value: details.maturity_date,
                type: 'date',
              },
            ]
          : []),
        {
          label: 'Declaration Date',
          value: details?.declaration_date,
          type: 'date',
        },
        {
          label: 'Days to Maturity',
          value:
            details?.days_to_maturity !== null && details?.days_to_maturity !== undefined
              ? `${details.days_to_maturity} Days`
              : null,
          type: 'code',
        },
        {
          label: 'Maturity Status',
          value: details?.is_matured ? 'Matured' : 'Active',
          type: 'badge',
          badgeBg: details?.is_matured ? 'success' : 'primary',
        },
      ],
    },
  ];

  if (details?.investment_description || details?.investment_document) {
    sections.push({
      title: 'Statement & Supporting Documentation',
      titleIcon: 'solar:document-text-broken',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Investment Description',
          value: details?.investment_description,
          type: 'textBlock',
          hidden: !details?.investment_description,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Supporting Document',
          value: details?.investment_document,
          type: 'download',
          fileName: `investment_doc_${employeeId || 'emp'}_${details?.fiscal_year || 'year'}_${details?.id || 'file'}.pdf`,
          buttonLabel: 'Download Supporting Document',
          hidden: !details?.investment_document,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ].filter((f) => !f.hidden),
    });
  }

  return sections;
};

/**
 * Universal Details Page Configuration for Employee Investment Management
 */
export const EMPLOYEE_INVESTMENT_DETAIL_CONFIG = {
  // Declarative actions enabled for details view
  actions: [EDIT, SUBMIT, CANCEL, HISTORY],

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    const name = emp?.employee_full_name || emp?.name || 'Employee';
    return `${name} - Investment Details`;
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    const year = record?.fiscal_year || '—';
    const date = record?.declaration_date ? formatDateText(record.declaration_date) : '—';
    return `Fiscal Year: ${year} | Declared: ${date}`;
  },

  // Direct Status resolver
  status: (record) => record?.declaration_status_display || record?.declaration_status || record?.status,
  status_display: (record) => record?.declaration_status_display || record?.declaration_status || record?.status_display,

  // Declarative Details Sections Schema
  sections: (record) => buildEmployeeInvestmentDetailsSections(record),
};

export const detailConfig = EMPLOYEE_INVESTMENT_DETAIL_CONFIG;
export default EMPLOYEE_INVESTMENT_DETAIL_CONFIG;
