import { formatCurrency } from '@/core';

export function buildSalaryDeductionDetailsSections(details) {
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
          value: details.deduction_name || '—',
          className: 'fw-semibold text-dark',
        },
        {
          label: 'Deduction Code',
          value: details.deduction_code || null,
          className: 'font-monospace text-muted',
          hidden: !details.deduction_code,
        },
        {
          label: 'Category',
          value: details.category_display || details.category || '—',
        },
        {
          label: 'Calculation Type',
          value: details.calculation_type_display || (isPercentage ? 'Percentage of Gross Salary' : 'Fixed Amount'),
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
          hidden: !hasCompany,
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

export const salaryDeductionDetailConfig = {
  title: (record) => record?.deduction_name || 'Salary Deduction',
  subtitle: (record) => (record?.deduction_code ? `Code: ${record.deduction_code}` : ''),
  status: (record) => (record?.is_active ? 'active' : 'inactive'),
  stats: [
    {
      label: 'Calculation Type',
      value: (record) => record?.calculation_type_display || record?.calculation_type || '—',
    },
    {
      label: 'Default Deduction',
      value: (record) => {
        if (!record) return '—';
        if (record.calculation_type === 'PERCENTAGE') return `${record.default_amount}%`;
        return formatCurrency(record.default_amount);
      },
    },
    {
      label: 'Mandatory',
      value: (record) => (record?.is_mandatory ? 'Yes' : 'No'),
    },
  ],
};

export default buildSalaryDeductionDetailsSections;
