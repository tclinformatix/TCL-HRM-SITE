import { formatCurrency } from '@/core';

export function buildBonusTypeDetailsSections(details) {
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
      : details?.calculation_type || '—');

  let benefitValueDisplay = '—';
  if (isFixed) {
    const num = Number(details?.default_amount);
    benefitValueDisplay = details?.amount_display
      ? `৳${details.amount_display}`
      : !isNaN(num)
      ? formatCurrency(num)
      : details?.default_amount || '—';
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
          value: details.bonus_name || '—',
          className: 'fw-semibold text-dark',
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
          hidden: !hasCompany,
        },
        {
          label: 'Tax Treatment',
          value: details.is_taxable ? 'Taxable (Subject to payroll withholding)' : 'Non-Taxable (Tax-exempt)',
          badge: details.is_taxable ? 'warning' : 'secondary',
        },
        {
          label: 'Disbursement Recurrence',
          value: details.is_recurring ? 'Recurring Cycle' : 'One-Time Ad-Hoc',
          badge: details.is_recurring ? 'info' : 'light',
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

export const bonusTypeDetailConfig = {
  title: (record) => record?.bonus_name || 'Bonus Type',
  subtitle: (record) => (record?.bonus_code ? `Code: ${record.bonus_code}` : ''),
  status: (record) => (record?.is_active ? 'active' : 'inactive'),
  stats: [
    {
      label: 'Calculation Type',
      value: (record) => record?.calculation_type_display || record?.calculation_type || '—',
    },
    {
      label: 'Benefit Value',
      value: (record) => {
        if (!record) return '—';
        if (record.calculation_type === 'PERCENTAGE') return `${record.percentage}% of Salary`;
        if (record.default_amount) return formatCurrency(record.default_amount);
        return 'Performance Based';
      },
    },
    {
      label: 'Taxable',
      value: (record) => (record?.is_taxable ? 'Yes' : 'No'),
    },
  ],
};

export default buildBonusTypeDetailsSections;
