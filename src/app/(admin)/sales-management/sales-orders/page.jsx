'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import SalesOrderModal from '@/components/sales/SalesOrderModal'
import { salesOrderApi } from '@/components/sales/salesApi'
import { ORDER_STATUSES, ORDER_TYPES, labelOf, money } from '@/components/sales/salesHelpers'

const SalesOrdersPage = () => {
  const columns = useMemo(() => [
    { key: 'order_no', label: 'Order', width: 180, render: (v, r) => <span className="font-monospace">{v}{r.amendment_no ? <span className="text-muted"> A{r.amendment_no}</span> : null}</span> },
    { key: 'customer_name', label: 'Customer', width: 220, underlineOnHover: true },
    { key: 'order_type', label: 'Type', width: 150, render: (v) => labelOf(ORDER_TYPES, v) },
    { key: 'document_date', label: 'Date', width: 110 },
    { key: 'quotation_no', label: 'Quotation', width: 160, render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
    { key: 'grand_total', label: 'Total', width: 140, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'status', label: 'Status', width: 160, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(ORDER_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="sales-orders" title="Sales Orders" tableTitle="All Sales Orders" icon="solar:cart-large-2-broken"
      basePath="/sales-management/sales-orders" api={salesOrderApi} columns={columns} createLabel="New Sales Order"
      filters={[{ key: 'order_type', label: 'Types', options: ORDER_TYPES }, { key: 'status', label: 'Statuses', options: ORDER_STATUSES }]}
      searchPlaceholder="Search number, customer, reference…" emptyText="No Sales Orders Found."
      renderCreate={({ show, onHide, company, onSaved }) => <SalesOrderModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />}
    />
  )
}

export default SalesOrdersPage
