'use client'

import Link from 'next/link'
import { Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Shown in the salary advance create modals when the chosen recovery period's
 * payroll is already approved. The salary for that period is computed, so an
 * advance no longer applies — the only route is an early payout request, which
 * this links to with the form pre-filled.
 *
 * `variant="card"` is the fuller version the advance headroom panel uses: the
 * approved salary is known, so it is shown, and the advance → early payout swap
 * is drawn as a route rather than stated as an error.
 */
const EarlyPayoutEligibleNotice = ({
  periodName,
  href,
  onActionClick,
  subject = 'You are',
  variant = 'alert',
  runName,
  net,
  outstanding,
}) => {
  if (variant === 'card') {
    const payable = outstanding ?? net
    return (
      <div
        className="rounded-3 border p-3 position-relative overflow-hidden"
        style={{ background: 'var(--bs-warning-bg-subtle)', borderColor: 'var(--bs-warning-border-subtle)' }}>
        <div className="d-flex flex-wrap align-items-start gap-3">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
            style={{ width: 44, height: 44, background: 'var(--bs-body-bg)' }}>
            <IconifyIcon icon="solar:card-send-bold-duotone" className="fs-24 text-warning" />
          </span>
          <div className="flex-grow-1" style={{ minWidth: 220 }}>
            <div className="fw-semibold text-body-emphasis">
              {periodName || 'This pay period'} is already approved
            </div>
            <div className="fs-13 text-muted mt-1">
              Your salary for this period is calculated{runName ? <> in <strong>{runName}</strong></> : null}, so
              there is nothing left to advance against. {subject} eligible to receive it early instead.
            </div>
            <div className="d-flex align-items-center gap-2 mt-3 fs-12 text-muted flex-wrap">
              <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle text-decoration-line-through">
                Salary advance
              </span>
              <IconifyIcon icon="solar:arrow-right-broken" />
              <span className="badge bg-warning-subtle text-warning border border-warning-subtle">
                Early payout
              </span>
            </div>
          </div>
          {payable != null && (
            <div className="text-end ms-auto">
              <div className="text-muted fs-11 fw-semibold text-uppercase" style={{ letterSpacing: '0.05em' }}>
                Payable now
              </div>
              <div className="fw-bold font-monospace fs-20 text-warning">{formatCurrency(payable)}</div>
            </div>
          )}
        </div>
        <div className="d-flex justify-content-end mt-3">
          <Link
            href={href}
            onClick={onActionClick}
            className="btn btn-sm btn-warning d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:card-send-broken" />
            Request Early Payout
          </Link>
        </div>
      </div>
    )
  }

  return (
    <Alert variant="warning" className="mb-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div className="d-flex align-items-start gap-2">
        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-20 flex-shrink-0" />
        <div className="fs-13">
          The payroll for <strong>{periodName || 'this pay period'}</strong> is already approved, so a
          salary advance can no longer be raised against it. {subject} eligible for an early payout instead.
        </div>
      </div>
      <Link
        href={href}
        onClick={onActionClick}
        className="btn btn-sm btn-warning d-inline-flex align-items-center gap-1"
      >
        <IconifyIcon icon="solar:card-send-broken" />
        Request Early Payout
      </Link>
    </Alert>
  )
}

export default EarlyPayoutEligibleNotice
