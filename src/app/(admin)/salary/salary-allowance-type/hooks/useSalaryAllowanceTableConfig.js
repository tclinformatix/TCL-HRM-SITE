import { useMemo } from 'react';
import {
  defineColumn,
  formatCurrency,
  makeBadgeColumn,
  makeCodeColumn,
  makeStatusColumn,
} from '@/core';

export function useSalaryAllowanceTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'allowance_code',
        label: 'Code',
        align: 'center',
        copyable: true,
      }),
      defineColumn({
        key: 'allowance_name',
        label: 'Allowance Name',
        render: (value) => (
          <span className="fw-semibold text-body-emphasis fs-13">{value}</span>
        ),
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
          PERCENTAGE: 'Percentage of Base Salary',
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
      makeBadgeColumn({
        key: 'is_taxable',
        label: 'Taxable',
        size: 'md',
        getValue: (_, value) => Boolean(value),
        labelMap: { true: 'Taxable', false: 'Non-Taxable' },
        variantMap: { true: 'warning', false: 'secondary' },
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

export default useSalaryAllowanceTableConfig;
