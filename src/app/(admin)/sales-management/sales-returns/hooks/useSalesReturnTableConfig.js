import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  RETURN_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useSalesReturnTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'return_no',
        label: 'Return',
        width: 180,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 200,
        underlineOnHover: true,
      }),
      makeTextColumn({
        key: 'return_date',
        label: 'Date',
        width: 110,
      }),
      defineColumn({
        key: 'delivery_no',
        label: 'Delivery',
        width: 170,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'invoice_no',
        label: 'Invoice',
        width: 170,
        render: (v) =>
          v ? <span className="font-monospace">{v}</span> : 'Unbilled',
      }),
      defineColumn({
        key: 'total_cost',
        label: 'Cost Restored',
        width: 140,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 130,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(RETURN_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useSalesReturnTableConfig;
