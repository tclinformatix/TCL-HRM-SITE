import { useMemo } from 'react';
import { StatusBadge, IconifyIcon, formatCurrency } from '@/core';

export function useBonusTypesTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'bonus_code',
        label: 'Code',
        copyable: true,
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value) =>
          value ? (
            <span className="badge bg-body-tertiary text-body-emphasis border font-monospace fs-12 px-2 py-1">
              {value}
            </span>
          ) : (
            <span className="text-muted fs-12 font-monospace">—</span>
          ),
      },
      {
        key: 'bonus_name',
        label: 'Bonus Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value) => (
          <span className="fw-semibold text-body-emphasis fs-13">
            {value}
          </span>
        ),
      },
      {
        key: 'calculation_type',
        label: 'Calculation Type',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const type = value;
          const display =
            row?.calculation_type_display ||
            (type === 'FIXED'
              ? 'Fixed Amount'
              : type === 'PERCENTAGE'
              ? 'Percentage of Salary'
              : type === 'PERFORMANCE'
              ? 'Performance Based'
              : type);

          let badgeClass = 'bg-primary-subtle text-primary border-primary-subtle';
          let iconName = 'solar:calculator-minimalistic-broken';

          if (type === 'FIXED') {
            badgeClass = 'bg-info-subtle text-info border border-info-subtle';
            iconName = 'solar:tag-price-broken';
          } else if (type === 'PERCENTAGE') {
            badgeClass = 'bg-primary-subtle text-primary border border-primary-subtle';
            iconName = 'solar:pie-chart-2-broken';
          } else if (type === 'PERFORMANCE') {
            badgeClass = 'bg-warning-subtle text-warning border border-warning-subtle';
            iconName = 'solar:chart-square-broken';
          }

          return (
            <span className={`badge border fs-12 px-2 py-1 d-inline-flex align-items-center gap-1 ${badgeClass}`}>
              <IconifyIcon icon={iconName} className="fs-13" />
              {display}
            </span>
          );
        },
      },
      {
        key: 'value_display',
        label: 'Amount / Rate',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (_val, row) => {
          const type = row?.calculation_type;

          if (type === 'FIXED') {
            const amt = row?.default_amount;
            if (amt === undefined || amt === null || amt === '') return null;
            const num = Number(amt);
            return (
              <span className="fw-semibold text-body-emphasis font-monospace fs-13">
                {row?.amount_display ? `৳${row.amount_display}` : !isNaN(num) ? formatCurrency(num) : amt}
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
                  {row?.amount_display ? `৳${row.amount_display}` : !isNaN(num) ? formatCurrency(num) : row.default_amount}
                </span>
              );
            }
            return <span className="text-muted fst-italic fs-12">Performance Based</span>;
          }

          return null;
        },
      },
      {
        key: 'is_taxable',
        label: 'Tax Treatment',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value) => {
          const isTaxable = Boolean(value);
          return (
            <span
              className={`badge ${
                isTaxable
                  ? 'bg-warning-subtle text-warning border border-warning-subtle'
                  : 'bg-body-tertiary text-body-secondary border'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isTaxable ? 'Taxable' : 'Non-Taxable'}
            </span>
          );
        },
      },
      {
        key: 'is_recurring',
        label: 'Recurrence',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value) => {
          const isRecurring = Boolean(value);
          return (
            <span
              className={`badge ${
                isRecurring
                  ? 'bg-success-subtle text-success border border-success-subtle'
                  : 'bg-body-tertiary text-muted border'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isRecurring ? 'Recurring' : 'One-Time'}
            </span>
          );
        },
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value) => <StatusBadge value={value ? 'ACTIVE' : 'INACTIVE'} />,
      },
    ],
    []
  );

  return { columns };
}

export default useBonusTypesTableConfig;

