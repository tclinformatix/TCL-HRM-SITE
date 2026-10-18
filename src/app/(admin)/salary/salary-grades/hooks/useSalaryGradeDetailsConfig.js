import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';

export function buildSalaryGradeDetailsSections(details) {
  if (!details) return [];

  const company = details?.company_details || {};
  const companyName = company?.name || details?.company_name || '—';
  const shortName = company?.short_name ? ` (${company.short_name})` : '';

  const hasCompany = Boolean(companyName && companyName !== '—');

  const sections = [
    {
      title: 'Grade Specifications',
      titleIcon: 'solar:card-broken',
      fields: [
        {
          label: 'Grade Name',
          value: details.grade_name || '—',
          className: 'fw-semibold text-dark',
        },
        {
          label: 'Grade Code',
          value: details.grade_code || null,
          className: 'font-monospace text-muted',
          hidden: !details.grade_code,
        },
        {
          label: 'Associated Company',
          value: `${companyName}${shortName}`,
          hidden: !hasCompany,
        },
        {
          label: 'Minimum Salary',
          value: details.min_salary !== null && details.min_salary !== undefined ? formatCurrency(details.min_salary) : null,
          className: 'font-monospace fw-semibold text-dark',
          hidden: details.min_salary === null || details.min_salary === undefined,
        },
        {
          label: 'Maximum Salary',
          value: details.max_salary !== null && details.max_salary !== undefined ? formatCurrency(details.max_salary) : null,
          className: 'font-monospace fw-semibold text-dark',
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

export function useSalaryGradeDetailsConfig({ details } = {}) {
  const sections = useMemo(() => buildSalaryGradeDetailsSections(details), [details]);
  return { sections };
}

export default useSalaryGradeDetailsConfig;
