'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Col, Form, Row } from 'react-bootstrap'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Pay out a loan or a salary advance, and post the accounting voucher for it.
 *
 * Shared because the two are the same act with different nouns: an amount leaves a named
 * account on a named date, and a voucher records it.
 *
 * **Each method is now a real mechanism, not a label.** This modal used to render a plain
 * dropdown where CHEQUE was a dead value: choosing it posted an ordinary bank transfer, wrote
 * no cheque, consumed no leaf from any book, and left nothing to print or reconcile. The
 * fields behind the choice come from `PaymentMethodFields`, which is also what the payroll
 * batch modal uses — the same cheque draws on the same book either way, so the form asking
 * for it has to be the same form.
 */
const DisburseModal = ({
  show,
  onHide,
  onConfirm,
  submitting = false,
  // { label, outstanding, employeeName, employeeId } — whatever is being paid out.
  subject = {},
  /** From `createPaymentSourceApi` — see `@/utils/paymentSourceApi`. */
  sources,
  companyId,
  title = 'Disburse',
  /** Payment method preselected each time the modal opens. */
  defaultMethod = 'BANK',
  /** Choose which cheque page is used. Needs `sources.chequeLeaves` to be routed. */
  chooseChequePage = false,
  /** When salary recovery starts, for the note under the form. */
  recoveryNote = 'Recovery from salary starts as soon as the disbursement is recorded',
}) => {
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today)
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const [payment, setPayment] = useState({ method: defaultMethod })

  const outstanding = parseFloat(subject?.outstanding ?? 0)

  useEffect(() => {
    if (!show) return
    setAmount(outstanding > 0 ? String(outstanding) : '')
    setDate(today)
    setReference('')
    setRemarks('')
    setPayment({ method: defaultMethod })
  }, [show, outstanding, today, defaultMethod])

  const isCheque = payment.method === 'CHEQUE'
  const overAmount = amount !== '' && parseFloat(amount) > outstanding
  // Stated rather than left to the backend: a cheque with no book cannot be written, and
  // finding that out after the modal closes means retyping the whole form.
  const chequeIncomplete = isCheque && !payment.cheque_book_id
  const pageMissing = chooseChequePage && isCheque && !payment.cheque_leaf_id

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    onConfirm({
      disbursed_amount: amount || undefined,
      disbursement_date: date,
      reference_no: reference,
      remarks,
      payment_method: payment.method,
      erp_bank_account_id: payment.erp_bank_account_id || null,
      erp_cash_account_id: payment.erp_cash_account_id || null,
      erp_cost_center_id: payment.erp_cost_center_id || null,
      ...(isCheque ? {
        cheque: {
          cheque_book_id: payment.cheque_book_id || null,
          ...(chooseChequePage ? {
            cheque_leaf_id: payment.cheque_leaf_id,
            cheque_number: payment.cheque_leaf_labels?.[payment.cheque_leaf_id] || '',
          } : { cheque_number: payment.cheque_number || '' }),
          cheque_date: payment.cheque_date || date,
          payee_name: payment.payee_name || subject?.employeeName || '',
          is_post_dated: Boolean(payment.is_post_dated),
        },
      } : {}),
    })
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={title}
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={submitting ? 'Disbursing…' : 'Confirm Disbursement'}
      submitting={submitting}
      submitDisabled={submitting || overAmount || !date || chequeIncomplete || pageMissing}
    >
      <div className="bg-light p-3 rounded mb-3 fs-13">
        <div className="mb-1">
          <strong>Employee:</strong> {subject?.employeeName || '—'}
          {subject?.employeeId && (
            <span className="text-muted font-monospace ms-2">{subject.employeeId}</span>
          )}
        </div>
        <div>
          <strong>Still to disburse:</strong>{' '}
          <span className="text-primary fw-bold">{formatCurrency(outstanding)}</span>
        </div>
      </div>

      <Row className="g-3 mb-3">
        <Col md={4}>
          <Form.Group>
            <Form.Label className="fs-13">Amount</Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              isInvalid={overAmount}
              placeholder={String(outstanding)}
            />
            <Form.Control.Feedback type="invalid">
              Only {formatCurrency(outstanding)} is left to disburse.
            </Form.Control.Feedback>
            <Form.Text muted>Lower it to pay part now and the rest later.</Form.Text>
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group>
            <Form.Label className="fs-13">Disbursement Date</Form.Label>
            <Form.Control type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Form.Text muted>The date the voucher is posted under.</Form.Text>
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group>
            <Form.Label className="fs-13">Reference No.</Form.Label>
            <Form.Control
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Your own reference"
            />
          </Form.Group>
        </Col>
      </Row>

      <PaymentMethodFields
        value={payment}
        onChange={setPayment}
        companyId={companyId}
        sources={sources}
        defaultDate={date}
        leafCount={chooseChequePage ? 1 : null}
        disabled={submitting}
      />

      <Form.Group className="mt-3 mb-3">
        <Form.Label className="fs-13">Remarks</Form.Label>
        <Form.Control
          as="textarea"
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </Form.Group>

      {chequeIncomplete && (
        <Alert variant="warning" className="fs-12 mb-2 py-2">
          <IconifyIcon icon="bx:error-circle" className="me-1" />
          {chooseChequePage
            ? 'Choose a cheque book, then the page the cheque is written on.'
            : 'Choose a cheque book. The cheque number comes off its next free leaf, so one has '
              + 'to be named before a cheque can be written.'}
        </Alert>
      )}

      <Alert variant="info" className="mb-0 fs-12 py-2">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        This posts the accounting voucher first and records the disbursement only if it
        succeeds. The voucher is created in <strong>Submitted</strong> status and moves no
        balance until Accounting posts it. {recoveryNote} — if the ledger refuses, nothing is
        changed and the reason is shown.
      </Alert>
    </AppModal>
  )
}

export default DisburseModal
