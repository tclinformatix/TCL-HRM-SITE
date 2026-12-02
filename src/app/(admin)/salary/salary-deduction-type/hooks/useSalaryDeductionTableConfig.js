import { useMemo } from 'react';
import {
  defineColumn,
  formatCurrency,
  makeBadgeColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeStatusColumn,
} from '@/core';

export function useSalaryDeductionTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'deduction_code',
        label: 'Code',
        align: 'center',
        copyable: true,
      }),
      defineColumn({
        key: 'deduction_name',
        label: 'Deduction Name',
        render: (value) => (
          <span className="fw-semibold text-body-emphasis fs-13">{value}</span>
        ),
      }),
      makeBadgeColumn({
        key: 'category',
        label: 'Category',
        align: 'start',
        size: 'md',
        variant: 'secondary',
        displayKey: 'category_display',
        badgeClassName: 'text-capitalize',
      }),
      makeBadgeColumn({
        key: 'calculation_type',
        label: 'Calculation Type',
        align: 'start',
        size: 'md',
        variantMap: { PERCENTAGE: 'primary', FIXED: 'info' },
        variant: 'info',
        icon: (value) =>
          value === 'PERCENTAGE' ? 'solar:pie-chart-2-broken' : 'solar:banknote-2-broken',
        displayKey: 'calculation_type_display',
        labelMap: {
          PERCENTAGE: 'Percentage of Gross Salary',
          FIXED: 'Fixed Amount',
        },
      }),
      defineColumn({
        key: 'default_amount',
        label: 'Default Amount',
        align: 'end',
        render: (value, row) => {
          if (value === undefined || value === null || value === '') return null;
          const isPercentage = row?.calculation_type === 'PERCENTAGE';
          return (
            <span className="fw-semibold text-body-emphasis fs-13 font-monospace">
              {isPercentage ? `${value}%` : formatCurrency(value)}
            </span>
          );
        },
      }),
      makeCurrencyColumn({
        key: 'max_deduction_amount',
        label: 'Max Limit',
        tone: 'muted',
        weight: 'normal',
      }),
      makeBadgeColumn({
        key: 'is_mandatory',
        label: 'Mandatory',
        size: 'md',
        getValue: (_, value) => Boolean(value),
        labelMap: { true: 'Mandatory', false: 'Optional' },
        variantMap: { true: 'danger', false: 'secondary' },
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

export default useSalaryDeductionTableConfig;
