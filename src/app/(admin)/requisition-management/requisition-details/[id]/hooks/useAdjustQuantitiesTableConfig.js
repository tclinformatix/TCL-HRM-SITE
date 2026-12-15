import { useMemo } from 'react';
import { defineColumn, formatAmount, formatNumber, mulMoney, subMoney } from '@/core';

const fmtQty = (v) => formatNumber(Number(v || 0), { maximumFractionDigits: 3 });

export function useAdjustQuantitiesTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'line_no',
        label: '#',
        width: 50,
        render: ({ row }) => (
          <span className="font-monospace text-muted fs-12">{row.line_no}</span>
        ),
      }),
      defineColumn({
        key: 'item',
        label: 'Item',
        minWidth: 200,
        render: ({ row }) => (
          <div className="fs-13">
            <div className="fw-medium text-dark">{row.item_name}</div>
            {row.item_sku && <div className="text-muted fs-11 font-monospace">{row.item_sku}</div>}
          </div>
        ),
      }),
      defineColumn({
        key: 'requested',
        label: 'Requested',
        align: 'end',
        width: 120,
        render: ({ row }) => (
          <span className="font-monospace fs-13">
            {fmtQty(row.requested_quantity)}{' '}
            <span className="text-muted fs-11">{row.unit_symbol}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'current',
        label: 'Current',
        align: 'end',
        width: 110,
        render: ({ row }) => (
          <span className="font-monospace fs-13">{fmtQty(row.current_quantity)}</span>
        ),
      }),
      defineColumn({
        key: 'quantity',
        name: 'quantity',
        label: 'Approve Quantity',
        type: 'quantity',
        min: 0.001,
        step: '0.001',
        maxField: 'requested_quantity',
        minWidth: 165,
      }),
      defineColumn({
        key: 'delta_value',
        label: 'Value Change',
        align: 'end',
        width: 135,
        render: ({ row }) => {
          const next = row?.quantity === '' || row?.quantity == null ? NaN : Number(row.quantity);
          const valid =
            !Number.isNaN(next) &&
            next > 0 &&
            next <= Number(row.requested_quantity || 0) + 1e-9;
          const diffQty = valid ? subMoney(next, row.current_quantity || 0, 3) : 0;
          const changed = valid && Math.abs(diffQty) > 1e-9;
          if (!changed) return <span className="text-muted">—</span>;
          const deltaValue = mulMoney(diffQty, row.unit_price || 0, 2);
          const colorClass =
            deltaValue < 0 ? 'text-success' : deltaValue > 0 ? 'text-danger' : 'text-muted';
          return (
            <span className={`font-monospace fs-13 ${colorClass}`}>
              {deltaValue > 0 ? '+' : '−'} {formatAmount(Math.abs(deltaValue))}
            </span>
          );
        },
      }),
    ],
    []
  );

  return { columns };
}

export default useAdjustQuantitiesTableConfig;
