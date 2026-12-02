import {
  formatCurrency,
  formatDateText,
  StatusBadge,
} from '@/core';
import { EMPLOYEE_INVESTMENT_CONFIG } from './module.config';

export const EMPLOYEE_INVESTMENT_DETAILS_ACTIONS = EMPLOYEE_INVESTMENT_CONFIG.detailsActions;

/**
 * Pure function to build employee investment details section configurations from record data.
 * Can be called standalone or inside detailConfig.
 *
 * @param {object} details - Investment record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildEmployeeInvestmentDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee.employee_full_name || employee.name;
  const employeeId = employee.employee_id;

  const sections = [
    // 1. Employee Profile Summary Card
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-investment-management/detail.profile',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        { label: 'Full Name', value: fullName },
        { label: 'Employee ID', value: employeeId, type: 'code' },
        {
          label: 'Department',
          value: employee.employee_department_name,
        },
        {
          label: 'Designation',
          value: employee.employee_designation_name,
        },
        {
          label: 'Employment Status',
          value: employee.employee_status,
          type: 'badge',
          badgeBg: 'info',
        },
        {
          label: 'Declaration Origin',
          value: details.created_by_hr ? 'Declared by HR' : 'Employee Self-Service',
        },
      ],
    },

    // 2. Investment Overview & Financial Terms Card
    {
      title: 'Investment Overview & Financial Terms',
      titleIcon: 'solar:wallet-money-broken',
      guideAnchor: 'employee-investment-management/detail.overview',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Declaration Status',
          value: details.declaration_status_display || details.status_display,
          type: 'status',
        },
        {
          label: 'Investment Type',
          value: details.investment_type_display,
        },
        {
          label: 'Fiscal Year',
          value: details.fiscal_year,
          type: 'code',
        },
        {
          label: 'Investment Amount',
          value: details.investment_amount,
          type: 'currency',
        },
        {
          label: 'Investment Date',
          value: details.investment_date,
          type: 'date',
        },
        ...(details.maturity_date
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
          value: details.declaration_date,
          type: 'date',
        },
        {
          label: 'Days to Maturity',
          value:
            details.days_to_maturity !== null && details.days_to_maturity !== undefined
              ? `${details.days_to_maturity} Days`
              : null,
          type: 'code',
        },
        {
          label: 'Maturity Status',
          value: details.is_matured ? 'Matured' : 'Active',
          type: 'badge',
          badgeBg: details.is_matured ? 'success' : 'primary',
        },
      ],
    },
  ];

  if (details.investment_description || details.investment_document) {
    sections.push({
      title: 'Statement & Supporting Documentation',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'employee-investment-management/detail.statement',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Investment Description',
          value: details.investment_description,
          type: 'textBlock',
          hidden: !details.investment_description,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Supporting Document',
          value: details.investment_document,
          type: 'download',
          fileName: `investment_doc_${employeeId || 'doc'}_${details.fiscal_year || 'year'}_${details.id || 'file'}.pdf`,
          buttonLabel: 'Download Supporting Document',
          hidden: !details.investment_document,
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
  guideId: 'employee-investment-management/detail',
  statsGuideAnchor: 'employee-investment-management/detail.stats',

  // Declarative actions enabled for details view (Single Source of Truth)
  actions: EMPLOYEE_INVESTMENT_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => {
    const emp = record?.employee_details;
    const name = emp?.employee_full_name || emp?.name || 'Employee';
    return `${name} - Investment Details`;
  },

  // Direct Subtitle resolver
  subtitle: (record) => {
    const year = record?.fiscal_year;
    const date = record?.declaration_date ? formatDateText(record.declaration_date) : null;
    return [year ? `Fiscal Year: ${year}` : null, date ? `Declared: ${date}` : null]
      .filter(Boolean)
      .join(' | ');
  },

  // Direct Status resolver
  status: (record) => record?.declaration_status_display || record?.status_display,
  status_display: (record) => record?.declaration_status_display || record?.status_display,

  // Summary Stat Cards
  stats: [
    {
      label: 'Investment Amount',
      icon: 'solar:wallet-money-broken',
      value: (record) => formatCurrency(record?.investment_amount),
      variant: 'primary',
    },
    {
      label: 'Fiscal Year',
      icon: 'solar:calendar-broken',
      value: (record) => record?.fiscal_year,
      variant: 'secondary',
    },
    {
      label: 'Maturity Status',
      icon: 'solar:clock-circle-broken',
      value: (record) =>
        record?.is_matured
          ? 'Matured'
          : record?.days_to_maturity !== null && record?.days_to_maturity !== undefined
          ? `${record.days_to_maturity} Days Left`
          : 'Active',
      variant: (record) => (record?.is_matured ? 'success' : 'info'),
    },
    {
      label: 'Declaration Status',
      icon: 'solar:check-circle-broken',
      render: (record) => (
        <StatusBadge value={record?.declaration_status_display || record?.status_display} />
      ),
    },
  ],

  // Declarative Details Sections Schema
  sections: (record) => buildEmployeeInvestmentDetailsSections(record),
};

export const detailConfig = EMPLOYEE_INVESTMENT_DETAIL_CONFIG;
export default EMPLOYEE_INVESTMENT_DETAIL_CONFIG;
