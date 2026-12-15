import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';

export function useBudgetTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'title',
        label: 'Title',
        underlineOnHover: true,
        render: (val) => (
          <div style={{ minWidth: 150, maxWidth: 300, whiteSpace: 'normal' }}>
            <div className="fw-semibold text-dark">{val || '—'}</div>
          </div>
        ),
      }),
      defineColumn({
        key: 'boq_header_project_code',
        label: 'Project Code',
        width: 220,
        copyable: true,
        render: (v) => (
          <span
            className="text-secondary text-wrap d-block fw-normal font-monospace fs-14"
            style={{ minWidth: 100 }}
          >
            {v || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'boq_header_code',
        label: 'BOQ Header Code',
        width: 220,
        copyable: true,
        render: (v) => (
          <span
            className="text-info text-wrap d-block fw-normal font-monospace fs-14"
            style={{ minWidth: 120 }}
          >
            {v || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'vat',
        label: 'VAT (%)',
        width: 110,
        render: (val) => (
          <div style={{ maxWidth: 100 }}>
            {val !== undefined && val !== null ? (
              <span className="font-monospace">
                {Number(val).toLocaleString(undefined, {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
                %
              </span>
            ) : (
              '0.000%'
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 130,
        render: (val, row) => <StatusBadge status={row?.status_display || val} />,
      }),
    ],
    []
  );

  return { columns };
}

export default useBudgetTableConfig;
