'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import BomModal from '@/components/production/BomModal'
import { bomApi } from '@/components/production/productionApi'
import { BOM_STATUSES, labelOf } from '@/components/production/productionHelpers'

const LATEST = [{ value: 'true', label: 'Latest version only' }]

const BomListPage = () => {
  const columns = useMemo(() => [
    { key: 'code', label: 'Code', width: 150, render: (v, r) => <span className="font-monospace">{v} <span className="text-muted">v{r.version}</span></span> },
    { key: 'name', label: 'Name', width: 200, underlineOnHover: true },
    { key: 'item_name', label: 'Makes', width: 200, render: (v, r) => <span>{v} <span className="text-muted fs-11">{r.item_sku}</span></span> },
    { key: 'output_quantity', label: 'Batch', width: 110, align: 'end', render: (v, r) => `${Number(v)} ${r.output_uom_symbol}` },
    { key: 'component_count', label: 'Components', width: 110, align: 'end' },
    { key: 'routing_code', label: 'Routing', width: 150, render: (v) => v || '—' },
    { key: 'is_default', label: 'Default', width: 90, align: 'center', render: (v) => (v ? 'Yes' : '—') },
    { key: 'valid_from', label: 'Valid From', width: 120 },
    { key: 'status', label: 'Status', width: 140, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(BOM_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="bom" title="Bills of Material" tableTitle="All BOMs" icon="solar:layers-minimalistic-broken"
      subName="Production Management" basePath="/production-management/bom" api={bomApi} columns={columns} createLabel="New BOM"
      filters={[{ key: 'status', label: 'Statuses', options: BOM_STATUSES }, { key: 'latest', label: 'Versions', options: LATEST }]}
      searchPlaceholder="Search code, name, item…" emptyText="No BOMs Found."
      renderCreate={({ show, onHide, company, onSaved }) => (
        <BomModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />
      )}
    />
  )
}

export default BomListPage
