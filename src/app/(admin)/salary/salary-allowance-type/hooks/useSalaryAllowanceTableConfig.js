import { useMemo } from 'react';
import { StatusBadge, IconifyIcon, formatCurrency } from '@/core';
import { SALARY_ALLOWANCE_CONFIG } from '../config/module.config';

export function useSalaryAllowanceTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'allowance_code',
        label: 'Code',
        copyable: true,
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value) =>
          value ? (
            <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
              {value}
            </span>
          ) : (
            <span className="text-muted fs-12 font-monospace">—</span>
          ),
      },
      {
        key: 'allowance_name',
        label: 'Allowance Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value) => (
          <span className="fw-semibold text-dark fs-13">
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
          const isPercentage = value === 'PERCENTAGE';
          const display =
            row?.calculation_type_display ||
            (isPercentage ? 'Percentage of Base Salary' : 'Fixed Amount');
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
            <span className="fw-semibold text-dark fs-13 font-monospace">
              {isPercentage ? `${value}%` : formatCurrency(value)}
            </span>
          );
        },
      },
      {
        key: 'is_taxable',
        label: 'Taxable',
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
                  : 'bg-secondary-subtle text-secondary border border-secondary-subtle'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isTaxable ? 'Taxable' : 'Non-Taxable'}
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
                  : 'bg-light text-muted border'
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

  const actions = SALARY_ALLOWANCE_CONFIG.listActions;

  return { columns, actions };
}

export default useSalaryAllowanceTableConfig;
