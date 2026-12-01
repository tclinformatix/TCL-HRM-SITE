import { formatCurrency, StatusBadge } from '@/core';

/**
 * Builds canonical details grid for Salary Deduction Type modal previews.
 * Clean, contract-bound fields with zero defensive guessing ladders.
 */
export function buildSalaryDeductionDetailsSections(details) {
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

  const maxAmountNum = Number(details?.max_deduction_amount);
  const formattedMaxAmount =
    !isNaN(maxAmountNum) && details?.max_deduction_amount !== null && details?.max_deduction_amount !== ''
      ? formatCurrency(maxAmountNum)
      : 'No cap specified';

  const sections = [
    {
      title: 'Deduction Specifications',
      titleIcon: 'solar:card-recive-broken',
      fields: [
        {
          label: 'Deduction Name',
          value: details.deduction_name,
          className: 'fw-semibold text-body-emphasis',
        },
        {
          label: 'Deduction Code',
          value: details.deduction_code || null,
          className: 'font-monospace text-muted',
          hidden: !details.deduction_code,
        },
        {
          label: 'Category',
          value: details.category_display || details.category,
        },
        {
          label: 'Calculation Type',
          value:
            details.calculation_type_display ||
            (isPercentage ? 'Percentage of Gross Salary' : 'Fixed Amount'),
        },
        {
          label: 'Default Deduction',
          value: formattedAmount,
          className: 'font-monospace fw-semibold text-danger',
        },
        {
          label: 'Maximum Cap',
          value: formattedMaxAmount,
          className: 'font-monospace text-muted',
          hidden: !details?.max_deduction_amount,
        },
        {
          label: 'Associated Company',
          value: formattedCompany,
          hidden: !formattedCompany,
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
 * Declarative Detail Configuration for Salary Deduction Type Quick View
 */
export const salaryDeductionDetailConfig = {
  title: (record) => record?.deduction_name,
  subtitle: (record) => (record?.deduction_code ? `Code: ${record.deduction_code}` : null),
  status: (record) => (record?.is_active ? 'active' : 'inactive'),
  stats: [
    {
      label: 'Calculation Type',
      icon: 'solar:calculator-broken',
      value: (record) =>
        record?.calculation_type_display ||
        (record?.calculation_type === 'PERCENTAGE'
          ? 'Percentage of Gross Salary'
          : 'Fixed Amount'),
      variant: 'info',
    },
    {
      label: 'Default Deduction',
      icon: 'solar:dollar-broken',
      value: (record) => {
        if (record?.default_amount === null || record?.default_amount === undefined) return null;
        return record?.calculation_type === 'PERCENTAGE'
          ? `${record.default_amount}%`
          : formatCurrency(record.default_amount);
      },
      variant: 'danger',
    },
    {
      label: 'Status',
      icon: 'solar:check-circle-broken',
      render: (record) => (
        <StatusBadge value={record?.is_active ? 'active' : 'inactive'} />
      ),
    },
  ],
  buildSections: buildSalaryDeductionDetailsSections,
};

export default salaryDeductionDetailConfig;
