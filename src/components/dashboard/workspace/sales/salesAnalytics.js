/**
 * Pure shaping for the Sales tab — wire payloads (decimal strings) into what the
 * kit components take. No React here, so every rule is unit-tested
 * (`src/__tests__/salesDashboard.test.js`).
 */

/** A decimal string from the wire as a number; blank / garbage is `null`, not 0. */
export const amount = (value) => {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

const MONTH_LABEL = new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit' })

export const monthLabel = (isoMonth) => MONTH_LABEL.format(new Date(`${isoMonth}T00:00:00`))

export const TREND_COLORS = { sales: '#6366f1', construction: '#0ea5e9', other: '#94a3b8' }

/**
 * The revenue trend as stacked columns. A series that is zero in every month is
 * dropped, so a company with no construction billing is not shown an empty legend entry.
 */
export const revenueTrend = (buckets = []) => {
  const series = [
    ['sales', 'Sales documents'],
    ['construction', 'Construction billing'],
    ['other', 'Other journals'],
  ]
    .map(([key, name]) => ({ name, type: 'column', color: TREND_COLORS[key], data: buckets.map((b) => amount(b[key]) ?? 0) }))
    .filter((s) => s.data.some((v) => v !== 0))
  return { categories: buckets.map((b) => monthLabel(b.month)), series }
}

/** "1 invoice", "3 invoices". */
export const plural = (count, word) => `${Number(count).toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`

export const reportLink = (slug, companyId) =>
  `/sales-management/sales-reports?report=${encodeURIComponent(slug)}${companyId ? `&company=${encodeURIComponent(companyId)}` : ''}`

export const customerLink = (id) => `/sales-management/customers/${encodeURIComponent(id)}`

/** Top customers for `BarList`: net sales as the bar, what they owe underneath. */
export const customerRows = (customers = [], fmt = String) =>
  customers.map((c) => {
    const open = amount(c.open) || 0
    const overdue = amount(c.overdue) || 0
    const owes = open ? `owes ${fmt(open)}${overdue ? ` · ${fmt(overdue)} overdue` : ''}` : 'nothing owed'
    return {
      key: c.customer_id,
      label: c.customer_name,
      value: amount(c.net_sales) ?? 0,
      sub: `${c.share ?? '—'}% of sales · ${owes}`,
      href: customerLink(c.customer_id),
      color: overdue ? '#f59e0b' : undefined,
    }
  })

/** Ageing buckets for `BarList`; only "Current" is not overdue. */
export const ageingRows = (buckets = []) =>
  buckets.map((b) => ({
    key: b.key,
    label: b.label,
    value: amount(b.amount) ?? 0,
    color: b.key === 'current' ? '#10b981' : '#ef4444',
  }))

/** The most overdue customers for `BarList`. */
export const overdueRows = (customers = []) =>
  customers.map((c) => ({
    key: c.customer_id,
    label: c.customer_name,
    value: amount(c.overdue) ?? 0,
    sub: `oldest ${c.oldest_overdue_days} days`,
    color: '#ef4444',
    href: customerLink(c.customer_id),
  }))

/** Share of open receivables that is past due, as a whole percentage, or null when nothing is open. */
export const overdueShare = (open, overdue) => {
  const o = amount(open)
  if (!o) return null
  return Math.round(((amount(overdue) || 0) / o) * 100)
}
