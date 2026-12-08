'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Col, Form, ProgressBar, Row, Table } from 'react-bootstrap'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import { assignLeaves, leafSelectionError } from '@/components/payroll/chequeLeaves'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Pay out several approved loans or advances on **one** voucher.
 *
 * Shared by the loan and advance list pages, because paying out twenty loans is paying out one
 * loan twenty times: same method, same account, same date. The method form is
 * `PaymentMethodFields` — the same component the single-record modal and the payroll batch
 * modal use, so the cheque drawn here comes off the same book by the same rules.
 *
 * **One request, one voucher.** This used to send a request per row and take a voucher back
 * for each — twenty loans, twenty vouchers, all of them landing in the same approval queue
 * for one act of paying people, and a company doing this at any scale ended up with thousands
 * of them. The batch endpoint posts a single entry carrying an employee-tagged debit line
 * each, so the subsidiary ledger is exactly as detailed as it was; only the funding side
 * merges, and it merges per account and cost center so a mixed batch still credits each
 * account correctly. Cheque runs still take one leaf per employee, because a cheque is made
 * out to a person.
 *
 * **All or nothing, and that is not a regression.** A voucher is one entry: it is written or
 * it is not, so a refusal now rolls the whole batch back rather than leaving nine paid and one
 * not. That is a better answer than the old one — under the row-by-row loop a failure halfway
 * through left real money paid out against vouchers nobody had reviewed, and only this modal's
 * own table said whose.
 */

const OUTCOME_ICON = {
  ok: { icon: 'solar:check-circle-bold', className: 'text-success' },
  failed: { icon: 'solar:close-circle-bold', className: 'text-danger' },
  pending: { icon: 'solar:clock-circle-broken', className: 'text-muted' },
}

/** Why an amount can't be paid, or `null` if it can. */
const amountError = (raw, outstanding) => {
  const value = String(raw ?? '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return 'Enter an amount with up to 2 decimals.'
  const amount = parseFloat(value)
  if (amount <= 0) return 'Must be more than zero.'
  if (amount > parseFloat(outstanding)) return `Only ${formatCurrency(outstanding)} is left.`
  return null
}

/**
 * Who a row pays, and — when the caller knows it — for which pay period. Two advances of the
 * same employee and the same amount are otherwise indistinguishable in the batch.
 */
export const RowLabel = ({ row }) => (
  <div className="d-flex flex-wrap align-items-center gap-1">
    <span>{row.employeeName || '—'}</span>
    {row.employeeId && (
      <span className="text-muted font-monospace fs-12">{row.employeeId}</span>
    )}
    {row.periodName && (
      <span
        className="badge bg-light text-dark border fw-normal fs-11"
        title="Pay period this is recovered from"
        data-testid="row-period">
        <IconifyIcon icon="solar:calendar-linear" className="me-1" />
        {row.periodName}
      </span>
    )}
  </div>
)

const BulkDisburseModal = ({
  show,
  onHide,
  /** `[{ id, employeeName, employeeId, outstanding, periodName? }]` — what will be paid. */
  rows: rowsProp = [],
  /** `(items, payload) => Promise` — the batch disburse call for this module. */
  onDisburseBatch,
  /** From `createPaymentSourceApi` — see `@/utils/paymentSourceApi`. */
  sources,
  companyId,
  noun = 'loan',
  title = 'Disburse Selected',
  /** Called once the run finishes, so the list can refresh. */
  onFinished = null,
  /** Payment method preselected each time the modal opens. */
  defaultMethod = 'BANK',
  /** Choose the cheque pages, one per row. Needs `sources.chequeLeaves` to be routed. */
  chooseChequePage = false,
  /** Lets each row be paid less than its outstanding amount. */
  allowPartial = false,
  /** When salary recovery starts, for the note under the form. */
  recoveryNote = 'Recovery from salary starts as soon as a disbursement is recorded.',
}) => {
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  const [date, setDate] = useState(today)
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')
  // One cheque per person here, so choosing pages is always the per-employee kind.
  const initialPayment = () => ({
    method: defaultMethod,
    ...(chooseChequePage ? { cheque_mode: 'PER_EMPLOYEE' } : {}),
  })
  const [payment, setPayment] = useState(initialPayment)
  const [amounts, setAmounts] = useState({})
  // The rows as they were when the modal opened. The caller clears its selection once the
  // run finishes, and reading `rowsProp` live would then empty the results table and
  // report "0 of 0 disbursed" over a batch that was actually paid.
  const [rows, setRows] = useState([])

  const [running, setRunning] = useState(false)
  const [results, setResults] = useState({})
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!show) return
    setDate(today)
    setReference('')
    setRemarks('')
    setPayment(initialPayment())
    setRows(rowsProp)
    setAmounts(Object.fromEntries(rowsProp.map((row) => [row.id, String(row.outstanding ?? '')])))
    setResults({})
    setDone(false)
    setRunning(false)
    // Only on opening: see `rows` above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, today, defaultMethod])

  const payAmountOf = (row) => parseFloat(allowPartial ? amounts[row.id] : row.outstanding) || 0
  const total = rows.reduce((sum, row) => sum + payAmountOf(row), 0)
  const amountsInvalid = allowPartial
    && rows.some((row) => amountError(amounts[row.id], row.outstanding))
  const isCheque = payment.method === 'CHEQUE'
  const chequeIncomplete = isCheque && !payment.cheque_book_id
  const choosingPages = chooseChequePage && isCheque && Boolean(payment.cheque_book_id)
  const pageProblem = choosingPages
    ? leafSelectionError(payment.cheque_leaf_ids, rows.length) : null
  const pageLabels = payment.cheque_leaf_labels || {}
  // `{ [rowId]: pageId }`, lowest page to the first row.
  const rowPages = choosingPages
    ? assignLeaves(rows, payment.cheque_leaf_ids, Object.keys(pageLabels)
      .sort((a, b) => String(pageLabels[a]).localeCompare(
        String(pageLabels[b]), undefined, { numeric: true }))
      .map((id) => ({ id })))
    : {}

  const finished = Object.values(results).filter((r) => r.state !== 'pending').length
  const failures = Object.values(results).filter((r) => r.state === 'failed').length

  // Batch-wide: the method, the account, the date and the cheque book everything falls back
  // to. Per-row overrides exist in the API but this modal deliberately offers none — a bulk
  // run is one decision applied to many people, and a form that let each row differ would
  // just be the single-record modal repeated.
  const batchPayload = () => ({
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
        is_post_dated: Boolean(payment.is_post_dated),
      },
    } : {}),
  })

  const itemsPayload = () => rows.map((row) => ({
    id: row.id,
    // Without allowPartial no amount is sent, and the backend pays the whole outstanding
    // amount. One figure for every row would either overpay the small ones or be refused by
    // the large ones, so a partial amount is always per row.
    ...(allowPartial ? { disbursed_amount: amounts[row.id] } : {}),
    ...(isCheque ? {
      cheque: {
        // Never the number typed into the form: a shared number would put several people on
        // one cheque. Each row gets its own chosen page, or ERP's next free leaf.
        cheque_number: pageLabels[rowPages[row.id]] || '',
        ...(rowPages[row.id] ? { cheque_leaf_id: rowPages[row.id] } : {}),
        cheque_date: payment.cheque_date || date,
        payee_name: row.employeeName || '',
      },
    } : {}),
  }))

  const handleSubmit = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    if (done) {
      onHide()
      return
    }

    setRunning(true)
    setResults(Object.fromEntries(rows.map((row) => [row.id, { state: 'pending' }])))

    try {
      const response = await onDisburseBatch(itemsPayload(), batchPayload())
      const voucher = response?.voucher_no ? `Voucher ${response.voucher_no}` : 'Disbursed'
      // ERP reports each member's fate — it drops any already covered by a voucher that still
      // stands — so the table says what actually happened to each row rather than assuming.
      const byId = Object.fromEntries(
        (response?.items || []).map((item) => [String(item.id), item]),
      )
      setResults(Object.fromEntries(rows.map((row) => {
        const item = byId[String(row.id)]
        if (item && item.outcome && item.outcome !== 'POSTED') {
          return [row.id, { state: 'failed', detail: item.detail || 'Skipped.' }]
        }
        return [row.id, { state: 'ok', detail: voucher }]
      })))
    } catch (err) {
      // The voucher is one entry, so a refusal means nothing was paid out at all: every row
      // failed, and they all failed for the same reason.
      const detail = err?.message || 'Failed.'
      setResults(Object.fromEntries(rows.map((row) => [row.id, { state: 'failed', detail }])))
    }

    setRunning(false)
    setDone(true)
    if (onFinished) onFinished()
  }

  const submitLabel = done
    ? 'Close'
    : running
      ? `Disbursing ${rows.length} ${noun}${rows.length === 1 ? '' : 's'} on one voucher…`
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
      submitDisabled={running || (!done && (!rows.length || !date || chequeIncomplete || pageProblem || amountsInvalid))}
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
          <strong>1 for this batch</strong>
        </div>
      </div>

      {!done && (
        <>
          {allowPartial && !running && (
            <div className="table-responsive border rounded mb-3" style={{ maxHeight: '15rem' }}>
              <Table className="mb-0 align-middle fs-13">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th className="text-end">Left to disburse</th>
                    <th style={{ width: '11rem' }}>Pay now</th>
                    <th className="text-end">Left after</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const error = amountError(amounts[row.id], row.outstanding)
                    return (
                      <tr key={row.id}>
                        <td>
                          <RowLabel row={row} />
                        </td>
                        <td className="text-end font-monospace">
                          {formatCurrency(row.outstanding)}
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            step="0.01"
                            size="sm"
                            value={amounts[row.id] ?? ''}
                            isInvalid={Boolean(error)}
                            onChange={(event) => setAmounts((current) => ({
                              ...current, [row.id]: event.target.value,
                            }))}
                          />
                          <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
                        </td>
                        <td className="text-end font-monospace">
                          {formatCurrency(Math.max(parseFloat(row.outstanding) - payAmountOf(row), 0))}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </Table>
            </div>
          )}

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
                <Form.Text muted>The voucher is posted under this date.</Form.Text>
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
            leafCount={chooseChequePage ? rows.length : null}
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
              {chooseChequePage
                ? `One cheque per ${noun}, each on its own page — ${rows.length} in all.`
                : `One cheque per employee, each on the next free leaf of the chosen book — ${
                  rows.length} leaves in all.`}{' '}
              The payee is the employee&apos;s own name.
            </Alert>
          )}

          {choosingPages && !pageProblem && (
            <div className="table-responsive border rounded mb-3" style={{ maxHeight: '15rem' }}>
              <Table className="mb-0 align-middle fs-13">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th className="text-end">Cheque page</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td><RowLabel row={row} /></td>
                      <td className="text-end font-monospace">
                        {pageLabels[rowPages[row.id]] || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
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
                        <RowLabel row={row} />
                      </td>
                      <td className="text-end font-monospace">
                        {formatCurrency(payAmountOf(row))}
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
          The batch posts one voucher in <strong>Submitted</strong> status, which moves no
          balance until Accounting posts it. {recoveryNote}
        </Alert>
      )}
    </AppModal>
  )
}

export default BulkDisburseModal
