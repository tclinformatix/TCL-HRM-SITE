import { formatCurrency, StatusBadge } from '@/core';

/**
 * Builds the canonical 2-section details grid for Salary Grade modals and previews.
 * Clean, contract-bound fields with zero defensive guessing ladders.
 */
export function buildSalaryGradeDetailsSections(details) {
  if (!details) return [];

  const company = details?.company_details;
  const companyName = company?.name || details?.company_name;
  const shortName = company?.short_name ? ` (${company.short_name})` : '';

  const sections = [
    {
      title: 'Grade Specifications',
      titleIcon: 'solar:card-broken',
      fields: [
        {
          label: 'Grade Name',
          value: details.grade_name,
          className: 'fw-semibold text-body-emphasis',
        },
        {
          label: 'Grade Code',
          value: details.grade_code,
          className: 'font-monospace text-muted',
          hidden: !details.grade_code,
        },
        {
          label: 'Associated Company',
          value: companyName ? `${companyName}${shortName}` : null,
          hidden: !companyName,
        },
        {
          label: 'Minimum Salary',
          value:
            details.min_salary !== null && details.min_salary !== undefined
              ? formatCurrency(details.min_salary)
              : null,
          className: 'font-monospace fw-semibold text-body-emphasis',
          hidden: details.min_salary === null || details.min_salary === undefined,
        },
        {
          label: 'Maximum Salary',
          value:
            details.max_salary !== null && details.max_salary !== undefined
              ? formatCurrency(details.max_salary)
              : null,
          className: 'font-monospace fw-semibold text-body-emphasis',
          hidden: details.max_salary === null || details.max_salary === undefined,
        },
        {
          label: 'Status',
          value: details.is_active ? 'Active' : 'Inactive',
          badge: details.is_active ? 'active' : 'inactive',
        },
      ],
    },
  ];

  if (details.description?.trim()) {
    sections.push({
      title: 'Description & Notes',
      titleIcon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Description',
          value: details.description.trim(),
          colProps: { xs: 12 },
        },
      ],
    });
  }

  return sections;
}

/**
 * Declarative Detail Configuration for Salary Grade Quick View
 */
export const salaryGradeDetailConfig = {
  title: (record) => record?.grade_name,
  subtitle: (record) => (record?.grade_code ? `Grade Code: ${record.grade_code}` : null),
  status: (record) => (record?.is_active ? 'active' : 'inactive'),

  stats: [
    {
      label: 'Minimum Salary',
      icon: 'solar:dollar-broken',
      value: (record) =>
        record?.min_salary !== null && record?.min_salary !== undefined
          ? formatCurrency(record.min_salary)
          : null,
      variant: 'primary',
    },
    {
      label: 'Maximum Salary',
      icon: 'solar:dollar-broken',
      value: (record) =>
        record?.max_salary !== null && record?.max_salary !== undefined
          ? formatCurrency(record.max_salary)
          : null,
      variant: 'success',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => (
        <StatusBadge value={record?.is_active ? 'active' : 'inactive'} />
      ),
    },
  ],

  buildSections: buildSalaryGradeDetailsSections,
};

export default salaryGradeDetailConfig;
