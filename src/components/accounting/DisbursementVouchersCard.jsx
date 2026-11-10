'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import VoucherLink from '@/components/accounting/VoucherLink'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

/**
 * Disbursements against one loan or advance: how the money went, and the ledger record it left.
 *
 * "Payment method" used to be the only thing this showed, and it was a word — you could read
 * CHEQUE here and have no way to learn which cheque, on which book, drawn on which account, or
 * whether it had been printed. Each method now leaves a real instrument behind it, so each one
 * gets shown: the bank or cash account the money came out of, the cheque number and its link
 * into the register, and whether a bank transaction exists for the treasury side.
 *
 * **It renders when the list is empty.** Returning null was the same bug as the hidden Disburse
 * button — an approved loan that has not been paid out looks identical to a page with a section
 * missing, and the second reading is the one people acted on.
 *
 * Legacy rows are called out. They are money handed over before this module existed, so they
 * carry no voucher by design; without the note an empty voucher cell reads as a failed posting.
 */

const METHOD_META = {
  BANK: { icon: 'solar:card-transfer-broken', label: 'Bank transfer' },
  CASH: { icon: 'solar:wallet-money-broken', label: 'Cash' },
  CHEQUE: { icon: 'solar:bill-list-broken', label: 'Cheque' },
}

const chequeHref = (chequeId, companyId) =>
  `/accounting/cheque-management?company=${encodeURIComponent(companyId || '')}` +
  `&tab=register&openChequeId=${encodeURIComponent(chequeId)}`

/** The mechanism, under the method name: which cheque, which account, what ERP created. */
const MechanismCell = ({ row, companyId }) => {
  const bits = []

  if (row.cheque_number) {
    bits.push(
      row.erp_cheque_id ? (
        <Link
          key="cheque"
          href={chequeHref(row.erp_cheque_id, companyId)}
          className="text-decoration-none font-monospace"
          title="Open this cheque in the cheque register">
          #{row.cheque_number}
          <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-11 text-muted ms-1" />
        </Link>
      ) : (
        <span key="cheque" className="font-monospace">#{row.cheque_number}</span>
      ),
    )
  }

  if (row.cheque_date) {
    bits.push(
      <span key="cheque-date">
        dated {formatDate(row.cheque_date, '—')}
        {row.is_post_dated && (
          <Badge bg="warning-subtle" className="text-warning fw-semibold ms-1">
            post-dated
          </Badge>
        )}
      </span>,
    )
  }

  if (row.payee_name) bits.push(<span key="payee">to {row.payee_name}</span>)

  if (row.erp_bank_transaction_id) {
    bits.push(
      <span key="txn" title="A bank transaction exists, so this reaches bank reconciliation.">
        <IconifyIcon icon="solar:check-circle-broken" className="text-success me-1" />
        bank transaction recorded
      </span>,
    )
  }

  if (!bits.length) return null

  return (
    <div className="text-muted fs-12 d-flex flex-wrap gap-1 align-items-center">
      {bits.map((bit, index) => (
        <span key={index} className="d-inline-flex align-items-center gap-1">
          {index > 0 && <span className="text-muted">·</span>}
          {bit}
        </span>
      ))}
    </div>
  )
}

const EmptyState = ({ approvedAmount }) => (
  <div className="border rounded p-4 text-center">
    <IconifyIcon icon="solar:card-send-broken" className="fs-32 text-muted opacity-50" />
    <p className="mb-1 mt-2 fw-semibold fs-14">Nothing has been disbursed yet</p>
    <p className="mb-0 text-muted fs-13">
      Approval authorises paying {formatCurrency(approvedAmount)} — it does not pay it. Until a
      disbursement is recorded there is no ledger entry, and payroll will not recover anything.
    </p>
  </div>
)

const DisbursementVouchersCard = ({
  data,
  companyId = null,
  loading = false,
  title = 'Disbursement & Vouchers',
  /** `(disbursementId, { reason }) => Promise`. Omit to render the table read-only. */
  onVoid = null,
  voiding = false,
  canVoid = true,
}) => {
  const [voidTarget, setVoidTarget] = useState(null)
  const [reason, setReason] = useState('')
  // Set when the void was refused because the voucher also pays other disbursements:
  // `{ voucher_no, siblings }`, shown so the whole voucher can be voided knowingly.
  const [sharedVoucher, setSharedVoucher] = useState(null)

  const rows = data?.disbursements || []

  if (loading) {
    return (
      <div className="border rounded p-3 text-muted fs-13">
        <span className="spinner-border spinner-border-sm me-2" />
        Loading disbursement records…
      </div>
    )
  }

  if (rows.length === 0) return <EmptyState approvedAmount={data?.approved_amount} />

  const outstanding = parseFloat(data?.outstanding_to_disburse || 0)
  const showActions = Boolean(onVoid) && canVoid

  const closeVoid = () => {
    setVoidTarget(null)
    setSharedVoucher(null)
    setReason('')
  }

  const confirmVoid = async () => {
    if (!voidTarget || !reason.trim()) return
    const result = await onVoid(voidTarget.id, { reason: reason.trim() })
    if (result?.sharedVoucher) {
      setSharedVoucher(result.sharedVoucher)
      return
    }
    closeVoid()
  }

  const confirmVoidAll = async () => {
    if (!voidTarget) return
    await onVoid(voidTarget.id, { reason: reason.trim(), void_siblings: true })
    closeVoid()
  }

  const siblings = sharedVoucher?.siblings || []

  return (
    <>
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
                <th style={{ minWidth: '220px' }}>Paid by</th>
                <th>Reference</th>
                <th>Voucher</th>
                {showActions && <th className="text-end" style={{ width: '96px' }} />}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const voided = row.status === 'VOIDED'
                const method = METHOD_META[row.payment_method] || {
                  icon: 'solar:banknote-broken',
                  label: row.payment_method || 'Not recorded',
                }
                return (
                  <tr key={row.id} className={voided ? 'opacity-50' : undefined}>
                    <td className="text-muted">{index + 1}</td>
                    <td>
                      {formatDate(row.disbursement_date, '—')}
                      {voided && (
                        <span className="badge bg-secondary-subtle text-secondary ms-2 fw-normal">
                          voided
                        </span>
                      )}
                    </td>
                    <td className="text-end font-monospace fw-semibold">
                      {formatCurrency(row.disbursed_amount)}
                    </td>
                    <td>
                      <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                        <IconifyIcon icon={method.icon} className="text-primary" />
                        {method.label}
                      </span>
                      <MechanismCell row={row} companyId={companyId} />
                    </td>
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
                    {showActions && (
                      <td className="text-end">
                        {!voided && !row.is_legacy_backfill && (
                          <AppButton
                            variant="outline-danger"
                            icon="solar:undo-left-round-broken"
                            onClick={() => {
                              setVoidTarget(row)
                              setReason('')
                            }}>
                            Void
                          </AppButton>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </div>
      </div>

      <ActionConfirmModal
        show={Boolean(voidTarget) && !sharedVoucher}
        onHide={closeVoid}
        onConfirm={confirmVoid}
        actionName="Void"
        variant="danger"
        submitting={voiding}
        confirmDisabled={!reason.trim()}
        itemName={
          voidTarget
            ? `${formatCurrency(voidTarget.disbursed_amount)} paid ` +
              `${formatDate(voidTarget.disbursement_date, '')} by ` +
              `${(METHOD_META[voidTarget.payment_method] || {}).label || voidTarget.payment_method}`
            : ''
        }
        message={
          'Voiding reverses the ledger voucher, cancels any cheque written for it and returns ' +
          'its leaf to the book, and reverses the bank transaction. This is refused once ' +
          'payroll has recovered anything against it.'
        }>
        <div className="mt-3">
          <label className="form-label fs-13 fw-semibold mb-1">
            Reason <span className="text-danger">*</span>
          </label>
          <textarea
            className="form-control"
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why is this being voided? It goes on the reversing voucher."
          />
        </div>
      </ActionConfirmModal>

      <ActionConfirmModal
        show={Boolean(sharedVoucher)}
        onHide={closeVoid}
        onConfirm={confirmVoidAll}
        actionName={`Void all ${siblings.length + 1}`}
        actionTimeName="Voiding"
        variant="danger"
        submitting={voiding}
        itemName={sharedVoucher ? `Voucher ${sharedVoucher.voucher_no}` : ''}
        message={
          `This disbursement was paid in a batch, on one voucher with ${siblings.length} ` +
          `other${siblings.length === 1 ? '' : 's'}. A voucher is reversed whole, so voiding ` +
          'it voids every disbursement on it. Each one goes back to waiting for disbursement ' +
          'and can be paid again.'
        }>
        <div className="table-responsive border rounded mt-3" style={{ maxHeight: '12rem' }}>
          <Table size="sm" className="mb-0 align-middle fs-13">
            <tbody>
              {voidTarget && (
                <tr>
                  <td>
                    This disbursement
                    <span className="text-muted fs-12 ms-1">
                      {formatDate(voidTarget.disbursement_date, '')}
                    </span>
                  </td>
                  <td className="text-end font-monospace">
                    {formatCurrency(voidTarget.disbursed_amount)}
                  </td>
                </tr>
              )}
              {siblings.map((sibling) => (
                <tr key={sibling.disbursement_id}>
                  <td>
                    {sibling.employee_name}
                    <span className="text-muted font-monospace fs-12 ms-2">
                      {sibling.employee_id}
                    </span>
                  </td>
                  <td className="text-end font-monospace">{formatCurrency(sibling.amount)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <p className="text-muted fs-12 mt-2 mb-0">
          Reason, applied to all: {reason.trim()}
        </p>
      </ActionConfirmModal>
    </>
  )
}

export default DisbursementVouchersCard
