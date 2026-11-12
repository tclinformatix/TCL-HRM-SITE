'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import OrderModal from '@/components/production/OrderModal'
import { productionOrderApi } from '@/components/production/productionApi'
import { ORDER_SOURCES, ORDER_STATUSES, labelOf, money } from '@/components/production/productionHelpers'

const ProductionOrderListPage = () => {
  const columns = useMemo(() => [
    { key: 'order_no', label: 'Order No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'item_name', label: 'Makes', width: 210, render: (v, r) => <span>{v} <span className="text-muted fs-11">{r.item_sku}</span></span> },
    { key: 'quantity', label: 'Quantity', width: 130, align: 'end', render: (v, r) => `${Number(v)} ${r.uom_symbol}` },
    { key: 'received_quantity', label: 'Received', width: 110, align: 'end', render: (v) => Number(v) },
    { key: 'bom_code', label: 'BOM', width: 150, render: (v, r) => <span className="font-monospace">{v} <span className="text-muted">v{r.bom_version}</span></span> },
    { key: 'source', label: 'Source', width: 160, render: (v, r) => r.sales_order_no || labelOf(ORDER_SOURCES, v) },
    { key: 'planned_start', label: 'Planned Start', width: 120 },
    { key: 'std_unit_cost', label: 'Std Unit Cost', width: 130, align: 'end', render: (v, r) => (['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(r.status) ? '—' : money(v)) },
    { key: 'status', label: 'Status', width: 140, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(ORDER_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="production-orders" title="Production Orders" tableTitle="All Production Orders" icon="solar:factory-broken"
      subName="Production Management" basePath="/production-management/production-orders" api={productionOrderApi} columns={columns}
      createLabel="New Production Order"
      filters={[{ key: 'status', label: 'Statuses', options: ORDER_STATUSES }, { key: 'source', label: 'Sources', options: ORDER_SOURCES }]}
      searchPlaceholder="Search order no., item…" emptyText="No Production Orders Found."
      renderCreate={({ show, onHide, company, onSaved }) => (
        <OrderModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />
      )}
    />
  )
}

export default ProductionOrderListPage
