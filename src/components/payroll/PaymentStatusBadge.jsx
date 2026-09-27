'use client'

import StatusBadge from '@/components/ui/StatusBadge'

const STATES = {
  UNPAID: { label: 'Unpaid', variant: 'secondary' },
  PARTIAL: { label: 'Part paid', variant: 'warning' },
  PAID: { label: 'Paid', variant: 'success' },
  ON_HOLD: { label: 'On hold', variant: 'danger' },
}

/**
 * Where one employee's salary stands: Unpaid, Part paid, Paid — or On hold, which wins over
 * the other two while the hold is active, because the hold is what stops the rest.
 *
 * Takes the record's `payment_status` (`UNPAID` | `PARTIAL` | `PAID`) and `onHold`.
 */
const PaymentStatusBadge = ({ status, onHold = false, className = '' }) => {
  const key = onHold && status !== 'PAID' ? 'ON_HOLD' : (status || 'UNPAID')
  const state = STATES[key] || STATES.UNPAID
  return (
    <StatusBadge
      value={key.toLowerCase()}
      status_display={state.label}
      variant={state.variant}
      className={className}
    />
  )
}

export default PaymentStatusBadge
