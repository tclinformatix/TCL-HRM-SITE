'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import { deliveryApi } from '@/components/sales/salesApi'
import { DELIVERY_INVOICE_STATUSES, DELIVERY_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'

/** Deliveries are raised from an open sales order ("Create Delivery" on the order). */
const DeliveriesPage = () => {
  const columns = useMemo(() => [
    { key: 'delivery_no', label: 'Delivery', width: 180, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 200, underlineOnHover: true },
    { key: 'order_no', label: 'Sales Order', width: 170, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'delivery_date', label: 'Date', width: 110 },
    { key: 'warehouse_name', label: 'From', width: 150 },
    { key: 'vehicle_no', label: 'Vehicle', width: 120, render: (v) => v || '—' },
    { key: 'cogs_amount', label: 'Cost', width: 120, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'invoice_status', label: 'Billing', width: 140, align: 'center', render: (v) => (v ? <StatusBadge value={v} status_display={labelOf(DELIVERY_INVOICE_STATUSES, v)} /> : '—') },
    { key: 'status', label: 'Status', width: 130, align: 'center', render: (v, r) => <StatusBadge value={v} status_display={r.status_display} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="deliveries" title="Deliveries" tableTitle="All Deliveries" icon="solar:delivery-broken"
      basePath="/sales-management/deliveries" api={deliveryApi} columns={columns}
      filters={[{ key: 'status', label: 'Statuses', options: DELIVERY_STATUSES }]}
      searchPlaceholder="Search number, customer, order, vehicle, ticket…" emptyText="No Deliveries Found."
    />
  )
}

export default DeliveriesPage
