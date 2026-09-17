'use client'

import { fmtCompact, fmtInt } from '@/components/dashboard/dashboardHelpers'
import { forecast } from '@/components/dashboard/forecasting'
import { amount } from '../finance/financeAnalytics'

export { amount }

const TONE_RANK = { danger: 0, warning: 1, info: 2, success: 3 }

const plural = (count, word) => `${fmtInt(count)} ${word}${count === 1 ? '' : 's'}`

/**
 * What the stock figures mean, as `InsightBoard` findings.
 *
 * Pure, like `buildProcurementInsights`: every sentence is built from a payload
 * already on the page, every threshold is stated in the sentence rather than
 * hidden in a colour, and a finding with nothing to report is not produced.
 *
 * The one projection -- consumption trend -- goes through `forecasting.forecast`
 * and is marked `projection` with its confidence, so it can never be read as a
 * measurement; it is skipped entirely when the fit is too poor to speak.
 *
 * @param {object} data   `{summary, flow, series, inbound, attention}` payloads (any may be null)
 * @param {object} links  pre-built hrefs, so this file knows no route
 */
export function buildInventoryInsights({ summary, flow, series, inbound, attention, links = {} }) {
  const findings = []

  const cover = flow?.cover
  if (cover?.at_risk > 0) {
    const first = cover.rows?.[0]
    findings.push({
      key: 'stockout_risk',
      tone: 'danger',
      icon: 'solar:cart-cross-broken',
      title: `${plural(cover.at_risk, 'item')} under ${cover.threshold_days} days of cover`,
      detail: first
        ? `${first.name} has ${first.cover_days ?? 0} days left at ${first.daily_use} ${first.uom} a day. Cover is available stock over the period's own consumption rate.`
        : 'Measured from available stock against each item\'s consumption this period.',
      href: links.cover,
    })
  }

  const shortage = summary?.shortage
  if (shortage?.available && shortage.out > 0) {
    findings.push({
      key: 'out_of_stock',
      tone: 'danger',
      icon: 'solar:box-minimalistic-broken',
      title: `${plural(shortage.out, 'item')} out of stock with a minimum set`,
      detail: `${fmtInt(shortage.below)} are below minimum in all. Reserved stock does not count as available.`,
      href: links.reorder,
    })
  } else if (shortage?.available && shortage.below > 0) {
    findings.push({
      key: 'below_minimum',
      tone: 'warning',
      icon: 'solar:cart-cross-broken',
      title: `${plural(shortage.below, 'item')} below minimum stock`,
      detail: 'Available-to-promise is under the item\'s minimum level.',
      href: links.reorder,
    })
  }

  const overdue = inbound?.open
  if (overdue?.overdue_orders > 0) {
    findings.push({
      key: 'inbound_overdue',
      tone: 'danger',
      icon: 'solar:truck-broken',
      title: `${plural(overdue.overdue_orders, 'purchase order')} past delivery date`,
      detail: `${fmtCompact(amount(overdue.overdue_value))} of goods ordered and not yet received. `
        + `${fmtInt(overdue.due_soon_orders)} more due within ${overdue.due_soon_days} days.`,
      href: links.inbound,
    })
  }

  const dead = (attention?.groups || []).find((group) => group.key === 'stock_idle_dead')
  const stockValue = amount(summary?.position?.value)
  if (dead?.count && stockValue > 0) {
    const share = Math.round((amount(dead.value) / stockValue) * 100)
    findings.push({
      key: 'dead_stock',
      tone: share >= 25 ? 'warning' : 'info',
      icon: 'solar:hourglass-broken',
      title: `${share}% of stock value has not moved in 180 days`,
      detail: `${fmtCompact(amount(dead.value))} across ${plural(dead.count, 'balance')} — working capital sitting still.`,
      href: links.deadStock,
    })
  }

  const held = amount(summary?.position?.held_value)
  if (held > 0) {
    findings.push({
      key: 'held',
      tone: 'warning',
      icon: 'solar:lock-broken',
      title: `${fmtCompact(held)} held in quarantine or rejected`,
      detail: `${plural(summary.position.held_lines, 'stock line')} received and not usable until inspected or written off.`,
      href: links.held,
    })
  }

  const turnover = flow?.turnover
  if (turnover?.days_on_hand != null) {
    const days = turnover.days_on_hand
    findings.push({
      key: 'days_on_hand',
      tone: days <= 30 ? 'success' : days <= 90 ? 'info' : days <= 180 ? 'warning' : 'danger',
      icon: 'solar:refresh-circle-broken',
      title: `${fmtInt(days)} days on hand — ${String(turnover.rating || '').split(' (')[0].toLowerCase()} moving`,
      detail: `Stock turns ${turnover.annualised ?? '—'}× a year at this period's consumption, as the Turnover report computes it.`,
      href: links.turnover,
    })
  }

  const top = summary?.by_category?.top?.[0]
  const categoryTotal = amount(summary?.by_category?.total)
  if (top && categoryTotal > 0 && (summary.by_category.top.length > 1)) {
    const share = Math.round((amount(top.value) / categoryTotal) * 100)
    if (share >= 50) {
      findings.push({
        key: 'category_concentration',
        tone: 'info',
        icon: 'solar:pie-chart-3-broken',
        title: `${top.label} is ${share}% of stock value`,
        detail: 'Most of the money on the shelves sits in one category.',
        href: links.category?.(top.id),
      })
    }
  }

  const buckets = series?.buckets || []
  const consumed = buckets.map((row) => amount(row.consumed))
  const projection = consumed.length >= 4 ? forecast(consumed, 1, { floor: 0 }) : null
  const last = consumed[consumed.length - 1]
  if (projection && last > 0) {
    const change = Math.round(((projection.projected[0] - last) / last) * 100)
    if (Math.abs(change) >= 5) {
      findings.push({
        key: 'consumption_trend',
        tone: 'info',
        icon: change > 0 ? 'solar:graph-up-broken' : 'solar:graph-down-broken',
        title: `Consumption trending ${change > 0 ? 'up' : 'down'} — about ${fmtCompact(projection.projected[0])} next month`,
        detail: `${Math.abs(change)}% ${change > 0 ? 'above' : 'below'} last month if the trend holds. ${projection.method}`,
        projection: true,
        confidence: projection.confidence,
        href: links.trend,
      })
    }
  }

  const unavailable = attention?.unavailable || []
  if (unavailable.length) {
    findings.push({
      key: 'checks_unavailable',
      tone: 'info',
      icon: 'solar:eye-closed-broken',
      title: `${plural(unavailable.length, 'stock check')} could not run`,
      detail: unavailable.map((entry) => entry.label).join(' and ')
        + ' — the inputs they need are not set up. See the attention list.',
      href: links.items,
    })
  }

  return findings.sort((a, b) => (TONE_RANK[a.tone] ?? 9) - (TONE_RANK[b.tone] ?? 9))
}
