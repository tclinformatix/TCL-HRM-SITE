'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import RoutingModal from '@/components/production/RoutingModal'
import { routingApi } from '@/components/production/productionApi'

const ACTIVE = [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]

const RoutingsPage = () => {
  const columns = useMemo(() => [
    { key: 'code', label: 'Code', width: 150, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'name', label: 'Name', width: 240, underlineOnHover: true },
    { key: 'item_name', label: 'For Item', width: 200, render: (v) => v || <span className="text-muted">Any item</span> },
    { key: 'operation_count', label: 'Operations', width: 110, align: 'end' },
    { key: 'in_use', label: 'Used by BOM', width: 130, align: 'center', render: (v) => (v ? 'Yes' : '—') },
    { key: 'is_active', label: 'Status', width: 110, align: 'center', render: (v) => <StatusBadge value={v ? 'active' : 'inactive'} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="routings" title="Routings" tableTitle="All Routings" icon="solar:routing-2-broken"
      subName="Production Management" basePath="/production-management/routings" api={routingApi} columns={columns}
      createLabel="New Routing" filters={[{ key: 'is_active', label: 'Statuses', options: ACTIVE }]}
      searchPlaceholder="Search code, name, item…" emptyText="No Routings Found."
      renderCreate={({ show, onHide, company, onSaved }) => (
        <RoutingModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />
      )}
    />
  )
}

export default RoutingsPage
