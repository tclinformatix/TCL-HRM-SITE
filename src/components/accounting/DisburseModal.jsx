'use client'

import { useEffect, useState } from 'react'
import { Alert, Col, Form, ProgressBar, Row, Table } from 'react-bootstrap'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import { assignLeaves, leafSelectionError } from '@/components/payroll/chequeLeaves'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { todayDhaka } from '@/utils/dhakaDate'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Pay out one or more approved loans or salary advances, and post the accounting voucher for it.
 *
 * Unifies the single-record and batch disbursement flows because both perform the same act:
 * an amount leaves a named account on a named date via `PaymentMethodFields`, and ERP posts one
 * voucher in `Submitted` status (with one cheque leaf per employee when paying by cheque).
 *
 * Pass `subject` + `onConfirm` for a single record, or `rows` + `onDisburseBatch` for a batch.
 */

const OUTCOME_ICON = {
  ok: { icon: 'solar:check-circle-bold', className: 'text-success' },
  failed: { icon: 'solar:close-circle-bold', className: 'text-danger' },
  pending: { icon: 'solar:clock-circle-broken', className: 'text-muted' },
}

/** Why an amount can't be paid, or `null` if it can. */
export const amountError = (raw, outstanding) => {
  const value = String(raw ?? '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return 'Enter an amount with up to 2 decimals.'
  const amount = parseFloat(value)
  if (amount <= 0) return 'Must be more than zero.'
  const limit = Math.max(parseFloat(outstanding) || 0, 0)
  if (amount > limit) return `Only ${formatCurrency(limit)} is left.`
  return null
}

/**
 * Who a row pays, and — when the caller knows it — for which pay period. Two advances of the
 * same employee and the same amount are otherwise indistinguishable in a batch.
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

/** Who the money is for or from, and how much is left. Also heads the settlement receipt form. */
export const SingleSummary = ({ subject, outstanding, amountLabel = 'Still to disburse' }) => (
  <div className="bg-light p-3 rounded mb-3 fs-13">
    <div className="mb-1 d-flex flex-wrap align-items-center gap-1">
      <strong>Employee:</strong>
      <RowLabel row={subject} />
    </div>
    <div>
      <strong>{amountLabel}:</strong>{' '}
      <span className="text-primary fw-bold">{formatCurrency(outstanding)}</span>
    </div>
  </div>
)

const BatchSummary = ({ count, total, noun }) => (
  <div className="bg-light p-3 rounded mb-3 fs-13 d-flex flex-wrap gap-4">
    <div>
      <div className="text-muted fs-12">Selected</div>
      <strong>{count} {noun}{count === 1 ? '' : 's'}</strong>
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
)

const BatchPartialAmountsTable = ({ rows, amounts, onAmountChange, payAmountOf }) => (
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
                  onChange={(event) => onAmountChange(row.id, event.target.value)}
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
)

const BatchResultsPanel = ({ rows, results, running, finished, failures, payAmountOf }) => (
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
                <td className={result.state === 'failed' ? 'text-danger fs-12' : 'text-muted fs-12'}>
                  {result.detail || (running ? 'Waiting…' : '')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </Table>
    </div>
  </div>
)

const resolveSubmitLabel = ({ isBatch, done, running, submitting, rows, noun }) => {
  if (!isBatch) return submitting ? 'Disbursing…' : 'Confirm Disbursement'
  if (done) return 'Close'
  const plural = rows.length === 1 ? '' : 's'
  if (running) return `Disbursing ${rows.length} ${noun}${plural} on one voucher…`
  return `Disburse ${rows.length} ${noun}${plural}`
}

const DisburseModal = ({
  show,
  onHide,
  /** Single-record callback: `(payload) => void | Promise`. */
  onConfirm,
  /** Single-record subject: `{ label?, outstanding, employeeName, employeeId, periodName? }`. */
  subject = {},
  /** Batch rows: `[{ id, employeeName, employeeId, outstanding, periodName? }]`. */
  rows: rowsProp = undefined,
  /** Batch callback: `(items, batchPayload) => Promise`. */
  onDisburseBatch = undefined,
  /** Called once a batch run finishes, so the caller can clear selection and refresh. */
  onFinished = null,
  noun = 'loan',
  submitting = false,
  /** From `createPaymentSourceApi` — see `@/utils/paymentSourceApi`. */
  sources,
  companyId,
  title = 'Disburse',
  /** Payment method preselected each time the modal opens. */
  defaultMethod = 'BANK',
  /** Defaults to `true` in single mode and `false` in batch mode. */
  allowPartial = undefined,
  /** Choose which cheque page is used. Needs `sources.chequeLeaves` to be routed. */
  chooseChequePage = false,
  /** When salary recovery starts, for the note under the form. */
  recoveryNote = 'Recovery from salary starts as soon as the disbursement is recorded',
}) => {
  const isBatch = Array.isArray(rowsProp) || typeof onDisburseBatch === 'function'
  const effectiveAllowPartial = allowPartial ?? !isBatch

  const [singleAmount, setSingleAmount] = useState('')
  const [date, setDate] = useState('')
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const initialPayment = () => ({
    method: defaultMethod,
    ...(isBatch && chooseChequePage ? { cheque_mode: 'PER_EMPLOYEE' } : {}),
  })
  const [payment, setPayment] = useState(initialPayment)

  // Batch-only state: `rows` snapshots `rowsProp` on open so clearing the caller's selection
  // after completion doesn't empty the results table while the user is reading it.
  const [rows, setRows] = useState([])
  const [amounts, setAmounts] = useState({})
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState({})
  const [done, setDone] = useState(false)

  const outstandingRaw = subject?.outstanding ?? 0
  const outstanding = Math.max(parseFloat(outstandingRaw) || 0, 0)

  useEffect(() => {
    if (!show) return
    setDate(todayDhaka())
    setReference('')
    setRemarks('')
    setPayment({
      method: defaultMethod,
      ...(isBatch && chooseChequePage ? { cheque_mode: 'PER_EMPLOYEE' } : {}),
    })
    setRunning(false)
    setResults({})
    setDone(false)

    if (isBatch) {
      const initialRows = rowsProp || []
      setRows(initialRows)
      setAmounts(Object.fromEntries(initialRows.map((row) => [row.id, String(row.outstanding ?? '')])))
      setSingleAmount('')
    } else {
      setRows([])
      setAmounts({})
      setSingleAmount(outstanding > 0 ? String(outstandingRaw) : '')
    }
    // Snapshot `rowsProp` only when opening; see `rows` comment above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, isBatch, outstanding, outstandingRaw, defaultMethod])

  const isCheque = payment.method === 'CHEQUE'
  const chequeIncomplete = isCheque && !payment.cheque_book_id
  const busy = isBatch ? running : submitting
  const pageMissing = !isBatch && chooseChequePage && isCheque && !payment.cheque_leaf_id
  const choosingPages = isBatch && chooseChequePage && isCheque && Boolean(payment.cheque_book_id)
  const pageProblem = choosingPages
    ? leafSelectionError(payment.cheque_leaf_ids, rows.length)
    : null
  const pageLabels = payment.cheque_leaf_labels || {}
  const rowPages = choosingPages
    ? assignLeaves(
        rows,
        payment.cheque_leaf_ids,
        Object.keys(pageLabels)
          .sort((a, b) =>
            String(pageLabels[a]).localeCompare(String(pageLabels[b]), undefined, { numeric: true }),
          )
          .map((id) => ({ id })),
      )
    : {}

  // Single-mode derived state
  const singleAmountErr = !isBatch && effectiveAllowPartial ? amountError(singleAmount, outstanding) : null
  const showSingleAmountErr = Boolean(singleAmountErr && (singleAmount !== '' || outstanding > 0))

  // Batch-mode derived state
  const payAmountOf = (row) => parseFloat(effectiveAllowPartial ? amounts[row.id] : row.outstanding) || 0
  const batchTotal = rows.reduce((sum, row) => sum + payAmountOf(row), 0)
  const batchAmountsInvalid = isBatch
    && effectiveAllowPartial
    && rows.some((row) => amountError(amounts[row.id], row.outstanding))
  const finished = Object.values(results).filter((r) => r.state !== 'pending').length
  const failures = Object.values(results).filter((r) => r.state === 'failed').length

  const buildBasePayload = () => ({
    disbursement_date: date,
    reference_no: reference,
    remarks,
    payment_method: payment.method,
    erp_bank_account_id: payment.erp_bank_account_id || null,
    erp_cash_account_id: payment.erp_cash_account_id || null,
    erp_cost_center_id: payment.erp_cost_center_id || null,
  })

  const buildBatchItemsPayload = () => rows.map((row) => ({
    id: row.id,
    ...(effectiveAllowPartial ? { disbursed_amount: amounts[row.id] } : {}),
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

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault()

    if (!isBatch) {
      const amount = effectiveAllowPartial ? singleAmount : String(outstandingRaw)
      onConfirm?.({
        disbursed_amount: amount || undefined,
        ...buildBasePayload(),
        ...(isCheque ? {
          cheque: {
            cheque_book_id: payment.cheque_book_id || null,
            ...(chooseChequePage ? {
              cheque_leaf_id: payment.cheque_leaf_id,
              cheque_number: pageLabels[payment.cheque_leaf_id] || '',
            } : { cheque_number: payment.cheque_number || '' }),
            cheque_date: payment.cheque_date || date,
            payee_name: payment.payee_name || subject?.employeeName || '',
            is_post_dated: Boolean(payment.is_post_dated),
          },
        } : {}),
      })
      return
    }

    if (done) {
      onHide?.()
      return
    }

    setRunning(true)
    setResults(Object.fromEntries(rows.map((row) => [row.id, { state: 'pending' }])))

    const batchPayload = {
      ...buildBasePayload(),
      ...(isCheque ? {
        cheque: {
          cheque_book_id: payment.cheque_book_id || null,
          is_post_dated: Boolean(payment.is_post_dated),
        },
      } : {}),
    }

    try {
      const response = await onDisburseBatch(buildBatchItemsPayload(), batchPayload)
      const voucher = response?.voucher_no ? `Voucher ${response.voucher_no}` : 'Disbursed'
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
      const detail = err?.message || 'Failed.'
      setResults(Object.fromEntries(rows.map((row) => [row.id, { state: 'failed', detail }])))
    }

    setRunning(false)
    setDone(true)
    if (onFinished) onFinished()
  }

  const submitDisabled = isBatch
    ? running || (!done && (!rows.length || !date || chequeIncomplete || Boolean(pageProblem) || batchAmountsInvalid))
    : submitting || !date || chequeIncomplete || pageMissing || outstanding <= 0 || Boolean(singleAmountErr)

  return (
    <AppModal
      show={show}
      onHide={running ? undefined : onHide}
      title={title}
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={resolveSubmitLabel({ isBatch, done, running, submitting, rows, noun })}
      submitting={busy}
      submitDisabled={submitDisabled}
    >
      {isBatch
        ? <BatchSummary count={rows.length} total={batchTotal} noun={noun} />
        : <SingleSummary subject={subject} outstanding={outstanding} />}

      {!done && (
        <>
          {isBatch && effectiveAllowPartial && !running && (
            <BatchPartialAmountsTable
              rows={rows}
              amounts={amounts}
              payAmountOf={payAmountOf}
              onAmountChange={(rowId, value) =>
                setAmounts((current) => ({ ...current, [rowId]: value }))
              }
            />
          )}

          <Row className="g-3 mb-3">
            {!isBatch && (
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fs-13">Amount</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={singleAmount}
                    disabled={busy || !effectiveAllowPartial}
                    onChange={(e) => setSingleAmount(e.target.value)}
                    isInvalid={showSingleAmountErr}
                    placeholder={String(outstanding)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {singleAmountErr}
                  </Form.Control.Feedback>
                  {effectiveAllowPartial && (
                    <Form.Text muted>Lower it to pay part now and the rest later.</Form.Text>
                  )}
                </Form.Group>
              </Col>
            )}
            <Col md={isBatch ? 6 : 4}>
              <Form.Group>
                <Form.Label className="fs-13">Disbursement Date</Form.Label>
                <UniversalDatePicker
                  name="disbursement_date"
                  value={date}
                  disabled={busy}
                  onChange={(e) => setDate(e.target.value)}
                />
                <Form.Text muted>
                  {isBatch ? 'The voucher is posted under this date.' : 'The date the voucher is posted under.'}
                </Form.Text>
              </Form.Group>
            </Col>
            <Col md={isBatch ? 6 : 4}>
              <Form.Group>
                <Form.Label className="fs-13">Reference No.</Form.Label>
                <Form.Control
                  value={reference}
                  disabled={busy}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder={isBatch ? 'Shared reference for the whole run' : 'Your own reference'}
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
            leafCount={chooseChequePage ? (isBatch ? rows.length : 1) : null}
            disabled={busy}
            showPayeeName={!isBatch}
            showChequeNumber={chooseChequePage ? false : !isBatch}
          />

          <Form.Group className="mt-3 mb-3">
            <Form.Label className="fs-13">Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={remarks}
              disabled={busy}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Form.Group>

          {isBatch && isCheque && (
            <Alert variant="info" className="fs-12 py-2">
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              {chooseChequePage
                ? `One cheque per ${noun}, each on its own page — ${rows.length} in all.`
                : `One cheque per employee, each on the next free leaf of the chosen book — ${rows.length} leaves in all.`}{' '}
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
            <Alert variant="warning" className={`fs-12 py-2 ${isBatch ? 'mb-0' : 'mb-2'}`}>
              <IconifyIcon icon="bx:error-circle" className="me-1" />
              Choose a cheque book. The cheque {isBatch ? 'numbers come off its free leaves' : 'number comes off its next free leaf'}, so one has to
              be named before {isBatch ? 'any cheque' : 'a cheque'} can be written.
            </Alert>
          )}
        </>
      )}

      {isBatch && (running || done) && (
        <BatchResultsPanel
          rows={rows}
          results={results}
          running={running}
          finished={finished}
          failures={failures}
          payAmountOf={payAmountOf}
        />
      )}

      {isBatch && done && (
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
        <Alert variant="info" className={`${isBatch ? 'mt-3 ' : ''}mb-0 fs-12 py-2`}>
          <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
          {isBatch ? (
            <>
              The batch posts one voucher in <strong>Submitted</strong> status, which moves no
              balance until Accounting posts it. {recoveryNote}
            </>
          ) : (
            <>
              This posts the accounting voucher first and records the disbursement only if it
              succeeds. The voucher is created in <strong>Submitted</strong> status and moves no
              balance until Accounting posts it. {recoveryNote} — if the ledger refuses, nothing is
              changed and the reason is shown.
            </>
          )}
        </Alert>
      )}
    </AppModal>
  )
}

export default DisburseModal
