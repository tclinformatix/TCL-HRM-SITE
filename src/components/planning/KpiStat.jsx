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
    transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
    borderRadius: '10px',
    backgroundColor: 'var(--bs-body-bg)',
    border: '1px solid var(--bs-border-color)',
    borderLeft: `3px solid var(--bs-${variant})`,
    cursor: href || onClick ? 'pointer' : 'default',
    transform: hover && (href || onClick) ? 'translateY(-1px)' : 'none',
    boxShadow: hover && (href || onClick) ? '0 6px 14px -6px rgba(0,0,0,0.18)' : 'none',
  }

  // One line: mark, number, then the label/caption stack. The old tile stacked
  // label → value → caption with `justify-content-between` and `h-100`, which
  // made a ~160px block out of three short strings and left a dead band under
  // the number whenever the row stretched.
  const inner = (
    <Card className={`h-100 mb-0 ${className}`} style={cardStyle}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <CardBody className="px-3 py-2 d-flex align-items-center gap-2 gap-sm-3">
        {icon && (
          <div
            className="flex-shrink-0 d-flex align-items-center justify-content-center"
            style={{
              width: '34px', height: '34px', borderRadius: '9px',
              backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.12)`,
            }}>
            <IconifyIcon icon={icon} className={`text-${variant}`} style={{ width: '17px', height: '17px' }} />
          </div>
        )}
        <div className="min-w-0 flex-grow-1">
          <div className="d-flex align-items-baseline gap-2 flex-wrap">
            <span className="fw-bold text-body" style={{ fontSize: '1.4rem', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
              {value ?? '—'}
            </span>
            {/* Wraps rather than truncating: at 2-up on a phone the label is
                what identifies the number, so clipping it to "PORTFO…" loses
                the only thing that made the tile readable. */}
            <span className="text-muted text-uppercase fw-semibold"
              style={{ fontSize: '0.64rem', letterSpacing: '0.06em', lineHeight: 1.2 }}>
              {label}
            </span>
            {trendIcon && (
              <IconifyIcon icon={trendIcon} className={`text-${trendColor} ms-auto flex-shrink-0`} style={{ fontSize: '0.85rem' }} />
            )}
          </div>
          {sub && (
            <div className="text-muted text-truncate" style={{ fontSize: '0.68rem', lineHeight: 1.3 }} title={sub}>
              {sub}
            </div>
          )}
        </div>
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
