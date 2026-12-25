import { formatCurrency, StatusBadge } from '@/core';

/**
 * Builds canonical 2-section details grid for Salary Allowance Type modal previews.
 * Clean, contract-bound fields with zero defensive guessing ladders.
 */
export function buildSalaryAllowanceDetailsSections(details) {
  if (!details) return [];

  const company = details?.company_details;
  const companyName = company?.name || details?.company_name;
  const shortName = company?.short_name ? ` (${company.short_name})` : '';
  const formattedCompany = companyName ? `${companyName}${shortName}` : null;

  const isPercentage = details?.calculation_type === 'PERCENTAGE';
  const numAmount = Number(details?.default_amount);
  const formattedAmount = isPercentage
    ? `${details?.default_amount}%`
    : !isNaN(numAmount)
    ? formatCurrency(numAmount)
    : details?.default_amount;

  const sections = [
    {
      title: 'Allowance Specifications',
      titleIcon: 'solar:wallet-money-broken',
      fields: [
        {
          label: 'Allowance Name',
          value: details.allowance_name,
          className: 'fw-semibold text-body-emphasis',
        },
        {
          label: 'Allowance Code',
          value: details.allowance_code || null,
          className: 'font-monospace text-muted',
          hidden: !details.allowance_code,
        },
        {
          label: 'Calculation Type',
          value:
            details.calculation_type_display ||
            (isPercentage ? 'Percentage of Base Salary' : 'Fixed Amount'),
        },
        {
          label: 'Default Amount',
          value: formattedAmount,
          className: 'font-monospace fw-semibold text-primary',
        },
        {
          label: 'Associated Company',
          value: formattedCompany,
          hidden: !formattedCompany,
        },
        {
          label: 'Taxable Allowance',
          value: details.is_taxable ? 'Subject to Tax' : 'Non-Taxable',
          badge: details.is_taxable ? 'warning' : 'secondary',
        },
        {
          label: 'Mandatory Status',
          value: details.is_mandatory ? 'Mandatory for All' : 'Optional / Discretionary',
          badge: details.is_mandatory ? 'danger' : 'secondary',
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

/**
 * Declarative Detail Configuration for Salary Allowance Type Quick View
 */
export const salaryAllowanceDetailConfig = {
  title: (record) => record?.allowance_name,
  subtitle: (record) => (record?.allowance_code ? `Code: ${record.allowance_code}` : null),
  status: (record) => (record?.is_active ? 'active' : 'inactive'),

  stats: [
    {
      label: 'Calculation Type',
      icon: 'solar:calculator-broken',
      value: (record) =>
        record?.calculation_type_display ||
        (record?.calculation_type === 'PERCENTAGE'
          ? 'Percentage of Base Salary'
          : 'Fixed Amount'),
      variant: 'info',
    },
    {
      label: 'Default Amount',
      icon: 'solar:dollar-broken',
      value: (record) => {
        if (record?.default_amount === null || record?.default_amount === undefined) return null;
        return record?.calculation_type === 'PERCENTAGE'
          ? `${record.default_amount}%`
          : formatCurrency(record.default_amount);
      },
      variant: 'primary',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => (
        <StatusBadge value={record?.is_active ? 'active' : 'inactive'} />
      ),
    },
  ],

  buildSections: buildSalaryAllowanceDetailsSections,
};

export default salaryAllowanceDetailConfig;
