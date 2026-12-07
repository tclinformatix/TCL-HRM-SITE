'use client'

import Link from 'next/link'
import { Alert } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'

/**
 * Early payout requests the backend closed because the employee's salary for the run was
 * paid in full somewhere else (Payroll Disbursement, an emergency record, ...).
 * `auto_closed_from` holds the status the request had at the time:
 *   APPROVED        -> PAID
 *   DRAFT / PENDING -> CANCELLED
 * `closed_by_emergency_record` is the emergency record whose payment closed it, when it was
 * paid from one: the same salary and the same single voucher, so the request points there.
 * A payroll reversal reopens the request, and the backend clears all three fields.
 */

const PREVIOUS_LABEL = {
  DRAFT: 'a draft',
  PENDING: 'awaiting approval',
  APPROVED: 'approved',
}

export const isAutoClosed = (record) => Boolean(record?.auto_closed_from)

const emergencyRecordId = (record) => record?.closed_by_emergency_record || null

/**
 * Status badge for an early payout request. A request cancelled because its salary was
 * already paid shows as neutral, not red: nothing went wrong.
 */
export const EarlyPayoutStatusBadge = ({ record, value }) => {
  const status = value ?? record?.status
  const autoCancelled = isAutoClosed(record) && status === 'CANCELLED'
  return (
    <span className="d-inline-flex flex-column align-items-center gap-1">
      <StatusBadge
        value={status}
        status_display={record?.status_display}
        variant={autoCancelled ? 'secondary' : undefined}
      />
      {isAutoClosed(record) && (emergencyRecordId(record) ? (
        <small className="text-muted fs-11"
          title={`Closed because the salary was paid from emergency record #${emergencyRecordId(record)}`}>
          via emergency record
        </small>
      ) : (
        <small className="text-muted fs-11" title="Closed because the salary was paid through payroll disbursement">
          via payroll
        </small>
      ))}
    </span>
  )
}

const EarlyPayoutAutoClosedNotice = ({ record, className = 'mb-3' }) => {
  if (!isAutoClosed(record)) return null

  const paid = record.status === 'PAID'
  const previous = PREVIOUS_LABEL[record.auto_closed_from] || record.auto_closed_from?.toLowerCase()
  const when = record.auto_closed_at ? formatDate(record.auto_closed_at) : null
  const emergencyId = emergencyRecordId(record)

  if (emergencyId) {
    const recordLink = (
      <Link href={`/salary/emergency-advance-payouts/${emergencyId}`} className="fw-semibold">
        emergency record #{emergencyId}
      </Link>
    )
    return (
      <Alert variant={paid ? 'success' : 'secondary'} className={`d-flex align-items-start gap-2 ${className}`}>
        <IconifyIcon
          icon={paid ? 'solar:check-circle-bold-duotone' : 'solar:info-circle-bold-duotone'}
          className="fs-20 flex-shrink-0 mt-1"
        />
        <div>
          <div className="fw-semibold">
            {paid ? <>Paid from {recordLink}</> : <>Closed — salary paid from {recordLink}</>}
          </div>
          <div className="fs-13">
            The salary for {record.payroll_run_name || 'this payroll run'} was paid in full
            {when ? <> on <strong>{when}</strong></> : null} from {recordLink}, while this request was{' '}
            {previous}. That one payment (and its one voucher) settled both.{' '}
            {paid
              ? 'It is marked paid; no further payout is needed.'
              : 'There is nothing left to collect, so it was cancelled.'}{' '}
            If that payroll payment is reversed, the request reopens as it was.
          </div>
        </div>
      </Alert>
    )
  }

  return (
    <Alert variant={paid ? 'success' : 'secondary'} className={`d-flex align-items-start gap-2 ${className}`}>
      <IconifyIcon
        icon={paid ? 'solar:check-circle-bold-duotone' : 'solar:info-circle-bold-duotone'}
        className="fs-20 flex-shrink-0 mt-1"
      />
      <div>
        <div className="fw-semibold">
          {paid ? 'Paid through payroll disbursement' : 'Closed — salary already paid through payroll'}
        </div>
        <div className="fs-13">
          The salary for {record.payroll_run_name || 'this payroll run'} was paid in full
          {when ? <> on <strong>{when}</strong></> : null} outside this request, while the request was{' '}
          {previous}.{' '}
          {paid
            ? 'It is marked paid; no further payout is needed.'
            : 'There is nothing left to collect, so it was cancelled.'}{' '}
          If that payroll payment is reversed, the request reopens as it was.
        </div>
      </div>
    </Alert>
  )
}

export default EarlyPayoutAutoClosedNotice
