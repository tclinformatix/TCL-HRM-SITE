import { useMemo } from 'react';

/**
 * Pure function to build investment request details section configurations.
 * Can be consumed standalone or inside the React hook.
 *
 * @param {object} details - Investment record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildMyInvestmentRequestDetailsSections = (details = {}) => {
  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || '—';
  const employeeId = employee?.employee_id || '';

  return [
    // 1. Investment Overview & Terms Card
    {
      title: 'Investment Overview & Terms',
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

    // 2. Employee Profile Card
    {
      title: 'Employee Information',
      titleIcon: 'solar:user-id-broken',
      fields: [
        { label: 'Employee ID', value: employeeId, type: 'code' },
        { label: 'Employee Name', value: fullName },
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
          fileName: `investment_doc_${details?.fiscal_year || 'request'}_${details?.id || 'file'}.pdf`,
          buttonLabel: 'Download Supporting Document',
          placeholder: 'No supporting document attached to this investment request.',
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
 * useMyInvestmentRequestDetailsConfig Hook
 * Declarative details sections hook for My Investment Requests.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useMyInvestmentRequestDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildMyInvestmentRequestDetailsSections(details), [details]);
  return { sections };
};

export default useMyInvestmentRequestDetailsConfig;
