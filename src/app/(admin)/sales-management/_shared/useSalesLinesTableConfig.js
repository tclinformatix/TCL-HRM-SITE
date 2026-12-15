import { useMemo } from 'react';
import { addMoney, formatAmount } from '@/core';

export function useSalesDocumentLinesTableConfig({ extraColumns = [] } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: '#',
        width: 48,
        render: (val) => <span className="font-monospace text-muted">{val}</span>,
      },
      {
        key: 'item_name',
        label: 'Item',
        render: (_, l) => (
          <div>
            <div className="fw-semibold text-body">{l.item_name}</div>
            <div className="text-muted fs-11">
              {l.item_sku}
              {l.price_source ? ` · ${l.price_source} price` : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{Number(val ?? 0)}</span>
        ),
      },
      {
        key: 'uom_symbol',
        label: 'Unit',
        render: (val) => val || '—',
      },
      {
        key: 'unit_price',
        label: 'Price',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{formatAmount(val)}</span>
        ),
      },
      {
        key: 'line_discount',
        label: 'Discount',
        align: 'end',
        render: (_, l) => (
          <span className="font-monospace">
            {formatAmount(addMoney(l.line_discount, l.header_discount))}
          </span>
        ),
      },
      {
        key: 'net_amount',
        label: 'Net',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{formatAmount(val)}</span>
        ),
      },
      {
        key: 'tax_amount',
        label: 'VAT',
        align: 'end',
        render: (val, l) => (
          <div>
            <div className="font-monospace">{formatAmount(val)}</div>
            {l.tax_code_name && (
              <div className="text-muted fs-11">{l.tax_code_name}</div>
            )}
          </div>
        ),
      },
      {
        key: 'line_total',
        label: 'Total',
        align: 'end',
        render: (val) => (
          <span className="font-monospace fw-semibold">
            {formatAmount(val)}
          </span>
        ),
      },
      ...(extraColumns || []).map((c) => ({
        key: c.key,
        label: c.label,
        align: c.align,
        render: (_, row) => (
          <span className={c.align === 'end' ? 'font-monospace' : undefined}>
            {c.render(row)}
          </span>
        ),
      })),
    ],
    [extraColumns]
  );

  return { columns };
}

export function useSalesPickLinesTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        name: 'name',
        label: 'Item',
        type: 'readonly',
        minWidth: 200,
      },
      {
        key: 'left',
        name: 'left',
        label: 'Left',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 110,
        compute: (row) => `${row.left} ${row.uom || ''}`.trim(),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 140,
        maxField: 'left',
        step: '0.001',
      },
    ],
    []
  );

  return { columns };
}

export function useCreditFromInvoiceLinesTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 190,
      },
      {
        key: 'billed_qty',
        name: 'billed_qty',
        label: 'Billed',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) => `${row.billed_qty} ${row.uom_symbol || ''}`.trim(),
      },
      {
        key: 'unit_price',
        name: 'unit_price',
        label: 'Price',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 105,
        compute: (row) => Number(row.unit_price || 0),
      },
      {
        key: 'credited',
        name: 'credited',
        label: 'Credited',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 90,
      },
      {
        key: 'credit_qty',
        name: 'credit_qty',
        label: 'Credit Qty',
        type: 'quantity',
        minWidth: 130,
        maxField: 'billed_qty',
        step: '0.001',
      },
    ],
    []
  );

  return { columns };
}
