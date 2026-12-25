import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  RETURN_CONDITIONS,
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

export function useNewSalesReturnLinesTableConfig({ invoiceId } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 180,
      },
      {
        key: 'delivered',
        name: 'delivered',
        label: 'Delivered',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) => `${row.delivered} ${row.uom_symbol || ''}`.trim(),
      },
      {
        key: 'returnable',
        name: 'returnable',
        label: 'Can Return',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 96,
      },
      ...(invoiceId
        ? [
            {
              key: 'unit_price',
              name: 'unit_price',
              label: 'Price',
              type: 'computed',
              align: 'end',
              isMoney: true,
              minWidth: 100,
              compute: (row) => Number(row.unit_price || 0),
            },
          ]
        : []),
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Return Qty',
        type: 'quantity',
        minWidth: 120,
        maxField: 'returnable',
        step: '0.001',
      },
      {
        key: 'condition',
        name: 'condition',
        label: 'Condition',
        type: 'select',
        minWidth: 195,
        isClearable: false,
        options: RETURN_CONDITIONS,
      },
    ],
    [invoiceId]
  );

  return { columns };
}

export default useSalesReturnTableConfig;
