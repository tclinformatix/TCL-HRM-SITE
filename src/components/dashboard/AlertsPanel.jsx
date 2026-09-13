'use client'

import Link from 'next/link'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * AlertsPanel — a grid of count chips over a list of the most urgent rows.
 *
 * Both halves are passed in already shaped, so this owns the layout and none of
 * the domain: inventory fills it with stock shortfalls, loans with the accounts
 * furthest behind on repayment. Each chip may deep-link to the list it counts,
 * so the number and the page it opens cannot disagree.
 */

const AlertChip = ({ icon, label, value, variant, href, onClick, active, title }) => {
  const interactive = !!(href || onClick)
  const body = (
    <div
      title={title}
      className={`d-flex align-items-center justify-content-between p-2 rounded-3 border bg-${variant}-subtle h-100 ${
        active ? `border-${variant}` : `border-${variant}-subtle`
      }`}
      style={{
        cursor: interactive ? 'pointer' : 'default',
        boxShadow: active ? `0 0 0 2px rgba(var(--bs-${variant}-rgb), 0.2)` : undefined,
        transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
      }}>
      <div className="d-flex align-items-center gap-2 min-w-0">
        <IconifyIcon icon={icon} className={`text-${variant} fs-18 flex-shrink-0`} />
        <span className={`fw-semibold text-${variant}-emphasis text-truncate`} style={{ fontSize: '0.76rem' }}>
          {label}
        </span>
      </div>
      <span className={`fw-bold text-${variant}-emphasis flex-shrink-0`} style={{ fontSize: '1rem' }}>
        {value}
      </span>
    </div>
  )
  if (href) {
    return <Link href={href} className="text-decoration-none d-block h-100">{body}</Link>
  }
  // A chip with a list behind it selects that list rather than navigating; a chip
  // with neither stays inert rather than pretending to be a button.
  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-pressed={!!active}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClick(e)
          }
        }}
        className="h-100">
        {body}
      </div>
    )
  }
  return body
}

const AlertRow = ({ row }) => {
  const body = (
    <div className="d-flex align-items-center justify-content-between p-2 rounded-3 border">
      <div className="min-w-0">
        <div className="fw-semibold text-truncate text-body" style={{ fontSize: '0.8rem' }}>{row.title}</div>
        {row.subtitle && (
          <div className="text-muted font-monospace text-truncate" style={{ fontSize: '0.7rem' }}>
            {row.subtitle}
          </div>
        )}
      </div>
      <div className="text-end flex-shrink-0 ms-2">
        {row.badge && (
          <Badge
            bg={`${row.badgeVariant || 'warning'}-subtle`}
            className={`text-${row.badgeVariant || 'warning'}-emphasis fw-semibold`}>
            {row.badge}
          </Badge>
        )}
        {row.note && (
          <div className={`text-${row.noteVariant || 'danger'} fw-semibold mt-1`} style={{ fontSize: '0.68rem' }}>
            {row.note}
          </div>
        )}
      </div>
    </div>
  )
  return row.href ? <Link href={row.href} className="text-decoration-none">{body}</Link> : body
}

const AlertsPanel = ({
  title = 'Warnings',
  icon = 'solar:bell-bing-broken',
  iconVariant = 'danger',
  chips = [],
  note = null,
  rows = [],
  rowsLabel = 'Most Urgent',
  emptyIcon = 'solar:check-circle-broken',
  emptyText = 'Nothing needs attention.',
  maxRowsHeight = 240,
  // Passthrough, as every other chart in the kit already takes. A caller that
  // puts this in a flex column needs `mb-0`: the theme gives `.card` a 24px
  // bottom margin, and inside a flex container that margin comes out of the
  // card's own height, leaving it short of the card in the column beside it.
  className = '',
}) => (
  <Card className={`border shadow-none rounded-4 h-100 ${className}`}>
    <CardBody className="p-3 p-md-4 d-flex flex-column">
      {title && (
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5
            className="card-title fw-bold text-dark mb-0 d-flex align-items-center gap-2"
            style={{ fontFamily: 'Outfit, sans-serif' }}>
            <IconifyIcon icon={icon} className={`text-${iconVariant} fs-20`} /> {title}
          </h5>
        </div>
      )}

      {chips.length > 0 && (
        <div className="row g-2 mb-3">
          {/* `key` is pulled out of the spread: React warns loudly when a props
              object containing one is spread into JSX, and it is not a prop
              AlertChip has any use for. */}
          {chips.map(({ key, ...chip }) => (
            <div key={key} className="col-6 col-xl-4">
              <AlertChip {...chip} />
            </div>
          ))}
        </div>
      )}

      {/* A chip can raise a question its own count cannot answer ("Unverified 344" —
          why, and what clears it?). This is where that answer goes: a tooltip is
          hover-only and unreachable on touch, so anything a user needs in order to
          act on a chip belongs on the panel itself. */}
      {note && (
        <div
          className="d-flex gap-2 p-2 mb-3 rounded-3 border border-secondary-subtle bg-secondary-subtle"
          style={{ fontSize: '0.72rem', lineHeight: 1.45 }}>
          <IconifyIcon
            icon="solar:info-circle-broken"
            className="text-secondary-emphasis flex-shrink-0 mt-1"
            style={{ width: 14, height: 14 }}
          />
          <span className="text-secondary-emphasis">{note}</span>
        </div>
      )}

      <div className="flex-grow-1 d-flex flex-column">
        <small
          className="text-muted fw-semibold text-uppercase d-block mb-2"
          style={{ letterSpacing: '0.05em', fontSize: '0.68rem' }}>
          {rowsLabel}
        </small>
        {rows.length > 0 ? (
          <div className="d-flex flex-column gap-2 flex-grow-1" style={{ maxHeight: maxRowsHeight, overflowY: 'auto' }}>
            {rows.map((row) => <AlertRow key={row.key} row={row} />)}
          </div>
        ) : (
          <div className="text-center py-4 text-muted flex-grow-1 d-flex flex-column align-items-center justify-content-center">
            <IconifyIcon icon={emptyIcon} className="fs-32 text-success mb-2" />
            <span className="small">{emptyText}</span>
          </div>
        )}
      </div>
    </CardBody>
  </Card>
)

export default AlertsPanel
