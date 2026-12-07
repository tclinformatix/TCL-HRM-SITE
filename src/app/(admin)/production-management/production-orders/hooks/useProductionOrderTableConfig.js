import { useMemo } from 'react';
import { StatusBadge, defineColumn } from '@/core';
import {
  ORDER_SOURCES,
  ORDER_STATUSES,
  labelOf,
  money,
} from '@/components/production/productionHelpers';

export function useProductionOrderTableConfig() {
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
        label: 'Quantity',
        width: 130,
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
        key: 'bom_code',
        label: 'BOM',
        width: 150,
        render: (v, r) => (
          <span className="font-monospace">
            {v} <span className="text-muted">v{r.bom_version}</span>
          </span>
        ),
      }),
      defineColumn({
        key: 'source',
        label: 'Source',
        width: 160,
        render: (v, r) => r.sales_order_no || labelOf(ORDER_SOURCES, v),
      }),
      defineColumn({
        key: 'planned_start',
        label: 'Planned Start',
        width: 120,
      }),
      defineColumn({
        key: 'std_unit_cost',
        label: 'Std Unit Cost',
        width: 130,
        align: 'end',
        render: (v, r) =>
          ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(
            r.status
          )
            ? '—'
            : money(v),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 140,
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

export default useProductionOrderTableConfig;
