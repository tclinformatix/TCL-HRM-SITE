import { useMemo } from 'react';
import { defineColumn, formatNumber, makeTextColumn } from '@/core';
import { fmtDate } from '../../../requisition-list/utils/helper';

const qty = (v) => (v == null ? '—' : formatNumber(v, { maximumFractionDigits: 3 }));

export const useQuantityAdjustmentHistoryTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'line_no',
        label: '#',
        width: 50,
        render: (val) => <span className="font-monospace text-muted">{val}</span>,
      }),
      makeTextColumn({
        key: 'item_name',
        label: 'Item',
        weight: 'medium',
      }),
      defineColumn({
        key: 'requested_quantity',
        label: 'Requested',
        align: 'end',
        render: (val, r) => (
          <span className="font-monospace">
            {qty(val)} <span className="text-muted fs-11">{r.unit_symbol}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'new_quantity',
        label: 'From → To',
        align: 'end',
        render: (_, r) => (
          <span className="font-monospace text-nowrap">
            {qty(r.previous_quantity)} → <b>{qty(r.new_quantity)}</b>
          </span>
        ),
      }),
      defineColumn({
        key: 'reason',
        label: 'Reason',
        render: (val) => (
          <span style={{ whiteSpace: 'normal', minWidth: 220 }} className="d-inline-block">
            {val}
          </span>
        ),
      }),
      defineColumn({
        key: 'adjusted_by_name',
        label: 'Adjusted By',
        render: (_, r) => (
          <div>
            {r.adjusted_by_name || '—'}
            {r.adjusted_by_id && <small className="text-muted"> ({r.adjusted_by_id})</small>}
            <small className="d-block text-muted font-monospace">{fmtDate(r.adjusted_at)}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'submission_round',
        label: 'Round',
        align: 'center',
        width: 70,
        render: (val) => <span className="font-monospace">{val}</span>,
      }),
    ],
    []
  );

  return { columns };
};

export default useQuantityAdjustmentHistoryTableConfig;
