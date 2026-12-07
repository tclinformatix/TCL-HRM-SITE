import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  INVOICE_SOURCES,
  INVOICE_STATUSES,
  PAYMENT_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useSalesInvoiceTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'invoice_no',
        label: 'Invoice',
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
        key: 'source',
        label: 'Source',
        width: 160,
        render: (v) => labelOf(INVOICE_SOURCES, v),
      }),
      makeTextColumn({
        key: 'document_date',
        label: 'Date',
        width: 110,
      }),
      defineColumn({
        key: 'due_date',
        label: 'Due',
        width: 110,
        render: (v, r) => (
          <span className={r?.is_overdue ? 'text-danger fw-semibold' : ''}>
            {v || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'grand_total',
        label: 'Total',
        width: 130,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'open_amount',
        label: 'Open',
        width: 130,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'payment_status',
        label: 'Payment',
        width: 140,
        align: 'center',
        render: (v, r) =>
          r?.status === 'POSTED' ? (
            <StatusBadge
              value={r?.is_overdue ? 'overdue' : v}
              status_display={
                r?.is_overdue ? 'Overdue' : labelOf(PAYMENT_STATUSES, v)
              }
            />
          ) : (
            '—'
          ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 150,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(INVOICE_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useSalesInvoiceTableConfig;
