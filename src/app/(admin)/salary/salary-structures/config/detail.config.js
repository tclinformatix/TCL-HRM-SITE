import { formatCurrency } from '@/core';
import { SALARY_STRUCTURE_CONFIG } from './module.config';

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
 * Inherits single source of truth from SALARY_STRUCTURE_CONFIG.detailsActions.
 */
export const SALARY_STRUCTURE_DETAILS_ACTIONS = SALARY_STRUCTURE_CONFIG.detailsActions;

/**
 * Universal Details Page Configuration for Salary Structures
 */
export const SALARY_STRUCTURE_DETAILS_CONFIG = {
  guideId: 'salary-structures/detail',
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
