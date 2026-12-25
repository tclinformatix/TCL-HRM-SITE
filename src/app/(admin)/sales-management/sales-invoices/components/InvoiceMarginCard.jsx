'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CrudDocumentLinesSection } from '@/core';
import { revenueO2cApi } from '../../_shared/salesO2cApi';
import { useInvoiceMarginTableConfig } from '../hooks/useSalesInvoiceTableConfig';

const formatPercent = (v) =>
  v === null || v === undefined ? '—' : `${v}%`;

/**
 * Revenue less the cost of the goods each line billed (the delivery line's actual cost, pro rata).
 * Built on TanStack Query + Arch D `CrudDocumentLinesSection` + `DocumentTotalsCard`.
 */
export default function InvoiceMarginCard({ invoiceId }) {
  const { data: res, isLoading } = useQuery({
    queryKey: ['sales-invoice-margin', invoiceId],
    enabled: Boolean(invoiceId),
    queryFn: () => revenueO2cApi.getInvoiceMargin(invoiceId),
  });

  const marginData = res?.data || null;

  const { columns } = useInvoiceMarginTableConfig();

  const summaryRows = useMemo(() => {
    if (!marginData) return [];
    return [
      { key: 'revenue', label: 'Revenue', value: marginData.revenue ?? 0 },
      { key: 'cost', label: 'Cost of Goods', value: marginData.cost ?? 0 },
      {
        key: 'margin_pct',
        label: 'Margin %',
        display: formatPercent(marginData.margin_percent),
      },
    ];
  }, [marginData]);

  return (
    <CrudDocumentLinesSection
      mode="modal"
      title="Invoice Margin"
      titleIcon="solar:graph-up-broken"
      lines={marginData?.lines || []}
      columns={columns}
      loading={isLoading}
      readOnly={true}
      showSerial={false}
      emptyText="No margin breakdown available."
      showTotals={Boolean(marginData)}
      totals={
        marginData
          ? {
              subtotal: marginData.revenue ?? 0,
              grandTotal: marginData.margin ?? 0,
            }
          : null
      }
      totalsProps={{
        rows: summaryRows,
        totalLabel: 'Gross Margin',
      }}
      className="mb-0 shadow-none"
    />
  );
}
