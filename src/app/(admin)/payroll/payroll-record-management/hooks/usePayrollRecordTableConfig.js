import React, { useMemo } from 'react';
import { StatusBadge, defineColumn, formatCurrency } from '@/core';
import CountBadge from '@/components/ui/CountBadge';

const formatBdt = (amount) => `৳${formatCurrency(amount || 0)}`;

export const usePayrollRecordTableConfig = ({
  onViewRecords,
  onExport,
  onDisburse = null,
  canExport = false,
} = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Payroll Run',
        underlineOnHover: true,
        render: (val, row) => (
          <div style={{ maxWidth: 320, whiteSpace: 'normal' }}>
            <div className="fw-semibold text-body">{val || '—'}</div>
            <small className="text-muted">
              {row.company_name || '—'} · {row.pay_period_name || '—'}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'locations',
        label: 'Locations',
        render: (_val, row) => {
          const names =
            row.location_names ||
            row.locations
              ?.map((l) => l.name || l.location_name)
              .filter(Boolean)
              .join(', ') ||
            '—';
          return (
            <span
              className="text-muted fs-13 d-inline-block text-truncate"
              style={{ maxWidth: 240 }}
              title={names}
            >
              {names}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'total_employees',
        label: 'Employees',
        align: 'center',
        render: (val) => <CountBadge count={val ?? 0} variant="secondary" />,
      }),
      defineColumn({
        key: 'total_net_pay',
        label: 'Total Net Pay',
        align: 'right',
        render: (val) => (
          <span className="fw-bold text-primary font-monospace">{formatBdt(val)}</span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (val, row) => (
          <StatusBadge value={val?.toLowerCase()} status_display={row.status_display} />
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Records',
        icon: 'solar:eye-broken',
        visibleWhen: (row) => row?.status !== 'DRAFT',
        onClick: onViewRecords,
      },
      {
        key: 'export',
        label: 'Export',
        icon: 'solar:download-broken',
        visibleWhen: (row) => Boolean(canExport && row?.status !== 'DRAFT'),
        onClick: onExport,
      },
      ...(onDisburse
        ? [
            {
              key: 'disburse',
              label: 'Disburse',
              icon: 'solar:card-send-broken',
              visibleWhen: (row) => row?.status === 'APPROVED',
              onClick: onDisburse,
            },
          ]
        : []),
    ],
    [onViewRecords, onExport, onDisburse, canExport]
  );

  return { columns, actions };
};

export default usePayrollRecordTableConfig;
