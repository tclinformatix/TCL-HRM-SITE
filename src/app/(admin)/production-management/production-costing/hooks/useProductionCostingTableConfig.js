import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import {
  ORDER_STATUSES,
  labelOf,
  money,
  varianceTone,
} from '@/components/production/productionHelpers';

const varianceCell = (value) => {
  const tone = varianceTone(value);
  return (
    <span className={`font-monospace ${tone.className}`} title={tone.label}>
      {money(value)}
    </span>
  );
};

export function useProductionCostingTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'order_no',
        label: 'Order No.',
        width: 190,
        underlineOnHover: true,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'item_name',
        label: 'Makes',
        width: 210,
        render: (v, r) => (
          <span>
            {v} <span className="text-muted fs-11">{r.item_sku}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'quantity',
        label: 'Planned',
        width: 120,
        align: 'end',
        render: (v, r) => `${Number(v)} ${r.uom_symbol}`,
      }),
      defineColumn({
        key: 'received_quantity',
        label: 'Received',
        width: 110,
        align: 'end',
        render: (v) => Number(v),
      }),
      defineColumn({
        key: 'std_unit_cost',
        label: 'Std Unit Cost',
        width: 130,
        align: 'end',
        render: (v) => money(v),
      }),
      defineColumn({
        key: 'total_variance',
        label: 'Variance',
        width: 150,
        align: 'end',
        render: varianceCell,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 130,
        align: 'center',
        render: (v) => (
          <StatusBadge value={v} status_display={labelOf(ORDER_STATUSES, v)} />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useProductionCostingTableConfig;
