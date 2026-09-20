'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import InsightBoard from '../InsightBoard'
import { buildInventoryInsights } from './inventoryAnalytics'
import { balanceHref, itemsLink, purchaseOrdersLink, reportLink } from './inventoryLinks'

/**
 * What the stock is telling you, above the stock itself.
 *
 * Rendering is `InsightBoard`; the sentences are `buildInventoryInsights`.
 * `useLastGood` on every payload so findings do not blink out while a filter
 * change refetches the figures they describe.
 */
const InventoryInsightPanel = ({ inventory, companyId, warehouse }) => {
  const { value: summary } = useLastGood(inventory.summary.data)
  const { value: flow } = useLastGood(inventory.flow.data)
  const { value: series } = useLastGood(inventory.series.data)
  const { value: inbound } = useLastGood(inventory.inbound.data)
  const { value: attention } = useLastGood(inventory.attention.data)

  const links = useMemo(() => ({
    cover: '#inventory-cover',
    reorder: reportLink(companyId, 'reorder'),
    inbound: purchaseOrdersLink(companyId, { status: 'APPROVED' }),
    deadStock: reportLink(companyId, 'dead-stock'),
    held: balanceHref(companyId, { status: 'QUARANTINE', warehouse, hasStock: true }),
    turnover: reportLink(companyId, 'turnover'),
    trend: '#inventory-flow',
    items: itemsLink(companyId),
    category: (id) => itemsLink(companyId, { categoryId: id }),
  }), [companyId, warehouse])

  const findings = useMemo(
    () => buildInventoryInsights({ summary, flow, series, inbound, attention, links }),
    [summary, flow, series, inbound, attention, links])

  const danger = findings.filter((finding) => finding.tone === 'danger').length

  return (
    <InsightBoard
      findings={findings}
      title="What your stock is telling you"
      icon="solar:lightbulb-bolt-broken"
      caption="derived from the figures below"
      headerRight={danger > 0 && (
        <Badge bg="danger-subtle" text="danger-emphasis" style={{ fontSize: '0.64rem' }}>
          {danger} needing action
        </Badge>
      )}
    />
  )
}

export default InventoryInsightPanel
