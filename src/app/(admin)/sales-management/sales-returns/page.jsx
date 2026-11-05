'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import { salesReturnApi } from '@/components/sales/salesApi'
import { RETURN_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'

/** Returns are raised from a delivery or an invoice ("Return Goods"), so the list has no create button. */
const SalesReturnsPage = () => {
  const columns = useMemo(() => [
    { key: 'return_no', label: 'Return', width: 180, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'customer_name', label: 'Customer', width: 200, underlineOnHover: true },
    { key: 'return_date', label: 'Date', width: 110 },
    { key: 'delivery_no', label: 'Delivery', width: 170, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'invoice_no', label: 'Invoice', width: 170, render: (v) => (v ? <span className="font-monospace">{v}</span> : 'Not billed') },
    { key: 'warehouse_name', label: 'Warehouse', width: 160 },
    { key: 'total_cost', label: 'Cost Back', width: 130, align: 'end', render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'credit_note_no', label: 'Credit Note', width: 170, render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
    { key: 'status', label: 'Status', width: 130, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(RETURN_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="sales-returns" title="Sales Returns" tableTitle="All Sales Returns" icon="solar:undo-left-round-broken"
      basePath="/sales-management/sales-returns" api={salesReturnApi} columns={columns}
      filters={[{ key: 'status', label: 'Statuses', options: RETURN_STATUSES }]}
      searchPlaceholder="Search return, customer, delivery, invoice…" emptyText="No Sales Returns Found."
    />
  )
}

export default SalesReturnsPage
