'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import { productionCostingApi } from '@/components/production/productionApi'
import { ORDER_STATUSES, labelOf, money, varianceTone } from '@/components/production/productionHelpers'

const STATUSES = ORDER_STATUSES.filter((s) => ['COMPLETED', 'CLOSED'].includes(s.value))

const varianceCell = (value) => {
  const tone = varianceTone(value)
  return <span className={`font-monospace ${tone.className}`} title={tone.label}>{money(value)}</span>
}

/** Completed orders waiting to be closed and closed ones with the variance they posted. */
const ProductionCostingPage = () => {
  const columns = useMemo(() => [
    { key: 'order_no', label: 'Order No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'item_name', label: 'Makes', width: 210, render: (v, r) => <span>{v} <span className="text-muted fs-11">{r.item_sku}</span></span> },
    { key: 'quantity', label: 'Planned', width: 120, align: 'end', render: (v, r) => `${Number(v)} ${r.uom_symbol}` },
    { key: 'received_quantity', label: 'Received', width: 110, align: 'end', render: (v) => Number(v) },
    { key: 'std_unit_cost', label: 'Std Unit Cost', width: 130, align: 'end', render: (v) => money(v) },
    { key: 'total_variance', label: 'Variance', width: 150, align: 'end', render: varianceCell },
    { key: 'status', label: 'Status', width: 130, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(ORDER_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="production-costing" title="Production Costing" tableTitle="Completed & Closed Orders" icon="solar:calculator-broken"
      subName="Production Management" basePath="/production-management/production-orders" api={productionCostingApi} columns={columns}
      filters={[{ key: 'status', label: 'Statuses', options: STATUSES }]}
      searchPlaceholder="Search order no., item…" emptyText="No Completed Orders."
    />
  )
}

export default ProductionCostingPage
