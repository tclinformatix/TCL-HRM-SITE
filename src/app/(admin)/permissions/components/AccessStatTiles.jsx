'use client'

import KpiStrip from '@/components/planning/KpiStrip'

/**
 * KPI row for the access-control pages: one card, N figures, dividers instead
 * of gaps.
 *
 * This used to be a card per figure. Each was `h-100` inside its column while
 * the theme gives every `.card` a bottom margin, so the tiles stretched to twice
 * their content and sat flush against whatever came next. The shared strip has
 * neither problem and wraps to two-across on a phone by itself.
 *
 * A stat with `onClick` doubles as a filter; `active` marks the one applied.
 *
 * @param {Array} stats - [{ label, value, icon, variant, onClick, hint, active, sub }]
 */
const AccessStatTiles = ({ stats = [], className = 'mb-3' }) => {
  if (!stats.length) return null

  return (
    <KpiStrip
      className={`border-0 shadow-sm ${className}`}
      minWidth={150}
      items={stats.map((stat) => ({
        key: stat.label,
        icon: 'solar:chart-2-broken',
        ...stat,
        value: stat.value ?? 0,
      }))}
    />
  )
}

export default AccessStatTiles
