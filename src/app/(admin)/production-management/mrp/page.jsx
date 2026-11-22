'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import MrpRunModal from '@/components/production/MrpRunModal'
import { mrpApi } from '@/components/production/productionApi'
import { MRP_RUN_STATUSES, labelOf } from '@/components/production/productionHelpers'

/** Saved MRP runs: each nets open demand against stock and incoming supply into a shortage list. */
const MrpPage = () => {
  const columns = useMemo(() => [
    { key: 'run_no', label: 'Run No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'as_of', label: 'Run Date', width: 120 },
    { key: 'horizon_date', label: 'Horizon', width: 120, render: (v) => v || '—' },
    { key: 'warehouse_name', label: 'Warehouse', width: 170, render: (v) => v || 'Whole company' },
    { key: 'produce_count', label: 'To Produce', width: 110, align: 'end' },
    { key: 'purchase_count', label: 'To Buy', width: 100, align: 'end' },
    { key: 'created_by_name', label: 'Run By', width: 160, render: (v) => v || '—' },
    { key: 'status', label: 'Status', width: 120, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(MRP_RUN_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="production-mrp" title="Material Requirements Planning" tableTitle="MRP Runs" icon="solar:routing-2-broken"
      subName="Production Management" basePath="/production-management/mrp" api={mrpApi} columns={columns}
      filters={[{ key: 'status', label: 'Statuses', options: MRP_RUN_STATUSES }]} createLabel="Run MRP"
      renderCreate={(props) => <MrpRunModal {...props} />}
      searchPlaceholder="Search run no.…" emptyText="No MRP Runs Yet."
    />
  )
}

export default MrpPage
