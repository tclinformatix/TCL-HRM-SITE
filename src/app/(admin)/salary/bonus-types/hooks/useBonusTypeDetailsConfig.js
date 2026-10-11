import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';

export function buildBonusTypeDetailsSections(details) {
  if (!details) return [];

  const company = details?.company_details || {};
  const companyName = company?.name || details?.company_name || '—';
  const shortName = company?.short_name ? ` (${company.short_name})` : '';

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

  return [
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
          value: details.bonus_code || '—',
          className: 'font-monospace text-muted',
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
          value: `${companyName}${shortName}`,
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
    {
      title: 'Description & Policy Notes',
      titleIcon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Description',
          value: details.description?.trim() ? details.description : 'No description provided.',
          colProps: { xs: 12 },
        },
      ],
    },
  ];
}

export function useBonusTypeDetailsConfig({ details } = {}) {
  const sections = useMemo(() => buildBonusTypeDetailsSections(details), [details]);
  return { sections };
}

export default useBonusTypeDetailsConfig;
