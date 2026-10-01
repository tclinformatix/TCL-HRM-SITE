'use client'

import Link from 'next/link'
import { Card } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { resolveEntityRoute } from './planningRoutes'

/**
 * KpiStrip — one card holding N metrics side by side, instead of N cards.
 *
 * Six separate KpiStat cards spend roughly 140px of a 1100px header on borders,
 * padding and gaps, which is what forced every caption to truncate to
 * "Spending ov…". Folding them into a single surface gives each metric its width
 * back at the same height. Identity comes from the tinted icon chip, not from a
 * box per number.
 *
 * A cell with `onClick` can act as a filter toggle: `active` marks the one in
 * force, and it is reachable and operable from the keyboard.
 *
 * @param {{key,label,value,sub,icon,variant,to,onClick,active,hint}[]} items
 * @param {number} [minWidth] - px basis per cell before the strip wraps
 */
const KpiStrip = ({ items = [], minWidth = 150, className = '' }) => (
  <Card className={`border mb-0 ${className}`} style={{ borderRadius: '10px', overflow: 'hidden' }}>
    {/* Every cell draws a top and left rule; pulling the grid up and left by
        1px slides the first row's and first column's rules under the card
        border. That keeps the dividers correct at any wrap count -- six across
        on a desktop, two across on a phone -- with no breakpoint arithmetic. */}
    <div className="d-flex flex-wrap" style={{ marginTop: '-1px', marginLeft: '-1px' }}>
      {items.map((it) => (
        <KpiCell key={it.key || it.label} item={it} minWidth={minWidth} />
      ))}
    </div>
  </Card>
)

const KpiCell = ({ item, minWidth }) => {
  const { label, value, sub, icon, variant = 'primary', to, onClick, active = false, hint } = item
  const href = to ? resolveEntityRoute(to) : null
  const interactive = Boolean(href || onClick)

  const body = (
    <div
      className="d-flex align-items-center gap-2 px-2 px-sm-3 py-2 h-100 kpi-strip-cell"
      style={{
        flex: `1 1 ${minWidth}px`,
        minWidth: 0,
        // Dividers rather than gaps: the eye reads a continuous instrument
        // panel, and no horizontal space is lost to card edges.
        boxShadow: active
          ? `inset 1px 0 0 var(--bs-border-color), inset 0 1px 0 var(--bs-border-color), inset 0 -2px 0 var(--bs-${variant})`
          : 'inset 1px 0 0 var(--bs-border-color), inset 0 1px 0 var(--bs-border-color)',
        backgroundColor: active ? `rgba(var(--bs-${variant}-rgb), 0.06)` : undefined,
        cursor: interactive ? 'pointer' : 'default',
      }}>
      <span
        className="flex-shrink-0 d-flex align-items-center justify-content-center"
        style={{
          width: '32px',
height: '32px',
borderRadius: '9px',
          backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.12)`,
        }}>
        <IconifyIcon icon={icon} className={`text-${variant}`} style={{ width: '16px', height: '16px' }} />
      </span>
      <span className="min-w-0 flex-grow-1">
        <span className="d-block text-muted text-uppercase fw-semibold text-truncate"
          style={{ fontSize: '0.62rem', letterSpacing: '0.07em', lineHeight: 1.3 }} title={hint || label}>
          {label}
        </span>
        {/* nowrap keeps a number on one line; the ellipsis stops a long
            composite value ("60% / 50%") spilling into the next cell. */}
        <span className={`d-block fw-bold text-${variant === 'secondary' ? 'body' : variant}`}
          title={value === null || value === undefined ? undefined : String(value)}
          style={{
            fontSize: '1.15rem',
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
          {value ?? '—'}
        </span>
        {sub && (
          <span className="d-block text-muted text-truncate" style={{ fontSize: '0.67rem', lineHeight: 1.35 }} title={sub}>
            {sub}
          </span>
        )}
      </span>
    </div>
  )

  if (href) return <Link href={href} className="text-decoration-none d-flex" style={{ flex: `1 1 ${minWidth}px`, minWidth: 0 }}>{body}</Link>
  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-pressed={item.active === undefined ? undefined : active}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onClick(event)
          }
        }}
        className="d-flex"
        style={{ flex: `1 1 ${minWidth}px`, minWidth: 0 }}>
        {body}
      </div>
    )
  }
  return body
}

export default KpiStrip
