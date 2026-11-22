'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import TrueUpModal from '@/components/production/TrueUpModal'
import { overheadTrueUpApi } from '@/components/production/productionApi'
import { TRUE_UP_STATUSES, absorptionTone, labelOf, money } from '@/components/production/productionHelpers'

/** Month-end comparison of plant spend with absorbed conversion, one run per fiscal period. */
const OverheadTrueUpPage = () => {
  const columns = useMemo(() => [
    { key: 'run_no', label: 'Run No.', width: 190, underlineOnHover: true, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'period_name', label: 'Period', width: 160, render: (v, r) => <span>{v} <span className="text-muted fs-11">{r.date_from} → {r.date_to}</span></span> },
    { key: 'total_actual', label: 'Actual Spend', width: 140, align: 'end', render: (v) => money(v) },
    { key: 'total_absorbed', label: 'Absorbed', width: 140, align: 'end', render: (v) => money(v) },
    { key: 'total_variance', label: 'Gap', width: 140, align: 'end', render: (v) => { const t = absorptionTone(v); return <span className={`font-monospace ${t.className}`} title={t.label}>{money(v)}</span> } },
    { key: 'status', label: 'Status', width: 140, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(TRUE_UP_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="production-overhead" title="Overhead True-up" tableTitle="True-up Runs" icon="solar:scale-broken"
      subName="Production Management" basePath="/production-management/overhead-true-up" api={overheadTrueUpApi} columns={columns}
      filters={[{ key: 'status', label: 'Statuses', options: TRUE_UP_STATUSES }]} createLabel="New True-up"
      renderCreate={(props) => <TrueUpModal {...props} />}
      searchPlaceholder="Search run no., period…" emptyText="No True-up Runs."
    />
  )
}

export default OverheadTrueUpPage
