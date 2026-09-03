'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * StatTile — compact KPI tile with an accent border, icon, value and optional
 * caption. When `href` is given the whole tile becomes a deep-link.
 *
 * Domain-neutral: it takes strings, so the caller formats. Shared by the
 * inventory, loan and salary-advance dashboards.
 *
 * @param {string} label
 * @param {string|number} value
 * @param {string} [sub]      small caption under the value
 * @param {string} [icon]     iconify icon name
 * @param {string} [variant]  bootstrap color (primary/success/danger/warning/info/secondary/purple)
 * @param {string} [href]     deep-link target
 * @param {function} [onClick]
 * @param {boolean} [active]  the filter this tile represents is currently applied
 */
const StatTile = ({ label, value, sub, icon, variant = 'primary', href, onClick, className = '', compact = false, active = false }) => {
  const [hover, setHover] = useState(false)
  const clickable = !!(href || onClick)

  const cardStyle = {
    transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
    borderRadius: '10px',
    // A tile that is also a filter control has to say when it is on. Without a
    // selected state the only feedback for "I clicked Late" is the table below
    // changing, which is off-screen on a laptop.
    backgroundColor: `rgba(var(--bs-${variant}-rgb), ${active ? 0.1 : 0.025})`,
    border: `1px solid rgba(var(--bs-${variant}-rgb), ${active ? 0.55 : 0.15})`,
    borderLeft: `${active ? 4 : 3}px solid var(--bs-${variant})`,
    cursor: clickable ? 'pointer' : 'default',
    transform: hover && clickable ? 'translateY(-3px)' : 'none',
    boxShadow: active
      ? `0 0 0 2px rgba(var(--bs-${variant}-rgb), 0.18)`
      : hover && clickable
        ? '0 12px 20px -8px rgba(0, 0, 0, 0.12), 0 4px 6px -2px rgba(0, 0, 0, 0.04)'
        : '0 2px 4px rgba(0, 0, 0, 0.02)',
  }

  const iconSize = compact ? '28px' : '32px'
  const iconStyle = {
    width: iconSize,
    height: iconSize,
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
      className={`h-100 mb-0 ${className}`}
      style={cardStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <CardBody className={`${compact ? 'p-2 px-3' : 'p-3'} d-flex flex-column justify-content-center`}>
        <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
          <span className="text-muted text-uppercase fw-semibold text-truncate" style={{ fontSize: '0.64rem', letterSpacing: '0.05em' }}>
            {label}
          </span>
          {icon && (
            <div style={iconStyle}>
              <IconifyIcon icon={icon} className={`text-${variant}`} style={{ width: '16px', height: '16px' }} />
            </div>
          )}
        </div>
        <div className="d-flex align-items-baseline">
          <span
            className={`fw-bold text-${variant}-emphasis text-truncate`}
            style={{ fontSize: compact ? 'clamp(1rem, 2.4vw, 1.2rem)' : 'clamp(1.1rem, 2.6vw, 1.4rem)', lineHeight: 1.15, letterSpacing: '-0.02em' }}
            title={value != null ? String(value) : undefined}
          >
            {value ?? '—'}
          </span>
        </div>
        {sub && <div className="text-muted mt-1 text-truncate" style={{ fontSize: '0.7rem' }}>{sub}</div>}
      </CardBody>
    </Card>
  )

  if (href) {
    return <Link href={href} className="text-decoration-none d-block h-100">{inner}</Link>
  }
  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-pressed={active}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClick(e)
          }
        }}
        className="h-100">
        {inner}
      </div>
    )
  }
  return inner
}

export default StatTile
