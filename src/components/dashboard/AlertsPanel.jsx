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

const AlertChip = ({ icon, label, value, variant, href }) => {
  const body = (
    <div className={`d-flex align-items-center justify-content-between p-2 rounded-3 border border-${variant}-subtle bg-${variant}-subtle h-100`}>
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
  return href ? <Link href={href} className="text-decoration-none d-block h-100">{body}</Link> : body
}

const AlertRow = ({ row }) => {
  const body = (
    <div className="d-flex align-items-center justify-content-between p-2 rounded-3 border">
      <div className="min-w-0">
        <div className="fw-semibold text-truncate text-dark" style={{ fontSize: '0.8rem' }}>{row.title}</div>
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
  rows = [],
  rowsLabel = 'Most Urgent',
  emptyIcon = 'solar:check-circle-broken',
  emptyText = 'Nothing needs attention.',
  maxRowsHeight = 240,
}) => (
  <Card className="border shadow-none rounded-4 h-100">
    <CardBody className="p-3 p-md-4 d-flex flex-column">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5
          className="card-title fw-bold text-dark mb-0 d-flex align-items-center gap-2"
          style={{ fontFamily: 'Outfit, sans-serif' }}>
          <IconifyIcon icon={icon} className={`text-${iconVariant} fs-20`} /> {title}
        </h5>
      </div>

      {chips.length > 0 && (
        <div className="row g-2 mb-3">
          {chips.map((chip) => (
            <div key={chip.key} className="col-6 col-xl-4">
              <AlertChip {...chip} />
            </div>
          ))}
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
