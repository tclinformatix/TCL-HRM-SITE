'use client'

import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtAmount } from '@/components/dashboard/dashboardHelpers'
import { safeHref } from '@/utils/safeNavigation'
import { PERIOD_STATE } from './PayPeriodTimeline'

const fmtDate = (iso) => {
  if (!iso) return null
  const date = new Date(`${iso}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/**
 * The left-hand card of "My pay" once a period's payroll is decided: the payslip's net
 * figure with a rubber stamp saying where the money is — PAID on a date, APPROVED and
 * waiting for payday (with the early payout route), or ON HOLD. A part-paid salary shows
 * how much has gone out. The forecast's gauge sits in the same slot for a period still
 * being worked, so switching periods swaps the one card and nothing else moves.
 */
const PayStatementHero = ({ data, onDownload }) => {
  const statement = data.statement || {}
  const state = statement.state || 'PAID'
  const meta = PERIOD_STATE[state] || PERIOD_STATE.PAID
  const color = `var(--bs-${meta.variant})`
  const net = Number(data.net || 0)
  const paid = Number(statement.paid || 0)
  const partial = state !== 'PAID' && paid > 0 && net > 0
  const date = fmtDate(statement.payment_date)

  const caption = {
    PAID: 'Net pay received',
    APPROVED: 'Net pay, approved',
    ON_HOLD: 'Net pay, held',
  }[state]
  const stampDate = state === 'PAID' ? date : state === 'APPROVED' && date ? `payday ${date}` : null

  return (
    <div className="rounded-4 border h-100 p-3 position-relative overflow-hidden d-flex flex-column"
         style={{ background: `linear-gradient(160deg, var(--bs-${meta.variant}-bg-subtle), var(--bs-body-bg) 65%)` }}>
      {/* The stamp: tilted, outlined, a little worn — read before any number is. */}
      <div className="position-absolute text-center text-uppercase fw-bold"
           aria-hidden="true"
           style={{
             top: 14,
             right: 12,
             transform: 'rotate(-10deg)',
             color,
             border: `2px solid ${color}`,
             borderRadius: 8,
             padding: '2px 10px',
             letterSpacing: '0.12em',
             fontSize: '0.8rem',
             opacity: 0.85,
             lineHeight: 1.2,
           }}>
        {meta.label}
        {stampDate && (
          <div className="fw-semibold" style={{ fontSize: '0.56rem', letterSpacing: '0.04em' }}>{stampDate}</div>
        )}
      </div>

      <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.64rem', letterSpacing: '0.06em' }}>
        {caption}
      </div>
      <div className="fw-bold font-monospace lh-sm mt-1" style={{ fontSize: '1.75rem', color }}>
        {fmtAmount(net)}
      </div>
      <div className="text-muted mt-1" style={{ fontSize: '0.74rem' }}>
        of {fmtAmount(data.gross_pay)} gross pay
        {data.tax?.paid > 0 && <> · {fmtAmount(data.tax.paid)} tax</>}
      </div>

      {partial && (
        <div className="mt-3">
          <div className="d-flex justify-content-between text-muted" style={{ fontSize: '0.68rem' }}>
            <span>Paid so far {fmtAmount(paid)}</span>
            <span>{fmtAmount(statement.outstanding)} to come</span>
          </div>
          <div className="progress mt-1" style={{ height: 6 }}>
            <div className={`progress-bar bg-${meta.variant}`} style={{ width: `${Math.min(100, (paid / net) * 100)}%` }} />
          </div>
        </div>
      )}

      {state === 'APPROVED' && Number(statement.outstanding) <= 0 && (
        <div className="text-muted mt-2" style={{ fontSize: '0.72rem' }}>Nothing is left to pay on this salary.</div>
      )}
      {state === 'ON_HOLD' && (
        <div className="text-muted mt-2" style={{ fontSize: '0.72rem' }}>Held by HR until it is released.</div>
      )}

      {/* The payslip in five lines, receipt-style: what was earned, what came off, what was left. */}
      <div className="mt-3 pt-2 font-monospace" style={{ fontSize: '0.72rem', borderTop: '1px dashed var(--bs-border-color)' }}>
        {[
          ['Gross pay', data.gross_pay, false],
          ['Attendance', data.attendance_deduction_total, true],
          ['Deductions', data.regular_deduction_total, true],
          ['Tax', data.tax?.paid, true],
          ['Loans & advances', data.upcoming_recoveries?.total, true],
          ['Arrears', data.arrears_total, true],
        ].filter(([, value, off]) => !off || Number(value) > 0).map(([label, value, off]) => (
          <div key={label} className="d-flex justify-content-between py-1">
            <span className="text-muted">{label}</span>
            <span className={off ? 'text-danger' : ''}>{off ? '−' : ''}{fmtAmount(value)}</span>
          </div>
        ))}
        <div className="d-flex justify-content-between pt-1 mt-1 fw-semibold text-body-emphasis"
             style={{ borderTop: '1px dashed var(--bs-border-color)' }}>
          <span>Net pay</span>
          <span>{fmtAmount(net)}</span>
        </div>
      </div>

      <div className="mt-auto pt-3 d-flex flex-wrap align-items-center gap-2">
        {statement.payroll_run?.name && (
          <span className="text-muted d-inline-flex align-items-center gap-1 me-auto" style={{ fontSize: '0.7rem' }}>
            <IconifyIcon icon="solar:document-text-broken" />
            {statement.payroll_run.name}
          </span>
        )}
        {onDownload && (
          <button type="button" className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1"
                  onClick={onDownload}>
            <IconifyIcon icon="solar:file-download-broken" /> Payslip
          </button>
        )}
        {data.early_payout_link && (
          <Link href={safeHref(data.early_payout_link)}
                className="btn btn-sm btn-warning d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:card-send-broken" /> Get it early
          </Link>
        )}
      </div>
    </div>
  )
}

export default PayStatementHero
