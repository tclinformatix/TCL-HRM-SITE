import { formatCurrency, StatusBadge } from '@/core';

/**
 * Builds canonical details grid for Bonus Type modal previews.
 * Clean, contract-bound fields with zero defensive guessing ladders.
 */
export function buildBonusTypeDetailsSections(details) {
  if (!details) return [];

  const company = details?.company_details;
  const companyName = company?.name || details?.company_name;
  const shortName = company?.short_name ? ` (${company.short_name})` : '';
  const formattedCompany = companyName ? `${companyName}${shortName}` : null;

  const isFixed = details?.calculation_type === 'FIXED';
  const isPercentage = details?.calculation_type === 'PERCENTAGE';
  const isPerformance = details?.calculation_type === 'PERFORMANCE';

  const calculationDisplay =
    details?.calculation_type_display ||
    (isFixed
      ? 'Fixed Amount'
      : isPercentage
      ? 'Percentage of Salary'
      : isPerformance
      ? 'Performance Based'
      : details?.calculation_type);

  let benefitValueDisplay = null;
  if (isFixed) {
    const num = Number(details?.default_amount);
    benefitValueDisplay = details?.amount_display
      ? `৳${details.amount_display}`
      : !isNaN(num) && details?.default_amount !== null && details?.default_amount !== ''
      ? formatCurrency(num)
      : details?.default_amount;
  } else if (isPercentage) {
    benefitValueDisplay = `${details?.percentage}% of Base Salary`;
  } else if (isPerformance) {
    if (details?.default_amount) {
      const num = Number(details.default_amount);
      benefitValueDisplay = details.amount_display
        ? `৳${details.amount_display}`
        : !isNaN(num)
        ? formatCurrency(num)
        : details.default_amount;
    } else {
      benefitValueDisplay = 'Performance Based / Variable';
    }
  }

  const sections = [
    {
      title: 'Bonus Specifications',
      titleIcon: 'solar:gift-broken',
      fields: [
        {
          label: 'Bonus Name',
          value: details.bonus_name,
          className: 'fw-semibold text-body-emphasis',
        },
        {
          label: 'Bonus Code',
          value: details.bonus_code || null,
          className: 'font-monospace text-muted',
          hidden: !details?.bonus_code,
        },
        {
          label: 'Calculation Type',
          value: calculationDisplay,
        },
        {
          label: 'Benefit Value / Rate',
          value: benefitValueDisplay,
          className: 'font-monospace fw-semibold text-primary',
        },
        {
          label: 'Associated Company',
          value: formattedCompany,
          hidden: !formattedCompany,
        },
        {
          label: 'Tax Treatment',
          value: details.is_taxable ? 'Taxable (Subject to payroll withholding)' : 'Non-Taxable (Tax-exempt)',
          badge: details.is_taxable ? 'warning' : 'secondary',
        },
        {
          label: 'Disbursement Recurrence',
          value: details.is_recurring ? 'Recurring Cycle' : 'One-Time Ad-Hoc',
          badge: details.is_recurring ? 'info' : 'secondary',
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
      title: 'Description & Policy Notes',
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
 * Declarative Detail Configuration for Bonus Type Quick View
 */
export const bonusTypeDetailConfig = {
  title: (record) => record?.bonus_name,
  subtitle: (record) => (record?.bonus_code ? `Code: ${record.bonus_code}` : null),
  status: (record) => (record?.is_active ? 'active' : 'inactive'),
  stats: [
    {
      label: 'Calculation Type',
      icon: 'solar:calculator-broken',
      value: (record) =>
        record?.calculation_type_display ||
        (record?.calculation_type === 'FIXED'
          ? 'Fixed Amount'
          : record?.calculation_type === 'PERCENTAGE'
          ? 'Percentage of Salary'
          : record?.calculation_type === 'PERFORMANCE'
          ? 'Performance Based'
          : record?.calculation_type),
      variant: 'info',
    },
    {
      label: 'Benefit Value',
      icon: 'solar:dollar-broken',
      value: (record) => {
        if (!record) return null;
        if (record.calculation_type === 'PERCENTAGE') return `${record.percentage}% of Salary`;
        if (record.default_amount) return formatCurrency(record.default_amount);
        return 'Performance Based';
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
  buildSections: buildBonusTypeDetailsSections,
};

export default bonusTypeDetailConfig;

