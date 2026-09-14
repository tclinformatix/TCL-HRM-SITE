'use client'

import Link from 'next/link'
import { Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Shown in the salary advance create modals when the chosen recovery period's
 * payroll is already approved. The salary for that period is computed, so an
 * advance no longer applies — the only route is an early payout request, which
 * this links to with the form pre-filled.
 */
const EarlyPayoutEligibleNotice = ({ periodName, href, subject = 'You are' }) => (
  <Alert variant="warning" className="mb-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
    <div className="d-flex align-items-start gap-2">
      <IconifyIcon icon="solar:danger-triangle-broken" className="fs-20 flex-shrink-0" />
      <div className="fs-13">
        The payroll for <strong>{periodName || 'this pay period'}</strong> is already approved, so a
        salary advance can no longer be raised against it. {subject} eligible for an early payout instead.
      </div>
    </div>
    <Link href={href} className="btn btn-sm btn-warning d-inline-flex align-items-center gap-1">
      <IconifyIcon icon="solar:card-send-broken" />
      Request Early Payout
    </Link>
  </Alert>
)

export default EarlyPayoutEligibleNotice
