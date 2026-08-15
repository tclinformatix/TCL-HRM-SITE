'use client'

import { Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import VoucherLink from '@/components/accounting/VoucherLink'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

/**
 * Disbursements against one loan or advance, and the ledger voucher each produced.
 *
 * Answers the question someone opens a loan to ask after it has been paid out: did the
 * money actually reach the accounts, and where can I see it. Renders nothing until there is
 * a disbursement, so it can sit unconditionally on a detail page.
 *
 * Legacy rows are called out. They are money that was handed over before this module
 * existed, so they carry no voucher by design — without the note, an empty voucher cell
 * would read as a posting that failed.
 */
const DisbursementVouchersCard = ({
  data,
  companyId = null,
  loading = false,
  title = 'Disbursement & Vouchers',
}) => {
  const rows = data?.disbursements || []

  if (loading) {
    return (
      <div className="border rounded p-3 text-muted fs-13">
        <span className="spinner-border spinner-border-sm me-2" />
        Loading disbursement records…
      </div>
    )
  }

  if (rows.length === 0) return null

  const outstanding = parseFloat(data?.outstanding_to_disburse || 0)

  return (
    <div className="border rounded overflow-hidden">
      <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
        <IconifyIcon icon="solar:card-send-broken" className="fs-18 text-primary" />
        <h5 className="mb-0 fw-bold fs-14">{title}</h5>
        <span className="text-muted fs-12 ms-auto">
          Paid out {formatCurrency(data?.disbursed_total)} of {formatCurrency(data?.approved_amount)}
          {outstanding > 0 && ` · ${formatCurrency(outstanding)} still to disburse`}
        </span>
      </div>

      <div className="table-responsive">
        <Table hover className="mb-0 align-middle fs-13">
          <thead className="table-light">
            <tr>
              <th style={{ width: '56px' }}>#</th>
              <th>Date</th>
              <th className="text-end">Amount</th>
              <th>Method</th>
              <th>Reference</th>
              <th>Voucher</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className={row.status === 'VOIDED' ? 'opacity-50' : undefined}>
                <td className="text-muted">{index + 1}</td>
                <td>
                  {formatDate(row.disbursement_date, '—')}
                  {row.status === 'VOIDED' && (
                    <span className="badge bg-secondary-subtle text-secondary ms-2 fw-normal">
                      voided
                    </span>
                  )}
                </td>
                <td className="text-end font-monospace fw-semibold">
                  {formatCurrency(row.disbursed_amount)}
                </td>
                <td>{row.payment_method}</td>
                <td className="font-monospace text-muted">{row.reference_no || '—'}</td>
                <td>
                  {row.is_legacy_backfill ? (
                    <span
                      className="text-muted fs-12"
                      title="Paid out before ledger integration existed, so no voucher was posted for it.">
                      <IconifyIcon icon="solar:history-broken" className="me-1" />
                      predates the ledger
                    </span>
                  ) : (
                    <VoucherLink voucher={row.voucher} companyId={companyId} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  )
}

export default DisbursementVouchersCard
