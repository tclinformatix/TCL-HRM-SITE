import { useMemo } from 'react';
import { StatusBadge, IconifyIcon, formatCurrency } from '@/core';

export function useSalaryDeductionTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'deduction_code',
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
        key: 'deduction_name',
        label: 'Deduction Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value) => (
          <span className="fw-semibold text-body-emphasis fs-13">
            {value}
          </span>
        ),
      },
      {
        key: 'category',
        label: 'Category',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const display = row?.category_display || value;
          return (
            <span className="badge bg-body-tertiary text-body-secondary border fs-12 text-capitalize">
              {display}
            </span>
          );
        },
      },
      {
        key: 'calculation_type',
        label: 'Calculation Type',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const isPercentage = value === 'PERCENTAGE';
          const display =
            row?.calculation_type_display ||
            (isPercentage
              ? 'Percentage of Gross Salary'
              : 'Fixed Amount');
          return (
            <span
              className={`badge ${
                isPercentage
                  ? 'bg-primary-subtle text-primary border border-primary-subtle'
                  : 'bg-info-subtle text-info border border-info-subtle'
              } px-2 py-1 fs-12 fw-medium`}
            >
              <IconifyIcon
                icon={
                  isPercentage
                    ? 'solar:pie-chart-2-broken'
                    : 'solar:banknote-2-broken'
                }
                className="me-1 fs-13 align-middle"
              />
              {display}
            </span>
          );
        },
      },
      {
        key: 'default_amount',
        label: 'Default Amount',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value, row) => {
          if (value === undefined || value === null || value === '') return null;
          const isPercentage = row?.calculation_type === 'PERCENTAGE';
          return (
            <span className="fw-semibold text-body-emphasis fs-13 font-monospace">
              {isPercentage ? `${value}%` : formatCurrency(value)}
            </span>
          );
        },
      },
      {
        key: 'max_deduction_amount',
        label: 'Max Limit',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value) => {
          if (value === undefined || value === null || value === '') return <span className="text-muted fs-12">—</span>;
          return (
            <span className="text-muted fs-13 font-monospace">
              {formatCurrency(value)}
            </span>
          );
        },
      },
      {
        key: 'is_mandatory',
        label: 'Mandatory',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value) => {
          const isMandatory = Boolean(value);
          return (
            <span
              className={`badge ${
                isMandatory
                  ? 'bg-danger-subtle text-danger border border-danger-subtle'
                  : 'bg-body-tertiary text-muted border'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isMandatory ? 'Mandatory' : 'Optional'}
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

export default useSalaryDeductionTableConfig;
