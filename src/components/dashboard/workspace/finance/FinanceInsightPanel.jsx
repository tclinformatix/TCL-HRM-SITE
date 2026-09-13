'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import InsightBoard from '../InsightBoard'
import { buildFinanceInsights, rankFindings } from './financeAnalytics'
import { severityVariant } from './financeVisuals'
import {
  budgetsLink, cashLink, configLink, paymentsLink, reportsLink, vouchersLink,
} from './financeLinks'

/**
 * What the ledger is telling you, above the ledger itself.
 *
 * Rendering is `workspace/InsightBoard`; this supplies the findings and one
 * finance-specific piece of chrome -- a severity chip strip in the header.
 *
 * ## Why the chip strip
 *
 * The alerts band is near the bottom of this page, where it belongs: it is a
 * work list, not a headline. But a CRITICAL finding cannot wait for a scroll,
 * and promoting the whole panel to the top would put a wall of green above the
 * numbers on every day nothing is wrong. One row of counts is the compromise --
 * silent when the book is clean, unmissable when it is not.
 *
 * ## `useLastGood` on every payload
 *
 * Without it the findings vanish and reappear on every filter change, because
 * a refetch briefly has no data. The band below keeps its content through a
 * refresh; the sentences describing it should not blink out from under them.
 */
const FinanceInsightPanel = ({ finance, companyId }) => {
  const { value: summary } = useLastGood(finance.summary.data)
  const { value: series } = useLastGood(finance.series.data)
  const { value: alerts } = useLastGood(finance.alerts.data)
  const { value: margins } = useLastGood(finance.margins.data)
  const { value: apAgeing } = useLastGood(finance.apAgeing.data)
  const { value: budget } = useLastGood(finance.budget.data)

  const links = useMemo(() => ({
    reports: reportsLink(companyId),
    config: configLink(companyId),
    vouchers: vouchersLink(),
    payments: paymentsLink(),
    cash: cashLink(),
    // Planning & forecasting owns project budgets; there is no GL budget page
    // to send anyone to, which is the same fact the widget states on its face.
    budget: budgetsLink(companyId),
  }), [companyId])

  const findings = useMemo(
    () => rankFindings(buildFinanceInsights({
      summary, series, alerts, margins, apAgeing, budget, links,
    })),
    [summary, series, alerts, margins, apAgeing, budget, links],
  )

  // Counts by severity, from the findings themselves rather than a second
  // source -- a strip that could disagree with the cards under it would be
  // worse than no strip.
  const counts = useMemo(() => {
    const byTone = { danger: 0, warning: 0 }
    findings.forEach((finding) => {
      if (byTone[finding.tone] !== undefined && !finding.projection) {
        byTone[finding.tone] += 1
      }
    })
    return byTone
  }, [findings])

  const chips = (
    <>
      {counts.danger > 0 && (
        <Badge bg={`${severityVariant('critical')}-subtle`}
               text={`${severityVariant('critical')}-emphasis`}
               style={{ fontSize: '0.64rem' }}>
          {counts.danger} needing action
        </Badge>
      )}
      {counts.warning > 0 && (
        <Badge bg={`${severityVariant('warning')}-subtle`}
               text={`${severityVariant('warning')}-emphasis`}
               style={{ fontSize: '0.64rem' }}>
          {counts.warning} to watch
        </Badge>
      )}
    </>
  )

  return (
    <InsightBoard
      findings={findings}
      title="What the ledger is telling you"
      icon="solar:lightbulb-bolt-broken"
      caption="derived from the figures below · dashed cards are projections"
      headerRight={chips}
    />
  )
}

export default FinanceInsightPanel
