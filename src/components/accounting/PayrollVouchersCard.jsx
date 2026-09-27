'use client'

import { Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import VoucherLink from '@/components/accounting/VoucherLink'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

/**
 * Every ledger voucher a payroll run produced, in the order the money moved.
 *
 * A run makes two kinds. The **accrual** recognises the salary expense and what is owed to
 * each employee, and is posted once, on approval. A **disbursement** settles that liability
 * and takes the money out of the bank; there is one per payment batch, so a run paid in two
 * goes has two.
 *
 * The failure case is the reason this is on the page at all. The accrual posts from a
 * background task, so if it fails nobody is watching — here it shows as a red row carrying
 * ERP's own message, which names the account to set or the employees still needing a cost
 * centre.
 *
 * That message is usually a configuration problem someone fixes later in the day, by which
 * time the automatic retries (five, over about eighty minutes) are long spent. So the
 * failure comes with a Retry button rather than a promise that it will sort itself out.
 * Retrying cannot double-post: the backend only re-posts a FAILED voucher, re-checks
 * before crossing the wire, and ERP keys each voucher so a repeat returns the existing one.
 */

const SOURCE_LABEL = {
  PAYROLL_ACCRUAL: 'Salary accrual',
  PAYROLL_DISB: 'Salary disbursement',
}

const VoucherRow = ({ voucher, index, companyId, label }) => (
  <tr>
    <td className="text-muted">{index}</td>
    <td>
      <span className="fw-medium">{label || SOURCE_LABEL[voucher?.source_type] || '—'}</span>
    </td>
    <td>{voucher?.posted_at ? formatDate(voucher.posted_at, '—') : '—'}</td>
    <td className="text-end font-monospace fw-semibold">
      {voucher?.amount ? formatCurrency(voucher.amount) : '—'}
    </td>
    <td>
      <VoucherLink voucher={voucher} companyId={companyId} />
    </td>
  </tr>
)

const PayrollVouchersCard = ({
  data,
  companyId = null,
  loading = false,
  onRetry = null,
  retrying = false,
}) => {
  if (loading) {
    return (
      <div className="border rounded p-3 text-muted fs-13">
        <span className="spinner-border spinner-border-sm me-2" />
        Loading ledger vouchers…
      </div>
    )
  }

  const accrual = data?.accrual || null
  const disbursements = data?.disbursements || []
  // The backend decides what is re-postable — a failed *disbursement* is retried by paying
  // its batch again, not from here — so this only asks whether to draw the button.
  const canRetry = Boolean(data?.can_retry_any)
  const attempts = Number(accrual?.attempts) || 0

  if (!accrual && disbursements.length === 0) {
    return (
      <div className="border rounded overflow-hidden">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:document-text-broken" className="fs-18 text-primary" />
          <h5 className="mb-0 fw-bold fs-14">Ledger Vouchers</h5>
        </div>
        <div className="text-center py-4 text-muted fs-13">
          Nothing has reached the ledger yet. The salary accrual posts when the run is
          approved, and a disbursement voucher when it is marked paid.
        </div>
      </div>
    )
  }

  return (
    <div className="border rounded overflow-hidden">
      <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
        <IconifyIcon icon="solar:document-text-broken" className="fs-18 text-primary" />
        <h5 className="mb-0 fw-bold fs-14">Ledger Vouchers</h5>
        <span className="text-muted fs-12 ms-auto">
          {data?.total_posted && `${formatCurrency(data.total_posted)} posted`}
        </span>
      </div>

      {data?.has_failure && (
        <div className="px-3 py-2 bg-danger-subtle text-danger fs-13 border-bottom d-flex align-items-start gap-2">
          <IconifyIcon icon="bx:error-circle" className="mt-1 flex-shrink-0" />
          <div className="flex-grow-1">
            A voucher for this run could not be posted. The message below is ERP&apos;s own —
            fix what it names, then retry.
            {attempts > 1 && (
              <span className="ms-1 opacity-75">
                Tried {attempts} times so far.
              </span>
            )}
          </div>
          {canRetry && onRetry && (
            <AppButton
              variant="danger"
              size="sm"
              onClick={onRetry}
              disabled={retrying}
              className="flex-shrink-0">
              {retrying ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" />
                  Retrying…
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                  Retry posting
                </>
              )}
            </AppButton>
          )}
        </div>
      )}

      <div className="table-responsive">
        <Table hover className="mb-0 align-middle fs-13">
          <thead className="table-light">
            <tr>
              <th style={{ width: '56px' }}>#</th>
              <th>What it records</th>
              <th>Posted</th>
              <th className="text-end">Amount</th>
              <th>Voucher</th>
            </tr>
          </thead>
          <tbody>
            {accrual && (
              <VoucherRow voucher={accrual} index={1} companyId={companyId} />
            )}
            {disbursements.map((voucher, index) => (
              <VoucherRow
                key={voucher?.journal_entry_id || `batch-${index}`}
                voucher={voucher}
                index={(accrual ? 1 : 0) + index + 1}
                companyId={companyId}
                label={
                  voucher?.payment_method
                    ? `Salary disbursement — ${voucher.payment_method.toLowerCase()}`
                    : disbursements.length > 1
                      ? `Salary disbursement — batch ${index + 1}`
                      : SOURCE_LABEL.PAYROLL_DISB
                }
              />
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  )
}

export default PayrollVouchersCard
