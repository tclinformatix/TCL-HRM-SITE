'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import InsightBoard from '../InsightBoard'
import { buildProcurementInsights } from './procurementAnalytics'
import {
  purchaseOrdersLink, raisesLink, reportLink, vendorBillsLink, vendorLink,
} from './procurementLinks'

/**
 * What the purchase book is telling you, above the book itself.
 *
 * Rendering is `InsightBoard`; the sentences are `buildProcurementInsights`.
 * `useLastGood` on every payload so the findings do not blink out while a
 * filter change refetches the figures they describe.
 */
const ProcurementInsightPanel = ({ procurement, companyId }) => {
  const { value: summary } = useLastGood(procurement.summary.data)
  const { value: payables } = useLastGood(procurement.payables.data)
  const { value: prices } = useLastGood(procurement.prices.data)
  const { value: attention } = useLastGood(procurement.attention.data)

  const links = useMemo(() => ({
    overdue: reportLink(companyId, 'open-deliveries'),
    receipts: reportLink(companyId, 'gr-ir-reconciliation'),
    bills: vendorBillsLink(companyId, { status: 'POSTED' }),
    billsPending: vendorBillsLink(companyId, { status: 'PENDING_APPROVAL' }),
    prices: '#procurement-prices',
    raises: raisesLink(companyId, { status: 'PENDING' }),
    supplier: (id) => (id ? vendorLink(id) : purchaseOrdersLink(companyId)),
  }), [companyId])

  const findings = useMemo(
    () => buildProcurementInsights({ summary, payables, prices, attention, links }),
    [summary, payables, prices, attention, links])

  const danger = findings.filter((finding) => finding.tone === 'danger').length

  return (
    <InsightBoard
      findings={findings}
      title="What your purchasing is telling you"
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

export default ProcurementInsightPanel
