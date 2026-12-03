import { useMemo } from 'react';
import { StatusBadge, defineColumn, formatDateText } from '@/core';
import CountBadge from '@/components/ui/CountBadge';
import DisbursementProgress from '@/components/payroll/DisbursementProgress';
import { formatCurrency } from '@/utils/numberFormatter';

export const usePayrollRunTableConfig = ({
  onView,
  onDelete,
  onHistory,
  onDisburse = null,
} = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Run Name',
        underlineOnHover: true,
        render: (_val, row) => (
          <div style={{ maxWidth: 320, whiteSpace: 'normal' }}>
            <div className="fw-semibold text-body">{row.run_name || '—'}</div>
            <small className="text-muted">
              {row.pay_period_name || '—'} · #{row.id}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'location_names',
        label: 'Locations',
        render: (_val, row) => {
          const locationNames =
            row.location_names ||
            row.locations?.map((l) => l.name || l.location_name).filter(Boolean).join(', ') ||
            '—';
          const locationCount = row.location_count || row.locations?.length || 0;
          return (
            <div className="d-flex align-items-center gap-2">
              <span className="text-body text-truncate" style={{ maxWidth: 200 }} title={locationNames}>
                {locationNames}
              </span>
              {locationCount > 1 && <CountBadge count={locationCount} variant="info" />}
            </div>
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
          <span className="fw-bold text-primary font-monospace">{formatCurrency(val)}</span>
        ),
      }),
      defineColumn({
        key: 'disbursement',
        label: 'Disbursement',
        render: (val) =>
          val ? (
            <DisbursementProgress
              compact
              netTotal={val.net_total}
              paidTotal={val.paid_total}
              heldAmount={val.held_amount}
              partialCount={val.partial_count}
              heldCount={val.held_count}
            />
          ) : (
            <span className="text-muted fs-12">—</span>
          ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (val, row) => <StatusBadge value={val} status_display={row.status_display} />,
      }),
      defineColumn({
        key: 'created_at',
        label: 'Created At',
        render: (val) => (val ? formatDateText(val) : '—'),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: onView },
      { key: 'delete', onClick: onDelete, visibleWhen: (row) => row.can_delete },
      { key: 'history', onClick: onHistory },
      ...(onDisburse
        ? [
            {
              key: 'disburse',
              label: 'Disburse',
              icon: 'solar:card-send-broken',
              onClick: onDisburse,
              visibleWhen: (row) => String(row.status || '').toUpperCase() === 'APPROVED',
            },
          ]
        : []),
    ],
    [onView, onDelete, onHistory, onDisburse]
  );

  return { columns, actions };
};

export default usePayrollRunTableConfig;
