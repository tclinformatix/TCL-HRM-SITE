'use client'

import { fmtCompact, fmtInt } from '@/components/dashboard/dashboardHelpers'
import { amount } from '../finance/financeAnalytics'

export { amount }

const TONE_RANK = { danger: 0, warning: 1, info: 2, success: 3 }

/**
 * What the procurement figures mean, as `InsightBoard` findings.
 *
 * Pure: every sentence is built from a payload already on the page, and every
 * threshold is stated in the sentence rather than hidden in a colour. A finding
 * with nothing to report is not produced, so a quiet book shows fewer cards
 * rather than a row of reassurances.
 *
 * @param {object} data   `{summary, payables, prices, attention}` payloads (any may be null)
 * @param {object} links  pre-built hrefs, so this file knows no route
 */
export function buildProcurementInsights({ summary, payables, prices, attention, links = {} }) {
  const findings = []

  const overdue = (attention?.groups || []).find((group) => group.key === 'deliveries_overdue')
  if (overdue?.count) {
    findings.push({
      key: 'deliveries_overdue',
      tone: 'danger',
      icon: 'solar:truck-broken',
      title: `${fmtInt(overdue.count)} order line${overdue.count === 1 ? '' : 's'} past delivery date`,
      detail: `${fmtCompact(amount(overdue.value))} of goods ordered and not yet received, with the expected date gone.`,
      href: links.overdue,
    })
  }

  const unrecorded = summary?.payables?.receipts_without_payable
  if (unrecorded > 0) {
    findings.push({
      key: 'receipts_without_payable',
      tone: 'danger',
      icon: 'solar:danger-triangle-broken',
      title: `${fmtInt(unrecorded)} approved receipts have no payable record`,
      detail: 'Goods are received, but the ledger carries no liability for them until a payable record exists.',
      href: links.receipts,
    })
  }

  const over90 = amount(payables?.ap?.overdue_90)
  if (over90 > 0) {
    findings.push({
      key: 'ap_over_90',
      tone: 'danger',
      icon: 'solar:clock-circle-broken',
      title: `${fmtCompact(over90)} owed to suppliers for over 90 days`,
      detail: 'Aged from the supplier invoice date, not the due date — check terms before chasing.',
      href: links.bills,
    })
  }

  const topRise = prices?.rising?.[0]
  if (topRise) {
    findings.push({
      key: 'price_rise',
      tone: amount(topRise.change_pct) >= 10 ? 'warning' : 'info',
      icon: 'solar:graph-up-broken',
      title: `${topRise.item} is ${topRise.change_pct}% dearer`,
      detail: `${fmtCompact(amount(topRise.baseline_price))} → ${fmtCompact(amount(topRise.current_price))} a unit, `
        + `costing ${fmtCompact(amount(topRise.impact))} extra this period.`,
      href: links.prices,
    })
  }

  const topFall = prices?.falling?.[0]
  if (topFall) {
    findings.push({
      key: 'price_fall',
      tone: 'success',
      icon: 'solar:graph-down-broken',
      title: `${topFall.item} is ${Math.abs(amount(topFall.change_pct))}% cheaper`,
      detail: `Saving ${fmtCompact(Math.abs(amount(topFall.impact)))} over this period's quantity.`,
      href: links.prices,
    })
  }

  const top = summary?.suppliers?.top?.[0]
  const share = amount(top?.share_pct)
  if (share !== null && share >= 30 && (summary?.suppliers?.supplier_count || 0) > 1) {
    findings.push({
      key: 'concentration',
      tone: share >= 50 ? 'warning' : 'info',
      icon: 'solar:pie-chart-3-broken',
      title: `${top.label} holds ${share}% of committed spend`,
      detail: `Across ${fmtInt(summary.suppliers.supplier_count)} suppliers this period. A single-source dependency is a supply risk.`,
      href: links.supplier?.(top.id),
    })
  }

  const pending = payables?.bills?.pending_approval
  if (pending?.count) {
    findings.push({
      key: 'bills_pending',
      tone: 'warning',
      icon: 'solar:bill-list-broken',
      title: `${fmtInt(pending.count)} supplier bill${pending.count === 1 ? '' : 's'} awaiting approval`,
      detail: `${fmtCompact(amount(pending.value))} not yet payable`
        + (pending.oldest_days ? `, oldest ${fmtInt(pending.oldest_days)} days.` : '.'),
      href: links.billsPending,
    })
  }

  const awaiting = summary?.pipeline?.awaiting_po
  if (awaiting > 0) {
    findings.push({
      key: 'awaiting_po',
      tone: 'info',
      icon: 'solar:clipboard-list-broken',
      title: `${fmtInt(awaiting)} requisition${awaiting === 1 ? '' : 's'} still waiting for an order`,
      detail: 'Raised for purchase, pending or out to quotation. The need is unmet until an order is approved.',
      href: links.raises,
    })
  }

  const flow = summary?.flow
  const billedPct = amount(flow?.billed_pct)
  const receivedPct = amount(flow?.received_pct)
  if (receivedPct !== null && billedPct !== null && receivedPct - billedPct >= 20) {
    findings.push({
      key: 'billing_lag',
      tone: 'info',
      icon: 'solar:box-broken',
      title: `${Math.round(receivedPct - billedPct)} pts of deliveries not yet billed`,
      detail: `${fmtCompact(amount(flow.received_not_billed))} received and not invoiced — GR-IR exposure.`,
      href: links.bills,
    })
  }

  return findings.sort((a, b) => (TONE_RANK[a.tone] ?? 9) - (TONE_RANK[b.tone] ?? 9))
}
