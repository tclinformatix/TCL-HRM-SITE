'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { voucherHref } from '@/components/accounting/VoucherLink'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

/**
 * The paper trail one payroll run leaves, end to end.
 *
 *   Run → Accrual voucher → Bank advice → Payment batch voucher
 *
 * The question this answers is the one nobody could answer before: *where did
 * this month's salary go?* The pieces existed — a voucher card here, an advice
 * card there — but each was a list of its own kind, and the link between "the
 * letter we gave the bank" and "the voucher that recorded the payment" lived
 * only in a batch reference nothing displayed.
 *
 * Batches are the spine. Every disbursement voucher carries the `batch_seq` it
 * settled and so does the advice paid against it, so a row is one payment run:
 * what was advised, what was paid, and what the ledger recorded. An advice with
 * no voucher is a letter that has not been paid yet; a voucher with no advice is
 * a batch paid without one, which is legitimate for cash and worth seeing.
 */

const Step = ({ icon, label, value, sub, href, muted }) => {
  const body = (
    <div className="d-flex align-items-center gap-2 px-2 py-1 rounded bg-light-subtle h-100">
      <IconifyIcon icon={icon} className={`fs-18 ${muted ? 'text-muted' : 'text-primary'}`} />
      <div className="lh-sm">
        <div className="text-muted" style={{ fontSize: 10 }}>{label}</div>
        <div className={`fw-semibold small ${muted ? 'text-muted' : ''}`}>{value}</div>
        {sub && <div className="text-muted" style={{ fontSize: 10 }}>{sub}</div>}
      </div>
    </div>
  )
  return href ? <Link href={href} className="text-decoration-none">{body}</Link> : body
}

const Arrow = () => (
  <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted flex-shrink-0" />
)

const PayrollDocumentTrace = ({
  vouchers,
  advices = [],
  companyId = null,
  payrollRun = null,
  loading = false,
}) => {
  const accrual = vouchers?.accrual || null
  const disbursements = useMemo(() => vouchers?.disbursements || [], [vouchers])

  /**
   * One row per payment batch, matched on `batch_seq`.
   *
   * An advice can carry a batch only once it has been paid against one, so
   * unpaid advices fall out into their own rows rather than being dropped —
   * "raised, not yet paid" is a state somebody needs to see.
   */
  const batches = useMemo(() => {
    const byBatch = new Map()
    disbursements.forEach((voucher, index) => {
      const key = voucher.batch_seq || `voucher-${index}`
      byBatch.set(key, { key, voucher, advice: null })
    })
    advices.forEach((advice) => {
      const key = advice.disbursement_batch_seq
      if (key && byBatch.has(key)) {
        byBatch.get(key).advice = advice
      } else {
        byBatch.set(`advice-${advice.id}`, { key: `advice-${advice.id}`, voucher: null, advice })
      }
    })
    return [...byBatch.values()]
  }, [disbursements, advices])

  if (loading) {
    return (
      <div className="border rounded p-3 text-muted fs-13">
        <span className="spinner-border spinner-border-sm me-2" />
        Tracing this run’s documents…
      </div>
    )
  }

  return (
    <div className="border rounded overflow-hidden">
      <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
        <IconifyIcon icon="solar:link-circle-broken" className="fs-18 text-primary" />
        <h5 className="mb-0 fw-bold fs-14">Linked Documents</h5>
      </div>

      <div className="p-3 d-flex flex-column gap-3">
        {/* The accrual: one per run, posted on approval. It is what recognises
            the expense, so it heads the trail whether or not anyone has been paid. */}
        <div className="d-flex align-items-stretch gap-2 flex-wrap">
          <Step
            icon="solar:calendar-broken"
            label="Payroll Run"
            value={payrollRun?.run_name || 'This run'}
            sub={payrollRun?.pay_period_name}
          />
          <Arrow />
          {accrual ? (
            <Step
              icon="solar:document-text-broken"
              label="Salary Accrual"
              value={accrual.voucher_no || 'Raised'}
              sub={`${accrual.status} · ${formatCurrency(accrual.amount)}`}
              href={voucherHref(accrual, companyId)}
              muted={accrual.status === 'REVERSED'}
            />
          ) : (
            <Step
              icon="solar:document-text-broken"
              label="Salary Accrual"
              value="Not raised"
              sub="Posts when the run is approved"
              muted
            />
          )}
        </div>

        {batches.length === 0 ? (
          <div className="text-muted fs-13">
            Nothing has been paid yet. Once a batch is disbursed, the advice it was paid
            against and the voucher that recorded it appear here together.
          </div>
        ) : (
          batches.map(({ key, voucher, advice }) => (
            <div key={key} className="d-flex align-items-stretch gap-2 flex-wrap border-top pt-3">
              {advice ? (
                <Step
                  icon="solar:letter-broken"
                  label="Bank Advice"
                  value={advice.reference_no}
                  sub={`${(advice.location_names || []).join(', ') || 'selected employees'} · ${advice.status_display || advice.status}`}
                  href={`/payroll/bank-advice/${advice.id}${companyId ? `?company=${companyId}` : ''}`}
                />
              ) : (
                <Step
                  icon="solar:letter-broken"
                  label="Bank Advice"
                  value="None"
                  sub="Paid without a letter"
                  muted
                />
              )}
              <Arrow />
              {voucher ? (
                <>
                  <Step
                    icon="solar:card-send-broken"
                    label="Payment Batch"
                    value={voucher.batch_seq || '—'}
                    sub={voucher.posted_at ? formatDate(voucher.posted_at, '—') : 'not posted'}
                  />
                  <Arrow />
                  <Step
                    icon="solar:document-broken"
                    label="Disbursement Voucher"
                    value={voucher.voucher_no || 'Raised'}
                    sub={`${voucher.status} · ${formatCurrency(voucher.amount)}`}
                    href={voucherHref(voucher, companyId)}
                    muted={voucher.status === 'REVERSED'}
                  />
                </>
              ) : (
                <Step
                  icon="solar:card-send-broken"
                  label="Payment"
                  value="Awaiting disbursement"
                  sub={`${formatCurrency(advice?.total_amount)} advised`}
                  muted
                />
              )}
            </div>
          ))
        )}

        {/* A SUBMITTED voucher is balanced but outside ERP's BALANCE_STATUSES, so it
            moves nothing until a finance user posts it. Saying so here is the
            difference between "unposted" and "never accrued", which otherwise look
            identical on a trial balance. */}
        {vouchers?.awaiting_posting_count > 0 && (
          <div className="d-flex align-items-center gap-2 border-top pt-3 fs-13">
            <Badge bg="warning-subtle" className="text-warning fw-semibold">
              <IconifyIcon icon="solar:clock-circle-bold" className="me-1" />
              {vouchers.awaiting_posting_count} awaiting posting
            </Badge>
            <span className="text-muted">
              {formatCurrency(vouchers.total_awaiting_posting)} is raised in ERP but moves no
              balance until a finance user posts it.
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default PayrollDocumentTrace
