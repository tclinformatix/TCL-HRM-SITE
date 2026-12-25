import { useMemo } from 'react';
import {
  defineColumn,
  formatCurrency,
  makeBadgeColumn,
  makeCodeColumn,
  makeStatusColumn,
} from '@/core';

const CALC_TYPE_VARIANTS = {
  FIXED: 'info',
  PERCENTAGE: 'primary',
  PERFORMANCE: 'warning',
};

const CALC_TYPE_ICONS = {
  FIXED: 'solar:tag-price-broken',
  PERCENTAGE: 'solar:pie-chart-2-broken',
  PERFORMANCE: 'solar:chart-square-broken',
};

export function useBonusTypesTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'bonus_code',
        label: 'Code',
        align: 'center',
        copyable: true,
      }),
      defineColumn({
        key: 'bonus_name',
        label: 'Bonus Name',
        render: (value) => (
          <span className="fw-semibold text-body-emphasis fs-13">{value}</span>
        ),
      }),
      makeBadgeColumn({
        key: 'calculation_type',
        label: 'Calculation Type',
        align: 'start',
        size: 'md',
        variantMap: CALC_TYPE_VARIANTS,
        icon: (type) => CALC_TYPE_ICONS[type] || 'solar:calculator-minimalistic-broken',
        displayKey: 'calculation_type_display',
        labelMap: {
          FIXED: 'Fixed Amount',
          PERCENTAGE: 'Percentage of Salary',
          PERFORMANCE: 'Performance Based',
        },
      }),
      defineColumn({
        key: 'value_display',
        label: 'Amount / Rate',
        align: 'end',
        render: (_val, row) => {
          const type = row?.calculation_type;

          if (type === 'FIXED') {
            const amt = row?.default_amount;
            if (amt === undefined || amt === null || amt === '') return null;
            const num = Number(amt);
            return (
              <span className="fw-semibold text-body-emphasis font-monospace fs-13">
                {row?.amount_display
                  ? `৳${row.amount_display}`
                  : !isNaN(num)
                    ? formatCurrency(num)
                    : amt}
              </span>
            );
          }

          if (type === 'PERCENTAGE') {
            const pct = row?.percentage;
            if (pct !== null && pct !== undefined && pct !== '') {
              return (
                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace fs-12 px-2 py-1">
                  {pct}% of salary
                </span>
              );
            }
            return null;
          }

          if (type === 'PERFORMANCE') {
            if (row?.default_amount) {
              const num = Number(row.default_amount);
              return (
                <span className="fw-semibold text-body-emphasis font-monospace fs-13">
                  {row?.amount_display
                    ? `৳${row.amount_display}`
                    : !isNaN(num)
                      ? formatCurrency(num)
                      : row.default_amount}
                </span>
              );
            }
            return <span className="text-muted fst-italic fs-12">Performance Based</span>;
          }

          return null;
        },
      }),
      makeBadgeColumn({
        key: 'is_taxable',
        label: 'Tax Treatment',
        size: 'md',
        getValue: (_, value) => Boolean(value),
        labelMap: { true: 'Taxable', false: 'Non-Taxable' },
        variantMap: { true: 'warning', false: 'secondary' },
      }),
      makeBadgeColumn({
        key: 'is_recurring',
        label: 'Recurrence',
        size: 'md',
        getValue: (_, value) => Boolean(value),
        labelMap: { true: 'Recurring', false: 'One-Time' },
        variantMap: { true: 'success', false: 'secondary' },
      }),
      makeStatusColumn({
        key: 'is_active',
        getValue: (_, value) => (value ? 'ACTIVE' : 'INACTIVE'),
      }),
    ],
    []
  );

  return { columns };
}

export default useBonusTypesTableConfig;
