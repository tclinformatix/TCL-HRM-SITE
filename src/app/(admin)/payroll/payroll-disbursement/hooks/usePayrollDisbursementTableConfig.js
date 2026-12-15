import React, { useMemo } from 'react';
import { defineColumn, formatDateText } from '@/core';
import DisbursementProgress from '@/components/payroll/DisbursementProgress';
import { formatCurrency } from '@/utils/numberFormatter';

export const usePayrollDisbursementTableConfig = ({ onOpenRun } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Payroll Run',
        underlineOnHover: true,
        render: (value, row) => (
          <div style={{ maxWidth: 300, whiteSpace: 'normal' }}>
            <div className="fw-semibold text-body">{value}</div>
            <small className="text-muted">
              {row.pay_period_name}
              {row.approved_at && ` · approved ${formatDateText(row.approved_at)}`}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'locations',
        label: 'Locations',
        render: (value) => {
          const names = (value || []).map((l) => l.name);
          return (
            <span
              className="text-muted fs-13 d-inline-block text-truncate"
              style={{ maxWidth: 260 }}
              title={names.join(', ')}
            >
              {names.length > 2
                ? `${names.slice(0, 2).join(', ')} +${names.length - 2}`
                : names.join(', ') || '—'}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'record_count',
        label: 'People',
        align: 'center',
        render: (value, row) => (
          <div className="text-center">
            <div className="fw-semibold">{value}</div>
            <small className="text-muted">{row.paid_count} paid</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'paid_total',
        label: 'Progress',
        render: (value, row) => (
          <DisbursementProgress
            compact
            netTotal={row.net_total}
            paidTotal={value}
            heldAmount={row.held_amount}
            partialCount={row.partial_count}
            heldCount={row.held_count}
          />
        ),
      }),
      defineColumn({
        key: 'outstanding_total',
        label: 'Still to Pay',
        align: 'right',
        render: (value, row) => (
          <div className="text-end">
            <div className="fw-bold font-monospace text-primary">{formatCurrency(value)}</div>
            <small className="text-muted font-monospace">of {formatCurrency(row.net_total)}</small>
          </div>
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [{ key: 'view', label: 'Open', icon: 'solar:card-send-broken', onClick: onOpenRun }],
    [onOpenRun]
  );

  return { columns, actions };
};

export default usePayrollDisbursementTableConfig;
