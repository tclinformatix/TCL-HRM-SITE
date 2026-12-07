import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  DELIVERY_INVOICE_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useDeliveryTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'delivery_no',
        label: 'Delivery',
        width: 180,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 200,
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'order_no',
        label: 'Sales Order',
        width: 170,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      makeTextColumn({
        key: 'delivery_date',
        label: 'Date',
        width: 110,
      }),
      makeTextColumn({
        key: 'warehouse_name',
        label: 'From',
        width: 150,
      }),
      makeTextColumn({
        key: 'vehicle_no',
        label: 'Vehicle',
        width: 120,
      }),
      defineColumn({
        key: 'cogs_amount',
        label: 'Cost',
        width: 120,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'invoice_status',
        label: 'Billing',
        width: 140,
        align: 'center',
        render: (v) =>
          v ? (
            <StatusBadge
              value={v}
              status_display={labelOf(DELIVERY_INVOICE_STATUSES, v)}
            />
          ) : (
            '—'
          ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 130,
        align: 'center',
        render: (v, r) => (
          <StatusBadge value={v} status_display={r?.status_display} />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useDeliveryTableConfig;
