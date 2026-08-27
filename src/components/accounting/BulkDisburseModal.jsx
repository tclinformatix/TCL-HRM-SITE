'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Col, Form, ProgressBar, Row, Table } from 'react-bootstrap'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Pay out several approved loans or advances in one pass.
 *
 * Shared by the loan and advance list pages, because paying out twenty loans is paying out one
 * loan twenty times: same method, same account, same date, one voucher each. The method form
 * is `PaymentMethodFields` — the same component the single-record modal and the payroll batch
 * modal use, so the cheque drawn here comes off the same book by the same rules.
 *
 * **Each row is its own request, and they run one at a time.** There is no bulk endpoint, and
 * inventing one would be the wrong shape anyway: every disbursement posts its own voucher
 * against its own employee's subsidiary ledger, and a cheque run consumes one leaf per
 * employee. Running them in parallel would race for those leaves.
 *
 * **A failure stops nothing and hides nothing.** Whatever posted stays posted — these are real
 * vouchers, not a transaction to roll back — so the modal keeps going and then shows, per row,
 * what happened. The alternative is the worst outcome available: some money paid out, and a
 * single red toast that does not say whose.
 */

const OUTCOME_ICON = {
  ok: { icon: 'solar:check-circle-bold', className: 'text-success' },
  failed: { icon: 'solar:close-circle-bold', className: 'text-danger' },
  pending: { icon: 'solar:clock-circle-broken', className: 'text-muted' },
}

const BulkDisburseModal = ({
  show,
  onHide,
  /** `[{ id, employeeName, employeeId, outstanding }]` — what will be paid. */
  rows = [],
  /** `(id, payload) => Promise` — the single-record disburse call for this module. */
  onDisburse,
  /** From `createPaymentSourceApi` — see `@/utils/paymentSourceApi`. */
  sources,
  companyId,
  noun = 'loan',
  title = 'Disburse Selected',
  /** Called once the run finishes, so the list can refresh. */
  onFinished = null,
}) => {
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  const [date, setDate] = useState(today)
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const [payment, setPayment] = useState({ method: 'BANK' })

  const [running, setRunning] = useState(false)
  const [results, setResults] = useState({})
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!show) return
    setDate(today)
    setReference('')
    setRemarks('')
    setPayment({ method: 'BANK' })
    setResults({})
    setDone(false)
    setRunning(false)
  }, [show, today])

  const total = rows.reduce((sum, row) => sum + (parseFloat(row.outstanding) || 0), 0)
  const isCheque = payment.method === 'CHEQUE'
  const chequeIncomplete = isCheque && !payment.cheque_book_id

  const finished = Object.values(results).filter((r) => r.state !== 'pending').length
  const failures = Object.values(results).filter((r) => r.state === 'failed').length

  const payloadFor = (row) => ({
    // Omitted deliberately: the backend pays the whole outstanding amount when no amount is
    // given, and that is the only sensible reading of a bulk run. Sending one figure for
    // every row would either overpay the small ones or be refused by the large ones.
    disbursement_date: date,
    reference_no: reference,
    remarks,
    payment_method: payment.method,
    erp_bank_account_id: payment.erp_bank_account_id || null,
    erp_cash_account_id: payment.erp_cash_account_id || null,
    erp_cost_center_id: payment.erp_cost_center_id || null,
    ...(isCheque ? {
      cheque_book_id: payment.cheque_book_id || null,
      // Always blank, never the number typed into the form: each employee gets their own
      // cheque, and ERP takes the next free leaf of the chosen book for each one. A shared
      // number would put several people on one cheque.
      cheque_number: '',
      cheque_date: payment.cheque_date || date,
      payee_name: row.employeeName || '',
      is_post_dated: Boolean(payment.is_post_dated),
    } : {}),
  })

  const handleSubmit = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    if (done) {
      onHide()
      return
    }

    setRunning(true)
    setResults(Object.fromEntries(rows.map((row) => [row.id, { state: 'pending' }])))

    for (const row of rows) {
      try {
        const response = await onDisburse(row.id, payloadFor(row))
        setResults((prev) => ({
          ...prev,
          [row.id]: {
            state: 'ok',
            detail: response?.voucher_no ? `Voucher ${response.voucher_no}` : 'Disbursed',
          },
        }))
      } catch (err) {
        setResults((prev) => ({
          ...prev,
          [row.id]: { state: 'failed', detail: err?.message || 'Failed.' },
        }))
      }
    }

    setRunning(false)
    setDone(true)
    if (onFinished) onFinished()
  }

  const submitLabel = done
    ? 'Close'
    : running
      ? `Disbursing ${finished + 1} of ${rows.length}…`
      : `Disburse ${rows.length} ${noun}${rows.length === 1 ? '' : 's'}`

  return (
    <AppModal
      show={show}
      onHide={running ? undefined : onHide}
      title={title}
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={submitLabel}
      submitting={running}
      submitDisabled={running || (!done && (!rows.length || !date || chequeIncomplete))}
    >
      <div className="bg-light p-3 rounded mb-3 fs-13 d-flex flex-wrap gap-4">
        <div>
          <div className="text-muted fs-12">Selected</div>
          <strong>{rows.length} {noun}{rows.length === 1 ? '' : 's'}</strong>
        </div>
        <div>
          <div className="text-muted fs-12">Total to pay out</div>
          <strong className="text-primary">{formatCurrency(total)}</strong>
        </div>
        <div>
          <div className="text-muted fs-12">Vouchers</div>
          <strong>{rows.length}, one per {noun}</strong>
        </div>
      </div>

      {!done && (
        <>
          <Row className="g-3 mb-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-13">Disbursement Date</Form.Label>
                <Form.Control
                  type="date"
                  value={date}
                  disabled={running}
                  onChange={(event) => setDate(event.target.value)}
                />
                <Form.Text muted>Every voucher is posted under this date.</Form.Text>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-13">Reference No.</Form.Label>
                <Form.Control
                  value={reference}
                  disabled={running}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Shared reference for the whole run"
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
            disabled={running}
          />

          <Form.Group className="mt-3 mb-3">
            <Form.Label className="fs-13">Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={remarks}
              disabled={running}
              onChange={(event) => setRemarks(event.target.value)}
            />
          </Form.Group>

          {isCheque && (
            <Alert variant="info" className="fs-12 py-2">
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              One cheque per employee, each on the next free leaf of the chosen book —{' '}
              {rows.length} leaves in all. The payee is the employee&apos;s own name.
            </Alert>
          )}

          {chequeIncomplete && (
            <Alert variant="warning" className="fs-12 py-2 mb-0">
              <IconifyIcon icon="bx:error-circle" className="me-1" />
              Choose a cheque book. The cheque numbers come off its free leaves, so one has to
              be named before any cheque can be written.
            </Alert>
          )}
        </>
      )}

      {(running || done) && (
        <div className="mt-3">
          <ProgressBar
            now={rows.length ? (finished / rows.length) * 100 : 0}
            variant={failures ? 'warning' : 'success'}
            className="mb-2"
            style={{ height: 6 }}
          />
          <div className="table-responsive border rounded" style={{ maxHeight: '15rem' }}>
            <Table className="mb-0 align-middle fs-13">
              <tbody>
                {rows.map((row) => {
                  const result = results[row.id] || { state: 'pending' }
                  const meta = OUTCOME_ICON[result.state]
                  return (
                    <tr key={row.id}>
                      <td style={{ width: '32px' }}>
                        <IconifyIcon icon={meta.icon} className={meta.className} />
                      </td>
                      <td>
                        {row.employeeName || '—'}
                        <span className="text-muted font-monospace ms-2 fs-12">
                          {row.employeeId}
                        </span>
                      </td>
                      <td className="text-end font-monospace">
                        {formatCurrency(row.outstanding)}
                      </td>
                      <td
                        className={result.state === 'failed' ? 'text-danger fs-12' : 'text-muted fs-12'}>
                        {result.detail || (running ? 'Waiting…' : '')}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>
        </div>
      )}

      {done && (
        <Alert variant={failures ? 'warning' : 'success'} className="mt-3 mb-0 fs-12 py-2">
          <IconifyIcon
            icon={failures ? 'solar:danger-triangle-broken' : 'solar:check-circle-broken'}
            className="me-1"
          />
          {rows.length - failures} of {rows.length} disbursed.
          {failures > 0 && (
            <> {failures} failed and {failures === 1 ? 'was' : 'were'} left untouched — the
              reason is on each row. Fix what it names and disburse those again.</>
          )}
        </Alert>
      )}

      {!done && (
        <Alert variant="info" className="mt-3 mb-0 fs-12 py-2">
          <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
          Each {noun} posts its own voucher in <strong>Submitted</strong> status and moves no
          balance until Accounting posts it. Recovery from salary starts as soon as a
          disbursement is recorded.
        </Alert>
      )}
    </AppModal>
  )
}

export default BulkDisburseModal
