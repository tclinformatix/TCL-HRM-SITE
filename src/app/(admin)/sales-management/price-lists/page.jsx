'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import SalesDocumentList from '@/components/sales/SalesDocumentList'
import PriceListModal from '@/components/sales/PriceListModal'
import { priceListApi } from '@/components/sales/salesApi'
import { PRICE_LIST_KINDS, PRICE_LIST_STATUSES, labelOf } from '@/components/sales/salesHelpers'

const SCOPE = { customer: 'Customer', group: 'Customer group', company: 'Every customer' }

const PriceListsPage = () => {
  const columns = useMemo(() => [
    { key: 'code', label: 'Code', width: 150, render: (v, r) => <span className="font-monospace">{v} <span className="text-muted">v{r.version}</span></span> },
    { key: 'name', label: 'Name', width: 220, underlineOnHover: true },
    { key: 'kind', label: 'Kind', width: 160, render: (v) => labelOf(PRICE_LIST_KINDS, v) },
    { key: 'scope', label: 'Applies To', width: 200, render: (v, r) => r.customer_name || r.customer_group_name || SCOPE[v] },
    { key: 'valid_from', label: 'Valid', width: 190, render: (v, r) => `${v} → ${r.valid_to || 'open'}` },
    { key: 'line_count', label: 'Prices', width: 80, align: 'end' },
    { key: 'priority', label: 'Priority', width: 80, align: 'end' },
    { key: 'status', label: 'Status', width: 140, align: 'center', render: (v) => <StatusBadge value={v} status_display={labelOf(PRICE_LIST_STATUSES, v)} /> },
  ], [])

  return (
    <SalesDocumentList
      feature="price-lists" title="Price Lists" tableTitle="All Price Lists" icon="solar:tag-price-broken"
      basePath="/sales-management/price-lists" api={priceListApi} columns={columns} createLabel="New Price List"
      filters={[{ key: 'kind', label: 'Kinds', options: PRICE_LIST_KINDS }, { key: 'status', label: 'Statuses', options: PRICE_LIST_STATUSES }]}
      searchPlaceholder="Search code, name, customer…" emptyText="No Price Lists Found."
      renderCreate={({ show, onHide, company, onSaved }) => (
        <PriceListModal show={show} onHide={onHide} companyId={company} onSaved={onSaved} />
      )}
    />
  )
}

export default PriceListsPage
