import { useMemo } from 'react';
import { addMoney, defineColumn, formatAmount, makeItemColumn, makeTextColumn } from '@/core';

export function useSalesDocumentLinesTableConfig({ extraColumns = [] } = {}) {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'line_no',
        label: '#',
        width: 48,
        render: (val) => <span className="font-monospace text-muted">{val}</span>,
      }),
      makeItemColumn({
        key: 'item_name',
        label: 'Item',
        codeKey: 'item_sku',
        getSubtitle: (l) => (l?.price_source ? `${l.price_source} price` : undefined),
      }),
      defineColumn({
        key: 'quantity',
        label: 'Qty',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{Number(val ?? 0)}</span>
        ),
      }),
      makeTextColumn({
        key: 'uom_symbol',
        label: 'Unit',
      }),
      defineColumn({
        key: 'unit_price',
        label: 'Price',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{formatAmount(val)}</span>
        ),
      }),
      defineColumn({
        key: 'line_discount',
        label: 'Discount',
        align: 'end',
        render: (_, l) => (
          <span className="font-monospace">
            {formatAmount(addMoney(l.line_discount, l.header_discount))}
          </span>
        ),
      }),
      defineColumn({
        key: 'net_amount',
        label: 'Net',
        align: 'end',
        render: (val) => (
          <span className="font-monospace">{formatAmount(val)}</span>
        ),
      }),
      defineColumn({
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
      }),
      defineColumn({
        key: 'line_total',
        label: 'Total',
        align: 'end',
        render: (val) => (
          <span className="font-monospace fw-semibold">
            {formatAmount(val)}
          </span>
        ),
      }),
      ...(extraColumns || []).map((c) =>
        defineColumn({
          key: c.key,
          label: c.label,
          align: c.align,
          render: (_, row) => (
            <span className={c.align === 'end' ? 'font-monospace' : undefined}>
              {c.render(row)}
            </span>
          ),
        })
      ),
    ],
    [extraColumns]
  );

  return { columns };
}

export function useSalesPickLinesTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        name: 'name',
        label: 'Item',
        type: 'readonly',
        minWidth: 200,
      }),
      defineColumn({
        key: 'left',
        name: 'left',
        label: 'Left',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 110,
        compute: (row) => `${row.left} ${row.uom || ''}`.trim(),
      }),
      defineColumn({
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 140,
        maxField: 'left',
        step: '0.001',
      }),
    ],
    []
  );

  return { columns };
}

export function useCreditFromInvoiceLinesTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 190,
      }),
      defineColumn({
        key: 'billed_qty',
        name: 'billed_qty',
        label: 'Billed',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) => `${row.billed_qty} ${row.uom_symbol || ''}`.trim(),
      }),
      defineColumn({
        key: 'unit_price',
        name: 'unit_price',
        label: 'Price',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 105,
        compute: (row) => Number(row.unit_price || 0),
      }),
      defineColumn({
        key: 'credited',
        name: 'credited',
        label: 'Credited',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 90,
      }),
      defineColumn({
        key: 'credit_qty',
        name: 'credit_qty',
        label: 'Credit Qty',
        type: 'quantity',
        minWidth: 130,
        maxField: 'billed_qty',
        step: '0.001',
      }),
    ],
    []
  );

  return { columns };
}
