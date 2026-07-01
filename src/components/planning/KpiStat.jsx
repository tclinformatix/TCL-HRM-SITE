'use client'

import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { resolveEntityRoute } from './planningRoutes'

/**
 * KpiStat — compact KPI tile (SPI, CPI, EAC, exposure, defect density…) with an optional trend
 * arrow and a deep-link into the producing tab/screen (frontend doc `00 §7`). Used in the Workspace
 * header, the Cockpit, and the Overview mini-cockpit.
 *
 * @param {string} label
 * @param {string|number} value
 * @param {string} [sub]      - small caption under the value
 * @param {string} [icon]     - iconify icon
 * @param {string} [variant]  - bootstrap color (primary/success/danger/warning/info/secondary)
 * @param {'up'|'down'} [trend]
 * @param {boolean} [trendGood] - colors the trend arrow success(true)/danger(false)
 * @param {{type,id,projectCode}} [to] - deep-link target (EntityLink contract)
 * @param {function} [onClick]
 */
const KpiStat = ({ label, value, sub, icon, variant = 'primary', trend, trendGood, to, onClick, className = '' }) => {
  const href = to ? resolveEntityRoute(to) : null
  const trendIcon = trend === 'up' ? 'solar:arrow-up-broken' : trend === 'down' ? 'solar:arrow-down-broken' : null
  const trendColor = trendGood === undefined ? 'muted' : trendGood ? 'success' : 'danger'

  const inner = (
    <Card className={`border border-${variant}-subtle shadow-sm h-100 ${href || onClick ? 'kpi-stat-clickable' : ''} ${className}`}>
      <CardBody className="p-2 px-3">
        <div className="d-flex align-items-center justify-content-between">
          <span className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.66rem', letterSpacing: '0.05em' }}>
            {label}
          </span>
          {icon && <IconifyIcon icon={icon} className={`text-${variant} fs-16`} />}
        </div>
        <div className="d-flex align-items-baseline gap-2 mt-1">
          <span className={`fw-bold text-${variant}-emphasis`} style={{ fontSize: '1.15rem', lineHeight: 1 }}>
            {value ?? '—'}
          </span>
          {trendIcon && <IconifyIcon icon={trendIcon} className={`text-${trendColor} fs-14`} />}
        </div>
        {sub && <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>{sub}</div>}
      </CardBody>
    </Card>
  )

  if (href) {
    return (
      <Link href={href} className="text-decoration-none d-block h-100">
        {inner}
      </Link>
    )
  }
  if (onClick) {
    return (
      <div role="button" onClick={onClick} className="h-100">
        {inner}
      </div>
    )
  }
  return inner
}

export default KpiStat
