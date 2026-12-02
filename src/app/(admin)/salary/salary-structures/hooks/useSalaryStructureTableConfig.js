import { useMemo } from 'react';
import {
  IconifyIcon,
  defineColumn,
  makeBadgeColumn,
  makeCurrencyColumn,
  makeEntityLinkColumn,
  makeQuantityColumn,
  makeStatusColumn,
} from '@/core';
import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';

/**
 * Pure column definition builder for Salary Structures listing table.
 */
export const buildSalaryStructureTableColumns = ({
  basePath = SALARY_STRUCTURE_CONFIG.basePath,
} = {}) => [
  makeEntityLinkColumn({
    key: 'structure_name',
    label: 'Structure Name',
    basePath,
    subTextKey: 'description',
    subTextTruncate: 240,
  }),
  makeBadgeColumn({
    key: 'salary_grade_name',
    label: 'Salary Grade',
    align: 'start',
    size: 'md',
    variant: 'secondary',
    badgeClassName: 'font-monospace',
    getValue: (row, value) =>
      value || row?.salary_grade_name || row?.salary_grade_details?.grade_name,
  }),
  makeBadgeColumn({
    key: 'salary_type',
    label: 'Salary Type',
    align: 'start',
    size: 'md',
    getValue: (row, value) => ((value || row?.salary_type) === 'HOURLY' ? 'HOURLY' : 'BASE'),
    labelMap: { HOURLY: 'Hourly Rate', BASE: 'Base Salary' },
    variantMap: { HOURLY: 'warning', BASE: 'primary' },
  }),
  makeCurrencyColumn({
    key: 'rate_or_base',
    label: 'Salary / Rate',
    align: 'start',
    getValue: (row) => (row?.salary_type === 'HOURLY' ? row?.hourly_rate : row?.base_salary),
    suffix: (_, row) => (row?.salary_type === 'HOURLY' ? ' / hr' : undefined),
  }),
  defineColumn({
    key: 'components',
    label: 'Components',
    render: (_val, row) => {
      const record = row || {};
      return (
        <div className="d-flex align-items-center gap-1 flex-wrap">
          <span
            className="badge bg-info-subtle text-info border border-info-subtle fs-11 fw-medium px-2 py-1"
            title={`${record.allowances_count || 0} Allowance Types`}
          >
            <IconifyIcon icon="solar:wallet-money-broken" className="me-1" />
            {record.allowances_count || 0} Allowances
          </span>
          <span
            className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11 fw-medium px-2 py-1"
            title={`${record.deductions_count || 0} Deduction Types`}
          >
            <IconifyIcon icon="solar:hand-money-broken" className="me-1" />
            {record.deductions_count || 0} Deductions
          </span>
        </div>
      );
    },
  }),
  makeQuantityColumn({
    key: 'employees_count',
    label: 'Employees',
    align: 'start',
    decimals: 0,
    asBadge: true,
    badgeVariant: 'secondary',
    icon: 'solar:users-group-two-rounded-broken',
    getValue: (row, value) => (value !== undefined ? value : (row?.employees_count ?? 0)),
  }),
  makeStatusColumn({
    key: 'is_active',
    align: 'start',
    getValue: (row, value) => ((value !== undefined ? value : row?.is_active) ? 'active' : 'inactive'),
  }),
];

/**
 * Standard table configuration hook for Salary Structures.
 */
export const useSalaryStructureTableConfig = ({
  basePath = SALARY_STRUCTURE_CONFIG.basePath,
} = {}) => {
  const columns = useMemo(() => buildSalaryStructureTableColumns({ basePath }), [basePath]);

  return { columns };
};

export default useSalaryStructureTableConfig;
