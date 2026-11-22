'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import WorkCenterModal from '@/components/production/WorkCenterModal'
import { workCenterApi } from '@/components/production/productionApi'
import { WORK_CENTER_KINDS, labelOf, money, rateTotal } from '@/components/production/productionHelpers'

const ACTIVE = [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]

const WorkCentersPage = () => {
  const columns = useMemo(() => [
    { key: 'code', label: 'Code', width: 150, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'name', label: 'Name', width: 220, underlineOnHover: true },
    { key: 'kind', label: 'Kind', width: 140, render: (v) => labelOf(WORK_CENTER_KINDS, v) },
    { key: 'parent_name', label: 'Inside', width: 160, render: (v) => v || '—' },
    { key: 'cost_center_name', label: 'Cost Center', width: 180 },
    { key: 'warehouse_name', label: 'Warehouse', width: 160, render: (v) => v || '—' },
    {
      key: 'current_rate',
      label: 'Current Rate',
      width: 160,
      align: 'end',
      render: (v) => (v ? `${money(rateTotal(v))} ${v.rate_basis === 'PER_UNIT' ? '/ unit' : '/ h'}` : <span className="text-danger">No rate</span>),
    },
    { key: 'is_active', label: 'Status', width: 110, align: 'center', render: (v) => <StatusBadge value={v ? 'active' : 'inactive'} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="work-centers" title="Work Centers" tableTitle="All Work Centers" icon="solar:settings-minimalistic-broken"
      subName="Production Management" basePath="/production-management/work-centers" api={workCenterApi} columns={columns}
      createLabel="New Work Center"
      filters={[{ key: 'kind', label: 'Kinds', options: WORK_CENTER_KINDS }, { key: 'is_active', label: 'Statuses', options: ACTIVE }]}
      searchPlaceholder="Search code, name…" emptyText="No Work Centers Found."
      renderCreate={({ show, onHide, company, onSaved }) => (
        <WorkCenterModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />
      )}
    />
  )
}

export default WorkCentersPage
