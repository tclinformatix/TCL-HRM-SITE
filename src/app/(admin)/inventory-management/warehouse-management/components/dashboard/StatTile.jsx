'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * StatTile — compact inventory KPI tile with an accent border, icon, value and
 * optional caption. When `href` is given the whole tile becomes a deep-link.
 * Shared by the company dashboard and the per-warehouse panel.
 *
 * @param {string} label
 * @param {string|number} value
 * @param {string} [sub]      small caption under the value
 * @param {string} [icon]     iconify icon name
 * @param {string} [variant]  bootstrap color (primary/success/danger/warning/info/secondary/purple)
 * @param {string} [href]     deep-link target
 * @param {function} [onClick]
 */
const StatTile = ({ label, value, sub, icon, variant = 'primary', href, onClick, className = '' }) => {
  const [hover, setHover] = useState(false)
  const clickable = !!(href || onClick)

  const cardStyle = {
    transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
    borderRadius: '12px',
    backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.025)`,
    border: `1px solid rgba(var(--bs-${variant}-rgb), 0.15)`,
    borderLeft: `4px solid var(--bs-${variant})`,
    cursor: clickable ? 'pointer' : 'default',
    transform: hover && clickable ? 'translateY(-3px)' : 'none',
    boxShadow: hover && clickable
      ? '0 12px 20px -8px rgba(0, 0, 0, 0.12), 0 4px 6px -2px rgba(0, 0, 0, 0.04)'
      : '0 2px 4px rgba(0, 0, 0, 0.02)',
  }

  const iconStyle = {
    width: '34px',
    height: '34px',
    borderRadius: '8px',
    backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.12)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'all 0.22s ease',
    transform: hover && clickable ? 'scale(1.05)' : 'none',
  }

  const inner = (
    <Card
      className={`h-100 ${className}`}
      style={cardStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <CardBody className="p-3 d-flex flex-column justify-content-between">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}>
            {label}
          </span>
          {icon && (
            <div style={iconStyle}>
              <IconifyIcon icon={icon} className={`text-${variant}`} style={{ width: '17px', height: '17px' }} />
            </div>
          )}
        </div>
        <div className="d-flex align-items-baseline gap-2">
          <span className={`fw-bold text-${variant}-emphasis`} style={{ fontSize: '1.4rem', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            {value ?? '—'}
          </span>
        </div>
        {sub && <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>{sub}</div>}
      </CardBody>
    </Card>
  )

  if (href) {
    return <Link href={href} className="text-decoration-none d-block h-100">{inner}</Link>
  }
  if (onClick) {
    return <div role="button" onClick={onClick} className="h-100">{inner}</div>
  }
  return inner
}

export default StatTile
