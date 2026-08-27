'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'
import { methodLabel, payrollPaymentSources } from '@/utils/paymentSourceApi'

/**
 * Disburse a payroll run, or part of one.
 *
 * Replaces `MarkPaidModal` (a checkbox list) and `DisbursementConfirmModal` (an "are you
 * sure"). Between them they asked one question — *who* — and assumed the rest: an employee
 * with bank details was paid by bank, out of whichever account ERP's payroll config named,
 * and that was the whole of the decision. There was no way to pay a site in cash, no way to
 * write a cheque, and no way to see what the batch added up to before confirming it.
 *
 * Four steps, in the order the decisions actually get made:
 *
 *   1. **Employees** — who is being paid, filtered by location, because that is how a batch
 *      is usually decided ("pay Head Office today, the sites on Thursday").
 *   2. **Payment** — the method and the account behind it, via the same
 *      `PaymentMethodFields` the loan and advance modals use.
 *   3. **Exceptions** — the few people paid differently from the rest. Optional, and skipped
 *      entirely unless asked for: most batches have none, and a step that is usually empty
 *      trains people to click past it.
 *   4. **Review** — totals by method and by location, then confirm.
 *
 * **Why a review step at all.** This posts a voucher and moves real money, and once the
 * records are marked paid the only way back is a full reversal. The totals shown here are
 * computed from the same selection that is submitted, so what is confirmed is what happens.
 */

const STEPS = [
  { key: 'employees', label: 'Employees', icon: 'solar:users-group-rounded-broken' },
  { key: 'payment', label: 'Payment', icon: 'solar:card-send-broken' },
  { key: 'exceptions', label: 'Exceptions', icon: 'solar:user-hand-up-broken' },
  { key: 'review', label: 'Review', icon: 'solar:clipboard-check-broken' },
]

const sum = (rows) => rows.reduce((total, row) => total + (parseFloat(row.net_salary) || 0), 0)

const PayrollDisbursementModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  /** `[{ id, employee_full_name, is_paid, net_salary, location_id, location_name }]`. */
  employees = [],
  companyId,
  /** From the company's Payroll Disbursement Settings; shapes what the modal opens on. */
  settings = null,
  /** Advices raised for this run, so a batch can be tied to the letter it was paid against. */
  advices = [],
}) => {
  const [stepIndex, setStepIndex] = useState(0)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [search, setSearch] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0])
  const [payment, setPayment] = useState({ method: 'BANK', cheque_mode: 'CONSOLIDATED' })
  const [overrides, setOverrides] = useState({})
  const [adviceRef, setAdviceRef] = useState('')
  const [adviceId, setAdviceId] = useState('')

  const unpaid = useMemo(() => employees.filter((e) => !e.is_paid), [employees])

  // Only advices still awaiting payment. A disbursed one has already been settled and a
  // cancelled one was withdrawn — offering either invites paying the same letter twice.
  const payableAdvices = useMemo(
    () => (advices || []).filter((advice) => ['DRAFT', 'ISSUED'].includes(advice.status)),
    [advices])

  const allowOverride = settings?.allow_method_override !== false

  // Only the steps this batch actually has decisions for. Exceptions disappears when the
  // company has turned overrides off — offering a step that cannot do anything is worse
  // than not offering it.
  const steps = useMemo(
    () => STEPS.filter((step) => step.key !== 'exceptions' || allowOverride),
    [allowOverride],
  )
  const step = steps[stepIndex] || steps[0]

  useEffect(() => {
    if (!show) return
    setStepIndex(0)
    setSearch('')
    setLocationFilter('')
    setOverrides({})
    setAdviceRef('')
    setAdviceId('')
    setPaymentDate(new Date().toISOString().split('T')[0])
    // Everyone not yet paid, which is the batch nine times in ten.
    setSelectedIds(new Set(unpaid.map((e) => e.id)))
    // PER_EMPLOYEE is a real setting meaning "no batch-wide method — use each employee's
    // own". It is not a method the picker can show, so the modal opens on BANK and says so
    // in the hint; leaving the batch method unset is what actually sends PER_EMPLOYEE.
    const configured = settings?.default_payment_method
    setPayment({
      method: (configured && configured !== 'PER_EMPLOYEE') ? configured : 'BANK',
      erp_bank_account_id: settings?.default_erp_bank_account_id || '',
      erp_cash_account_id: settings?.default_cash_account_id || '',
      cheque_mode: 'CONSOLIDATED',
    })
  }, [show, unpaid, settings])

  const locations = useMemo(() => {
    const seen = new Map()
    employees.forEach((e) => {
      if (!seen.has(e.location_name)) seen.set(e.location_name, 0)
      seen.set(e.location_name, seen.get(e.location_name) + 1)
    })
    return Array.from(seen.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [employees])

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return employees.filter((e) => {
      if (locationFilter && e.location_name !== locationFilter) return false
      if (!needle) return true
      return String(e.employee_full_name).toLowerCase().includes(needle)
        || String(e.id).toLowerCase().includes(needle)
    })
  }, [employees, search, locationFilter])

  const selected = useMemo(
    () => unpaid.filter((e) => selectedIds.has(e.id)), [unpaid, selectedIds])
  const selectedTotal = useMemo(() => sum(selected), [selected])

  const toggle = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleVisible = useCallback((checked) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      visible.filter((e) => !e.is_paid).forEach((e) => {
        if (checked) next.add(e.id)
        else next.delete(e.id)
      })
      return next
    })
  }, [visible])

  const setOverride = useCallback((employeeId, patch) => {
    setOverrides((prev) => {
      const next = { ...prev }
      const merged = { ...(next[employeeId] || {}), ...patch }
      // An override that says nothing is not an override. Dropping it keeps the payload
      // honest and keeps the backend from refusing a batch for a row nobody meant to add.
      if (!merged.method && !merged.erp_bank_account_id && !merged.erp_cash_account_id) {
        delete next[employeeId]
      } else {
        next[employeeId] = merged
      }
      return next
    })
  }, [])

  const methodOf = useCallback(
    (employee) => overrides[employee.id]?.method
      || payment.method
      || employee.payment_method
      || 'BANK',
    [overrides, payment.method],
  )

  const byMethod = useMemo(() => {
    const groups = new Map()
    selected.forEach((employee) => {
      const key = methodOf(employee)
      const group = groups.get(key) || { count: 0, total: 0 }
      group.count += 1
      group.total += parseFloat(employee.net_salary) || 0
      groups.set(key, group)
    })
    return Array.from(groups.entries())
  }, [selected, methodOf])

  const byLocation = useMemo(() => {
    const groups = new Map()
    selected.forEach((employee) => {
      const key = employee.location_name || 'Unassigned'
      const group = groups.get(key) || { count: 0, total: 0 }
      group.count += 1
      group.total += parseFloat(employee.net_salary) || 0
      groups.set(key, group)
    })
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [selected])

  const needsChequeBook = byMethod.some(([m]) => m === 'CHEQUE') && !payment.cheque_book_id

  const blockingReason = useMemo(() => {
    if (selected.length === 0) return 'Select at least one employee to disburse.'
    if (!paymentDate) return 'Choose the payment date.'
    if (needsChequeBook) {
      return 'This batch pays someone by cheque, so a cheque book is needed — the cheque '
        + 'number comes off its next free leaf.'
    }
    return null
  }, [selected.length, paymentDate, needsChequeBook])

  const isLastStep = stepIndex === steps.length - 1

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (!isLastStep) {
      setStepIndex((i) => Math.min(i + 1, steps.length - 1))
      return
    }
    if (blockingReason) return

    const isCheque = byMethod.some(([m]) => m === 'CHEQUE')
    onSubmit({
      employee_ids: selected.map((e) => e.id),
      payment_date: paymentDate,
      disbursement: {
        method: payment.method,
        erp_bank_account_id: payment.erp_bank_account_id || null,
        erp_cash_account_id: payment.erp_cash_account_id || null,
        // Both: the id links the advice so paying it marks it Disbursed, the reference
        // goes on the voucher narration and is the only thing available when the letter
        // was written outside the system.
        bank_advice_id: adviceId || null,
        bank_advice_ref: adviceRef || '',
        ...(isCheque ? {
          cheque: {
            mode: payment.cheque_mode || 'CONSOLIDATED',
            cheque_book_id: payment.cheque_book_id || null,
            cheque_date: payment.cheque_date || paymentDate,
            payee_name: payment.cheque_mode === 'PER_EMPLOYEE' ? '' : (payment.payee_name || ''),
            is_post_dated: Boolean(payment.is_post_dated),
            erp_cost_center_id: payment.erp_cost_center_id || null,
          },
        } : {}),
        overrides: Object.entries(overrides).map(([employee_id, o]) => ({
          employee_id, ...o,
        })),
      },
    })
  }

  const submitLabel = submitting
    ? 'Disbursing…'
    : (isLastStep ? `Disburse ${formatCurrency(selectedTotal)}` : 'Continue')

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Disburse Payroll"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={submitLabel}
      submitVariant="success"
      submitting={submitting}
      submitDisabled={submitting || (isLastStep && Boolean(blockingReason))
        || (step.key === 'employees' && selected.length === 0)}
    >
      {/* ── Step rail ─────────────────────────────────────────────────────── */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3 pb-3 border-bottom">
        {steps.map((s, index) => (
          <button
            key={s.key}
            type="button"
            // Backwards only. Stepping forward past a decision leaves it on a default the
            // user never looked at, which for "which account does this leave from" is not a
            // default anyone should get by accident.
            onClick={() => index < stepIndex && setStepIndex(index)}
            disabled={index > stepIndex}
            className={`btn btn-sm d-flex align-items-center gap-1 ${
              index === stepIndex ? 'btn-primary'
                : index < stepIndex ? 'btn-soft-primary' : 'btn-light text-muted'}`}>
            <IconifyIcon icon={s.icon} />
            <span className="fs-12">{s.label}</span>
          </button>
        ))}
        <span className="ms-auto fs-12 text-muted">
          <strong className="text-body">{selected.length}</strong> selected ·{' '}
          <strong className="text-body font-monospace">{formatCurrency(selectedTotal)}</strong>
        </span>
      </div>

      {/* ── 1. Employees ──────────────────────────────────────────────────── */}
      {step.key === 'employees' && (
        <>
          <Row className="g-2 mb-2">
            <Col md={7}>
              <Form.Control
                size="sm"
                placeholder="Search by name or employee ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Col>
            <Col md={5}>
              <Form.Select
                size="sm"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}>
                <option value="">All locations</option>
                {locations.map(([name, count]) => (
                  <option key={name} value={name}>{name} ({count})</option>
                ))}
              </Form.Select>
            </Col>
          </Row>

          <div className="d-flex align-items-center justify-content-between mb-2 px-2 py-2 bg-light rounded fs-12">
            <Form.Check
              type="checkbox"
              id="select-all-disburse"
              label={locationFilter ? `Select all unpaid in ${locationFilter}` : 'Select all unpaid'}
              checked={visible.filter((e) => !e.is_paid).length > 0
                && visible.filter((e) => !e.is_paid).every((e) => selectedIds.has(e.id))}
              onChange={(e) => toggleVisible(e.target.checked)}
            />
            <span className="text-muted">
              {visible.length} shown · {unpaid.length} unpaid of {employees.length}
            </span>
          </div>

          <div className="border rounded overflow-auto" style={{ maxHeight: 320 }}>
            <Table hover size="sm" className="mb-0 fs-13 align-middle">
              <tbody>
                {visible.length === 0 && (
                  <tr>
                    <td className="text-center text-muted py-4">
                      No employees match this filter.
                    </td>
                  </tr>
                )}
                {visible.map((employee) => (
                  <tr key={employee.id}>
                    <td style={{ width: 36 }}>
                      <Form.Check
                        type="checkbox"
                        checked={selectedIds.has(employee.id)}
                        onChange={() => toggle(employee.id)}
                        disabled={employee.is_paid}
                      />
                    </td>
                    <td>
                      <span className="font-monospace fw-semibold">{employee.id}</span>
                      <span className="text-muted ms-2">{employee.employee_full_name}</span>
                    </td>
                    <td className="text-muted">{employee.location_name}</td>
                    <td className="text-end font-monospace">
                      {formatCurrency(employee.net_salary)}
                    </td>
                    <td className="text-end" style={{ width: 90 }}>
                      {employee.is_paid && (
                        <Badge bg="success-subtle" className="text-success fs-10">
                          {employee.payment_method
                            ? `Paid · ${methodLabel(employee.payment_method)}`
                            : 'Paid'}
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}

      {/* ── 2. Payment ────────────────────────────────────────────────────── */}
      {step.key === 'payment' && (
        <>
          <Row className="g-3 mb-3">
            <Col md={6}>
              <Form.Label className="fs-13">Payment Date</Form.Label>
              <Form.Control
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
              <Form.Text muted>The date the disbursement voucher is posted under.</Form.Text>
            </Col>
            <Col md={6}>
              {payableAdvices.length > 0 ? (
                <>
                  <UniversalSearchableDropdown
                    label="Bank Advice" name="bank_advice_id"
                    value={adviceId}
                    options={payableAdvices.map((advice) => ({
                      value: String(advice.id),
                      label: `${advice.reference_no} — ${(advice.location_names || []).join(', ') || 'selected employees'}`,
                    }))}
                    onChange={(e) => {
                      setAdviceId(e.target.value)
                      const chosen = payableAdvices.find(
                        (advice) => String(advice.id) === e.target.value)
                      setAdviceRef(chosen?.reference_no || '')
                    }}
                    showIcon={false}
                    placeholder="Optional — the letter this batch pays"
                  />
                  <Form.Text muted>
                    Paying against an advice marks it disbursed, so the letter and the
                    payment batch can be shown against each other afterwards.
                  </Form.Text>
                </>
              ) : (
                <>
                  <Form.Label className="fs-13">Bank Advice Reference</Form.Label>
                  <Form.Control
                    value={adviceRef}
                    onChange={(e) => setAdviceRef(e.target.value)}
                    placeholder="Optional — appears on the voucher narration"
                  />
                  <Form.Text muted>
                    No advice has been raised for this run. Generate one from the run page
                    to have it tracked here.
                  </Form.Text>
                </>
              )}
            </Col>
          </Row>

          <PaymentMethodFields
            value={payment}
            onChange={setPayment}
            companyId={companyId}
            sources={payrollPaymentSources}
            showChequeMode
            defaultDate={paymentDate}
            disabled={submitting || !allowOverride}
            methodHint={allowOverride
              ? 'Applies to everyone in this batch unless overridden on the next step.'
              : 'This company requires payroll to be disbursed by the configured method.'}
          />

          {!allowOverride && (
            <Alert variant="secondary" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="solar:lock-keyhole-broken" className="me-1" />
              Method and account are fixed in Payroll Disbursement Settings for this company.
            </Alert>
          )}
        </>
      )}

      {/* ── 3. Exceptions ─────────────────────────────────────────────────── */}
      {step.key === 'exceptions' && (
        <>
          <p className="text-muted fs-13">
            Anyone paid differently from the rest of the batch. Leave blank for everybody
            paid the normal way — which is most batches, so this step is usually a pass.
          </p>
          <div className="border rounded overflow-auto" style={{ maxHeight: 340 }}>
            <Table size="sm" className="mb-0 fs-13 align-middle">
              <thead className="table-light">
                <tr>
                  <th>Employee</th>
                  <th style={{ width: 160 }}>Method</th>
                  <th className="text-end" style={{ width: 120 }}>Net</th>
                </tr>
              </thead>
              <tbody>
                {selected.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <span className="font-monospace fw-semibold">{employee.id}</span>
                      <span className="text-muted ms-2">{employee.employee_full_name}</span>
                      <div className="text-muted fs-11">{employee.location_name}</div>
                    </td>
                    <td>
                      <Form.Select
                        size="sm"
                        value={overrides[employee.id]?.method || ''}
                        onChange={(e) => setOverride(employee.id, { method: e.target.value })}>
                        <option value="">
                          Same as batch ({methodLabel(payment.method)})
                        </option>
                        <option value="BANK">Bank Transfer</option>
                        <option value="CASH">Cash</option>
                        <option value="CHEQUE">Cheque</option>
                      </Form.Select>
                    </td>
                    <td className="text-end font-monospace">
                      {formatCurrency(employee.net_salary)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}

      {/* ── 4. Review ─────────────────────────────────────────────────────── */}
      {step.key === 'review' && (
        <>
          <Row className="g-3">
            <Col md={6}>
              <div className="border rounded p-3 h-100">
                <div className="fs-11 text-uppercase text-muted fw-semibold mb-2">
                  By method
                </div>
                <Table size="sm" className="mb-0 fs-13">
                  <tbody>
                    {byMethod.map(([method, group]) => (
                      <tr key={method}>
                        <td>{methodLabel(method)}</td>
                        <td className="text-muted text-end">{group.count}</td>
                        <td className="text-end font-monospace">
                          {formatCurrency(group.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Col>
            <Col md={6}>
              <div className="border rounded p-3 h-100">
                <div className="fs-11 text-uppercase text-muted fw-semibold mb-2">
                  By location
                </div>
                <div className="overflow-auto" style={{ maxHeight: 200 }}>
                  <Table size="sm" className="mb-0 fs-13">
                    <tbody>
                      {byLocation.map(([location, group]) => (
                        <tr key={location}>
                          <td>{location}</td>
                          <td className="text-muted text-end">{group.count}</td>
                          <td className="text-end font-monospace">
                            {formatCurrency(group.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </div>
            </Col>
          </Row>

          <div className="d-flex justify-content-between align-items-center border rounded p-3 mt-3 bg-light">
            <div>
              <div className="fs-11 text-uppercase text-muted fw-semibold">Total</div>
              <div className="text-muted fs-12">
                {selected.length} employee(s) · {paymentDate}
                {Object.keys(overrides).length > 0
                  && ` · ${Object.keys(overrides).length} exception(s)`}
              </div>
            </div>
            <h4 className="mb-0 font-monospace fw-bold text-success">
              {formatCurrency(selectedTotal)}
            </h4>
          </div>

          {blockingReason && (
            <Alert variant="warning" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="bx:error-circle" className="me-1" />
              {blockingReason}
            </Alert>
          )}

          <Alert variant="info" className="fs-12 mt-3 mb-0 py-2">
            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
            The voucher posts first; nobody is marked paid unless it succeeds. It is created
            in <strong>Submitted</strong> status and moves no ledger balance until Accounting
            posts it, along with the bank transactions and cheques it carries.
          </Alert>
        </>
      )}

      {stepIndex > 0 && (
        <div className="mt-3">
          <AppButton
            variant="link"
            size="sm"
            icon="solar:arrow-left-broken"
            onClick={() => setStepIndex((i) => Math.max(i - 1, 0))}
            disabled={submitting}>
            Back to {steps[stepIndex - 1].label}
          </AppButton>
        </div>
      )}
    </AppModal>
  )
}

export default PayrollDisbursementModal
