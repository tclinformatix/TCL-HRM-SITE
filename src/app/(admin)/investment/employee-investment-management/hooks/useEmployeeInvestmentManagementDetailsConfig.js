import { useMemo } from 'react';

/**
 * Pure function to build employee investment details section configurations from record data.
 * Can be consumed standalone or inside the React hook.
 *
 * @param {object} details - Investment record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildEmployeeInvestmentDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || '—';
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
      fields: [
        {
          label: 'Declaration Status',
          value: details?.declaration_status_display || details?.declaration_status,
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
        {
          label: 'Maturity Date',
          value: details?.maturity_date,
          type: 'date',
          placeholder: 'Not Specified',
        },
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

    // 3. Statement & Supporting Document Card
    {
      title: 'Statement & Supporting Documentation',
      titleIcon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Investment Description',
          value: details?.investment_description,
          type: 'textBlock',
          placeholder: 'No description provided.',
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
          placeholder: 'No supporting document attached to this investment declaration.',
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
 * useEmployeeInvestmentManagementDetailsConfig Hook
 * Declarative details sections hook for Employee Investment Management.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useEmployeeInvestmentManagementDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildEmployeeInvestmentDetailsSections(details), [details]);
  return { sections };
};

export default useEmployeeInvestmentManagementDetailsConfig;
