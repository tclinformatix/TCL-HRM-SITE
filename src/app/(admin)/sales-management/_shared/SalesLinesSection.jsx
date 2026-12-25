'use client';

import { useMemo } from 'react';
import { CrudDocumentLinesSection } from '@/core';
import { useSalesDocumentLinesTableConfig } from './useSalesLinesTableConfig';

/**
 * Standard Architecture D Read-Only Sales Document Lines & Totals Section.
 *
 * Built on `@/core` `CrudDocumentLinesSection` + `DocumentTotalsCard` using exact `addMoney` arithmetic.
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
  const { columns } = useSalesDocumentLinesTableConfig({ extraColumns });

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
