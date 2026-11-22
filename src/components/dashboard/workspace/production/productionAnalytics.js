/**
 * Pure shaping for the Production tab — wire payloads (decimal strings) into what the
 * kit components take. No React here, so every rule is unit-tested
 * (`src/__tests__/productionDashboard.test.js`).
 */
import { amount, monthLabel } from '../sales/salesAnalytics'

export { amount, plural } from '../sales/salesAnalytics'

export const TREND_COLORS = { output: '#6366f1', variance: '#f59e0b' }

/**
 * Output at standard as columns, variance on its own right-hand axis as a line: the
 * two are different questions (how much was made, how far off standard it cost), and
 * variance is a fraction of output that would flatten against its scale. The variance
 * line is dropped when it is zero in every month.
 */
export const productionTrend = (buckets = []) => {
  const output = {
 name: 'Output at standard',
type: 'column',
color: TREND_COLORS.output,
    data: buckets.map((b) => amount(b.output) ?? 0) 
}
  const variance = {
 name: 'Variance (closed orders)',
type: 'line',
opposite: true,
color: TREND_COLORS.variance,
    data: buckets.map((b) => amount(b.variance) ?? 0) 
}
  const series = [output, variance].filter((s) => s.data.some((v) => v !== 0))
  return { categories: buckets.map((b) => monthLabel(b.month)), series }
}

export const reportLink = (slug, companyId) =>
  `/production-management/production-reports?report=${encodeURIComponent(slug)}${companyId ? `&company=${encodeURIComponent(companyId)}` : ''}`

const pctText = (value) => (value === null || value === undefined ? '—' : `${value}%`)

/** Products for `BarList`: output value as the bar, unit cost and yield underneath. */
export const itemRows = (items = [], fmt = String) =>
  items.map((i) => {
    const std = amount(i.std_unit_cost)
    const actual = amount(i.actual_unit_cost)
    const variance = amount(i.variance)
    const cost = actual !== null && std !== null
      ? `${fmt(actual)} / unit vs ${fmt(std)} std`
      : 'no order closed yet'
    return {
      key: i.item_id,
      label: i.item_name,
      value: amount(i.output_value) ?? 0,
      sub: `${Number(i.quantity || 0).toLocaleString('en-US')} ${i.uom || ''} · ${cost} · yield ${pctText(i.yield_percent)}`,
      color: variance > 0 ? '#f59e0b' : undefined,
    }
  })

/** Utilisation per work center for `BarList` on a 0–100 scale; over 100% shows red. */
export const workCenterRows = (centers = []) =>
  centers.map((c) => {
    const pct = amount(c.utilisation_percent)
    return {
      key: c.id,
      label: `${c.name}`,
      value: pct ?? 0,
      sub: `${amount(c.used_hours) ?? 0} of ${amount(c.available_hours) ?? 0} h${c.hours_from_output ? ' (from output)' : ''} · ${c.working_days}`,
      color: pct > 100 ? '#ef4444' : pct >= 85 ? '#f59e0b' : '#10b981',
    }
  })

/** The variance tile's tone: adverse (positive) is a warning, favourable is good. */
export const varianceTone = (value) => {
  const v = amount(value)
  if (!v) return 'secondary'
  return v > 0 ? 'danger' : 'success'
}
