import React, { useMemo } from 'react';
import { StatusBadge, defineColumn, formatDateText } from '@/core';
import { formatCurrency } from '@/utils/numberFormatter';
import { statusTone } from '@/utils/bankAdviceApi';

export const useBankAdviceTableConfig = ({ onView, onOpenLetter } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'reference_no',
        label: 'Reference',
        underlineOnHover: true,
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body font-monospace">{value || '—'}</div>
            <small className="text-muted">
              {row.advice_date ? formatDateText(row.advice_date) : '—'}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'bank_name',
        label: 'Bank',
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body">{value || '—'}</div>
            <small className="text-muted">{row.branch_name || '—'}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'location_names',
        label: 'Covers',
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body">
              {(value || []).join(', ') || 'Selected employees'}
            </div>
            <small className="text-muted">
              {row.employee_count} employee{row.employee_count === 1 ? '' : 's'}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (value, row) => (
          <div>
            <div className="fw-medium text-body">{value || '—'}</div>
            <small className="text-muted">{row.run_name || '—'}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'total_amount',
        label: 'Amount',
        align: 'right',
        render: (value) => (
          <span className="fw-bold text-primary font-monospace">{formatCurrency(value)}</span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row.status_display}
            variant={statusTone(value)}
          />
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: onView },
      { key: 'export', label: 'Open Letter', icon: 'solar:printer-broken', onClick: onOpenLetter },
    ],
    [onView, onOpenLetter]
  );

  return { columns, actions };
};

export default useBankAdviceTableConfig;
