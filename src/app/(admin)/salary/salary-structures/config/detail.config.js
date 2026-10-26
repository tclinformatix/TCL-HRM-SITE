import { formatCurrency } from '@/core';

/**
 * Pure function to build salary structure details section specifications from record data.
 *
 * @param {object} details - Salary structure record data
 * @returns {Array} List of section configurations
 */
export const buildSalaryStructureDetailsSections = (details = {}) => {
  const company = details?.company_details;
  const grade = details?.salary_grade_details;
  const isHourly = details?.salary_type === 'HOURLY';
  const amount = isHourly ? details?.hourly_rate : details?.base_salary;
  const num = Number(amount);
  const formattedAmount =
    amount !== null && amount !== undefined && !isNaN(num)
      ? `${formatCurrency(num)}${isHourly ? ' / hr' : ''}`
      : null;

  const companyDisplay = company?.name
    ? `${company.name}${company.short_name ? ` (${company.short_name})` : ''}`
    : null;

  const gradeDisplay = grade?.grade_name
    ? `${grade.grade_name}${grade.grade_code ? ` [${grade.grade_code}]` : ''}`
    : null;

  return [
    {
      title: 'Structure Specifications',
      titleIcon: 'solar:bill-list-broken',
      xl: 12,
      lg: 12,
      md: 12,
      fields: [
        {
          label: 'Structure Name',
          value: details?.structure_name,
          xl: 4,
          lg: 6,
          md: 12,
        },
        {
          label: 'Company',
          value: companyDisplay,
          xl: 4,
          lg: 6,
          md: 12,
        },
        {
          label: 'Salary Grade',
          value: gradeDisplay,
          xl: 4,
          lg: 6,
          md: 12,
        },
        {
          label: 'Salary Type',
          value: isHourly ? 'Hourly Rate' : 'Base Salary (Monthly)',
          xl: 4,
          lg: 6,
          md: 6,
        },
        {
          label: 'Compensation Amount',
          value: formattedAmount,
          fontMonospace: true,
          xl: 4,
          lg: 6,
          md: 6,
        },
        {
          label: 'Assigned Employees',
          value: `${details?.employees_count ?? 0} Employee${details?.employees_count !== 1 ? 's' : ''}`,
          xl: 4,
          lg: 6,
          md: 6,
        },
        {
          label: 'Record Status',
          value: details?.is_active ? 'ACTIVE' : 'INACTIVE',
          type: 'status',
          xl: 4,
          lg: 6,
          md: 6,
        },
        {
          label: 'Description',
          value: details?.description,
          xl: 8,
          lg: 12,
          md: 12,
        },
      ],
    },
  ];
};

/**
 * Standard details page actions for Salary Structures.
 */
export const SALARY_STRUCTURE_DETAILS_ACTIONS = [
  {
    key: 'breakdown',
    label: 'Salary Breakdown',
    icon: 'solar:calculator-minimalistic-broken',
    variant: 'outline-primary',
    placement: 'primary',
    permission: 'view',
  },
  {
    key: 'edit',
    label: 'Edit Structure',
    icon: 'solar:pen-2-broken',
    variant: 'warning',
    placement: 'dropdown',
    permission: 'update',
  },
  {
    key: 'validate',
    label: 'Validate Structure',
    icon: 'solar:shield-check-broken',
    variant: 'info',
    placement: 'dropdown',
    permission: 'view',
  },
  {
    key: 'compare',
    label: 'Compare Structure',
    icon: 'solar:scale-broken',
    variant: 'primary',
    placement: 'dropdown',
    permission: 'view',
  },
  {
    key: 'clone',
    label: 'Clone Structure',
    icon: 'solar:copy-broken',
    variant: 'warning',
    placement: 'dropdown',
    permission: 'create',
  },
  {
    key: 'delete',
    label: 'Delete Structure',
    icon: 'solar:trash-bin-trash-broken',
    variant: 'danger',
    placement: 'dropdown',
    permission: 'delete',
    statusFallback: () => true,
  },
  {
    key: 'history',
    label: 'Record Audit History',
    icon: 'solar:history-broken',
    variant: 'secondary',
    placement: 'dropdown',
    permission: 'audit-view',
  },
];

/**
 * Universal Details Page Configuration for Salary Structures
 */
export const SALARY_STRUCTURE_DETAILS_CONFIG = {
  title: (record) => record?.structure_name,
  subtitle: (record) => {
    const grade = record?.salary_grade_details?.grade_name;
    const company = record?.company_details?.name;
    const parts = [];
    if (grade) parts.push(`Grade: ${grade}`);
    if (company) parts.push(`Company: ${company}`);
    return parts.join(' • ');
  },
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  status_display: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  actions: SALARY_STRUCTURE_DETAILS_ACTIONS,
  sections: (record) => buildSalaryStructureDetailsSections(record),
};

export const detailConfig = SALARY_STRUCTURE_DETAILS_CONFIG;
export default SALARY_STRUCTURE_DETAILS_CONFIG;
