import { useMemo } from 'react';
import { defineColumn, formatAmount } from '@/core';
import { absorptionTone } from '@/components/production/productionHelpers';

export const useTrueUpLinesTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'Cost Center',
        render: (v, r) => (
          <span className={r.isDetail ? 'text-muted fs-12' : 'fw-semibold'}>{v}</span>
        ),
      }),
      defineColumn({
        key: 'kindLabel',
        label: 'Kind',
        width: 150,
        render: (v, r) => (r.isDetail ? '' : v),
      }),
      defineColumn({
        key: 'actual_amount',
        label: 'Actual Spend',
        align: 'end',
        width: 140,
        render: (v, r) => (
          <span className={`font-monospace ${r.isDetail ? 'fs-12 text-muted' : ''}`}>
            {formatAmount(v)}
          </span>
        ),
      }),
      defineColumn({
        key: 'absorbed_amount',
        label: 'Absorbed',
        align: 'end',
        width: 140,
        render: (v, r) =>
          r.isDetail ? '' : <span className="font-monospace">{formatAmount(v)}</span>,
      }),
      defineColumn({
        key: 'variance',
        label: 'Gap',
        align: 'end',
        width: 140,
        render: (v, r) => {
          if (r.isDetail) return '';
          const tone = absorptionTone(v);
          return (
            <span className={`font-monospace ${tone.className}`} title={tone.label}>
              {formatAmount(v)}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'pending_amount',
        label: 'Awaiting Posting',
        align: 'end',
        width: 145,
        render: (v, r) =>
          r.isDetail ? (
            ''
          ) : (
            <span className="font-monospace text-muted">
              {Number(v) ? formatAmount(v) : '—'}
            </span>
          ),
      }),
    ],
    []
  );

  return { columns };
};

export default useTrueUpLinesTableConfig;
