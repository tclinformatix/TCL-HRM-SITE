import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, IconifyIcon, StatusBadge } from '@/core';
import { formatTaxCurrency } from '../utils/taxFormatters';

export const useTaxSummaryTableConfig = ({
  onViewSummary,
  onViewEmployees,
} = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Payroll Run',
        underlineOnHover: true,
        width: 300,
        render: (value) => (
          <div className="d-flex align-items-center gap-2">
            <div
              className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px' }}
            >
              <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-16" />
            </div>
            <span className="text-body fw-medium fs-14">{value || '—'}</span>
          </div>
        ),
      }),
      defineColumn({
        key: 'company_name',
        label: 'Company',
        width: 250,
        render: (value) => <span className="fw-medium text-body">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'pay_period_name',
        label: 'Pay Period',
        width: 140,
        render: (value) => <span className="text-muted">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'fiscal_start_year',
        label: 'Fiscal Year',
        width: 200,
        render: (_value, row) => (
          <small className="text-muted">
            {row.fiscal_start_year && row.fiscal_end_year
              ? `${row.fiscal_start_year} to ${row.fiscal_end_year}`
              : '—'}
          </small>
        ),
      }),
      defineColumn({
        key: 'total_employees',
        label: 'Employees',
        width: 110,
        align: 'center',
        render: (value) => (
          <Badge bg="secondary-subtle" className="text-body border fs-12 fw-semibold">
            {value || 0}
          </Badge>
        ),
      }),
      defineColumn({
        key: 'total_net_pay',
        label: 'Total Net Pay',
        width: 160,
        align: 'right',
        render: (value) => (
          <span className="fw-medium font-monospace text-body">
            ৳{formatTaxCurrency(value)}
          </span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 120,
        render: (value, row) => (
          <StatusBadge value={value} status_display={row.status_display} />
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'viewSummary',
        label: 'View tax summary',
        icon: 'solar:chart-square-broken',
        variant: 'soft-info',
        title: 'View tax summary',
        onClick: (record) => onViewSummary?.(record?.id),
        visible: true,
      },
      {
        key: 'viewEmployees',
        label: 'View employees with tax',
        icon: 'solar:users-group-two-rounded-broken',
        variant: 'soft-primary',
        title: 'View employees with tax',
        onClick: (record) => onViewEmployees?.(record?.id),
        visible: true,
      },
    ],
    [onViewSummary, onViewEmployees]
  );

  return { columns, actions, searchPlaceholder: 'Search by run name or pay period...' };
};

export default useTaxSummaryTableConfig;
