'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { resolveEntityRoute } from './planningRoutes'

/**
 * KpiStat — compact KPI tile (SPI, CPI, EAC, exposure, defect density…) with an optional trend
 * arrow and a deep-link into the producing tab/screen. Used in the Workspace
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
  const [hover, setHover] = useState(false)
  const href = to ? resolveEntityRoute(to) : null
  const trendIcon = trend === 'up' ? 'solar:arrow-up-broken' : trend === 'down' ? 'solar:arrow-down-broken' : null
  const trendColor = trendGood === undefined ? 'muted' : trendGood ? 'success' : 'danger'

  const cardStyle = {
    transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
    borderRadius: '12px',
    backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.025)`,
    border: `1px solid rgba(var(--bs-${variant}-rgb), 0.15)`,
    borderLeft: `4px solid var(--bs-${variant})`,
    cursor: href || onClick ? 'pointer' : 'default',
    transform: hover && (href || onClick) ? 'translateY(-3px)' : 'none',
    boxShadow: hover && (href || onClick)
      ? '0 12px 20px -8px rgba(0, 0, 0, 0.12), 0 4px 6px -2px rgba(0, 0, 0, 0.04)'
      : '0 2px 4px rgba(0, 0, 0, 0.02)',
  }

  const iconContainerStyle = {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.12)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'all 0.22s ease',
    transform: hover && (href || onClick) ? 'scale(1.05)' : 'none',
  }

  const inner = (
    <Card 
      className={`h-100 ${className}`} 
      style={cardStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <CardBody className="p-3 d-flex flex-column justify-content-between">
        <div>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span 
              className="text-muted text-uppercase fw-semibold" 
              style={{
 fontSize: '0.68rem',
letterSpacing: '0.06em' 
}}
            >
              {label}
            </span>
            {icon && (
              <div style={iconContainerStyle}>
                <IconifyIcon icon={icon} className={`text-${variant}`} style={{
 width: '16px',
height: '16px' 
}} />
              </div>
            )}
          </div>
          <div className="d-flex align-items-baseline gap-2 mt-1">
            <span 
              className={`fw-bold text-${variant}-emphasis`} 
              style={{
 fontSize: '1.35rem',
lineHeight: 1.2,
letterSpacing: '-0.02em' 
}}
            >
              {value ?? '—'}
            </span>
            {trendIcon && (
              <span className={`badge bg-${trendColor}-subtle text-${trendColor} d-inline-flex align-items-center gap-1 py-1 px-2 rounded-pill`} style={{ fontSize: '0.75rem' }}>
                <IconifyIcon icon={trendIcon} className="fs-12" />
              </span>
            )}
          </div>
        </div>
        {sub && <div className="text-muted mt-2 small" style={{ fontSize: '0.72rem' }}>{sub}</div>}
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
