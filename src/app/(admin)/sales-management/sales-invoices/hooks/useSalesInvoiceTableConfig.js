import { useMemo } from 'react';
import { StatusBadge, defineColumn, formatAmount, makeTextColumn } from '@/core';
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

const formatMarginPercent = (v) =>
  v === null || v === undefined ? '—' : `${v}%`;

export function useInvoiceMarginTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: '#',
        width: 48,
        render: (val) => (
          <span className="font-monospace text-muted">{val}</span>
        ),
      },
      {
        key: 'item_name',
        label: 'Item',
        render: (val) => <span className="fw-medium text-body">{val}</span>,
      },
      {
        key: 'revenue',
        label: 'Revenue',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{formatAmount(val)}</span>
        ),
      },
      {
        key: 'cost',
        label: 'Cost',
        align: 'end',
        render: (val, row) =>
          row.cost_basis === 'none' ? (
            <span className="text-muted fs-12">no goods cost</span>
          ) : (
            <span className="font-monospace">{formatAmount(val)}</span>
          ),
      },
      {
        key: 'margin',
        label: 'Margin',
        align: 'end',
        render: (val) => (
          <span className="font-monospace fw-semibold">
            {formatAmount(val)}
          </span>
        ),
      },
      {
        key: 'margin_percent',
        label: '%',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{formatMarginPercent(val)}</span>
        ),
      },
    ],
    []
  );

  return { columns };
}

export function useServicePeriodsTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 200,
      },
      {
        key: 'net_amount',
        name: 'net_amount',
        label: 'Net',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 110,
        compute: (row) => Number(row.net_amount || 0),
      },
      {
        key: 'service_start',
        name: 'service_start',
        label: 'Service From',
        type: 'date',
        minWidth: 165,
      },
      {
        key: 'service_end',
        name: 'service_end',
        label: 'Service To',
        type: 'date',
        minWidth: 165,
        min: (row) => row?.service_start || undefined,
      },
    ],
    []
  );

  return { columns };
}

export default useSalesInvoiceTableConfig;
