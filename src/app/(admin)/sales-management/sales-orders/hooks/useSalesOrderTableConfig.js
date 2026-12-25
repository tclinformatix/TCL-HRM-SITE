import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  ORDER_STATUSES,
  ORDER_TYPES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useSalesOrderTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'order_no',
        label: 'Order',
        width: 180,
        render: (v, r) => (
          <span className="font-monospace">
            {v}
            {r?.amendment_no ? (
              <span className="text-muted"> A{r.amendment_no}</span>
            ) : null}
          </span>
        ),
      }),
      defineColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 220,
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'order_type',
        label: 'Type',
        width: 150,
        render: (v) => labelOf(ORDER_TYPES, v),
      }),
      makeTextColumn({
        key: 'document_date',
        label: 'Date',
        width: 110,
      }),
      defineColumn({
        key: 'quotation_no',
        label: 'Quotation',
        width: 160,
        render: (v) =>
          v ? <span className="font-monospace">{v}</span> : '—',
      }),
      defineColumn({
        key: 'grand_total',
        label: 'Total',
        width: 140,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 160,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(ORDER_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useSalesOrderTableConfig;
