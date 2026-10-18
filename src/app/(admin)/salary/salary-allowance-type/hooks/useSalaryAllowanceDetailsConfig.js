import { useMemo } from 'react';
import { formatCurrency } from '@/core';

export function buildSalaryAllowanceDetailsSections(details) {
  if (!details) return [];

  const company =
    details?.company_details ||
    (typeof details?.company === 'object' && details?.company !== null ? details.company : {});
  const companyName =
    company?.name ||
    details?.company_name ||
    (typeof details?.company === 'string' && isNaN(Number(details?.company)) ? details.company : null);
  const shortName = company?.short_name ? ` (${company.short_name})` : '';
  const hasCompany = Boolean(companyName && companyName !== '—');
  const formattedCompany = hasCompany ? `${companyName}${shortName}` : null;

  const isPercentage = details?.calculation_type === 'PERCENTAGE';
  const numAmount = Number(details?.default_amount);
  const formattedAmount = isPercentage
    ? `${details?.default_amount}%`
    : !isNaN(numAmount)
    ? formatCurrency(numAmount)
    : details?.default_amount || '—';

  const sections = [
    {
      title: 'Allowance Specifications',
      titleIcon: 'solar:wallet-money-broken',
      fields: [
        {
          label: 'Allowance Name',
          value: details.allowance_name || '—',
          className: 'fw-semibold text-dark',
        },
        {
          label: 'Allowance Code',
          value: details.allowance_code || null,
          className: 'font-monospace text-muted',
          hidden: !details.allowance_code,
        },
        {
          label: 'Calculation Type',
          value: details.calculation_type_display || (isPercentage ? 'Percentage of Base Salary' : 'Fixed Amount'),
        },
        {
          label: 'Default Amount',
          value: formattedAmount,
          className: 'font-monospace fw-semibold text-primary',
        },
        {
          label: 'Associated Company',
          value: formattedCompany,
          hidden: !hasCompany,
        },
        {
          label: 'Taxable Allowance',
          value: details.is_taxable ? 'Subject to Tax' : 'Non-Taxable',
          badge: details.is_taxable ? 'warning' : 'secondary',
        },
        {
          label: 'Mandatory Status',
          value: details.is_mandatory ? 'Mandatory for All' : 'Optional / Discretionary',
          badge: details.is_mandatory ? 'danger' : 'light',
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
      title: 'Description & Guidelines',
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

export function useSalaryAllowanceDetailsConfig({ details } = {}) {
  const sections = useMemo(() => buildSalaryAllowanceDetailsSections(details), [details]);
  return { sections };
}

export default useSalaryAllowanceDetailsConfig;
