'use client';

import { useMemo } from 'react';
import {
  CrudDocumentLinesSection,
  addMoney,
  formatAmount,
} from '@/core';

/**
 * Standard Architecture D Read-Only Sales Document Lines & Totals Section.
 *
 * Replaces legacy `DocumentLinesTable` + `SalesTotals` with `@/core`
 * `CrudDocumentLinesSection` + `DocumentTotalsCard` using exact `addMoney` arithmetic.
 */
export default function SalesLinesSection({
  title = 'Line Items',
  titleIcon = 'solar:list-check-broken',
  lines = [],
  extraColumns = [],
  totals = null,
  record = null,
  emptyText = 'No lines on this document.',
  headerActions = null,
  guideId,
  className = '',
}) {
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

  const resolvedTotals = useMemo(() => {
    if (totals) return totals;
    if (!record) return null;
    return {
      subtotal: Number(record.gross_amount ?? record.subtotal ?? record.gross ?? 0),
      discountTotal: Number(
        record.discount_amount ?? record.discount_total ?? record.discount ?? 0
      ),
      netTotal: Number(
        record.net_amount ?? record.taxable_total ?? record.net ?? 0
      ),
      taxTotal: Number(record.tax_amount ?? record.tax_total ?? record.tax ?? 0),
      grandTotal: Number(record.grand_total ?? record.total ?? 0),
    };
  }, [totals, record]);

  return (
    <CrudDocumentLinesSection
      mode="modal"
      title={title}
      titleIcon={titleIcon}
      lines={lines}
      columns={columns}
      readOnly={true}
      showSerial={false}
      emptyText={emptyText}
      headerActions={headerActions}
      showTotals={Boolean(resolvedTotals)}
      totals={resolvedTotals}
      totalsProps={{
        subtotalLabel: 'Gross',
        discountLabel: 'Discount',
        netLabel: 'Net (taxable)',
        taxLabel: 'VAT',
        totalLabel: 'Total',
        showZeroRows: true,
      }}
      guideId={guideId}
      className={className}
    />
  );
}
