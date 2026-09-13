'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap'

import PaymentMethodFields from '@/components/accounting/PaymentMethodFields'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { bankAdviceApi } from '@/utils/bankAdviceApi'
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
  /**
   * Everyone on the run, when the caller holds more than it ticked.
   *
   * Advice mode needs it: a letter may name somebody the caller never selected, and the
   * record sheet passes only the ticked rows. Defaults to `employees`, so the run page —
   * which already passes the whole roster — needs no change.
   */
  roster = null,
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
  // 'SELECT' — pick people freely, the batch is whatever was ticked.
  // 'ADVICE'  — the letter *is* the batch: its schedule decides who is paid.
  const [sourceMode, setSourceMode] = useState('SELECT')
  const [adviceLines, setAdviceLines] = useState([])
  const [adviceLoading, setAdviceLoading] = useState(false)

  const rosterRows = roster || employees

  // ISSUED only. A DRAFT letter has not been handed to the bank, so nothing has been
  // instructed yet and paying against it would settle a document nobody sent; a DISBURSED
  // one has already been settled, and the server now refuses it outright rather than
  // overwriting the batch that settled it.
  const payableAdvices = useMemo(
    () => (advices || []).filter((advice) => advice.status === 'ISSUED'),
    [advices])

  // The list endpoint serialises no lines on purpose — a year of letters would be
  // thousands of rows — so who the bank was told to pay is only on the detail.
  useEffect(() => {
    if (sourceMode !== 'ADVICE' || !adviceId) {
      setAdviceLines([])
      return
    }
    let cancelled = false
    setAdviceLoading(true)
    bankAdviceApi.get(adviceId)
      .then((data) => { if (!cancelled) setAdviceLines(data?.lines || []) })
      .catch(() => { if (!cancelled) setAdviceLines([]) })
      .finally(() => { if (!cancelled) setAdviceLoading(false) })
    return () => { cancelled = true }
  }, [sourceMode, adviceId])

  // In advice mode the rows *are* the letter's lines, enriched from the roster for the two
  // things a document snapshot cannot know: whether they have since been paid, and what
  // they are owed now. Built from the advice rather than filtered out of `employees`
  // because the record sheet passes only the ticked rows — a list filtered from that prop
  // would silently drop anyone on the letter who was not already selected.
  const adviceRows = useMemo(() => {
    const known = new Map(rosterRows.map((e) => [String(e.id), e]))
    return adviceLines.map((line) => {
      const match = known.get(String(line.employee)) || {}
      return {
        id: line.employee,
        employee_full_name: line.employee_name || match.employee_full_name || line.employee,
        is_paid: match.is_paid === true,
        net_salary: match.net_salary ?? line.amount,
        advice_amount: line.amount,
        location_name: match.location_name || line.project_code || 'Unassigned',
        payment_method: match.payment_method || '',
      }
    })
  }, [adviceLines, rosterRows])

  const rows = sourceMode === 'ADVICE' ? adviceRows : employees

  const unpaid = useMemo(() => rows.filter((e) => !e.is_paid), [rows])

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
    setSourceMode('SELECT')
    setAdviceLines([])
    setPaymentDate(new Date().toISOString().split('T')[0])
    // Everyone not yet paid, which is the batch nine times in ten.
    // Seeded from the `employees` prop rather than from `unpaid`: `unpaid` now derives
    // from `rows`, which depends on `sourceMode`, so depending on it here fed this reset
    // its own output — switching to advice mode changed `unpaid`, which re-ran this
    // effect, which set `sourceMode` back to SELECT. The radio would not stay switched.
    setSelectedIds(new Set(employees.filter((e) => !e.is_paid).map((e) => e.id)))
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
  }, [show, employees, settings])

  // Seeded from the letter the moment its lines arrive. Anyone on it who has already been
  // paid is left unticked rather than dropped, so a batch that finishes a part-paid advice
  // still shows what the letter covers.
  useEffect(() => {
    if (sourceMode !== 'ADVICE') return
    setSelectedIds(new Set(adviceRows.filter((e) => !e.is_paid).map((e) => e.id)))
  }, [sourceMode, adviceRows])

  const locations = useMemo(() => {
    const seen = new Map()
    rows.forEach((e) => {
      if (!seen.has(e.location_name)) seen.set(e.location_name, 0)
      seen.set(e.location_name, seen.get(e.location_name) + 1)
    })
    return Array.from(seen.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [rows])

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return rows.filter((e) => {
      if (locationFilter && e.location_name !== locationFilter) return false
      if (!needle) return true
      return String(e.employee_full_name).toLowerCase().includes(needle)
        || String(e.id).toLowerCase().includes(needle)
    })
  }, [rows, search, locationFilter])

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

  // Lines whose pay has moved since the letter was written. Shown on Review, never
  // blocked — see the note there.
  const drifted = useMemo(
    () => selected.filter((e) => e.advice_amount != null
      && Number(e.advice_amount) !== Number(e.net_salary)),
    [selected])

  const blockingReason = useMemo(() => {
    if (sourceMode === 'ADVICE' && !adviceId) return 'Pick the bank advice this batch pays.'
    if (sourceMode === 'ADVICE' && adviceLoading) return 'Loading the advice…'
    if (selected.length === 0) return 'Select at least one employee to disburse.'
    if (!paymentDate) return 'Choose the payment date.'
    if (needsChequeBook) {
      return 'This batch pays someone by cheque, so a cheque book is needed — the cheque '
        + 'number comes off its next free leaf.'
    }
    return null
  }, [sourceMode, adviceId, adviceLoading, selected.length, paymentDate, needsChequeBook])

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
        // The id is only ever sent from advice mode, where the batch *is* the letter's
        // schedule — so this modal cannot produce the mismatch the server refuses. The
        // reference goes on the voucher narration either way, and is the only thing
        // available when the letter was written outside the system.
        bank_advice_id: sourceMode === 'ADVICE' ? (adviceId || null) : null,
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
          {/* The batch's source, chosen before anyone is picked.
              The advice picker used to sit on the Payment step, *after* the employees
              were chosen, so the letter and the batch were two independent selections
              that only agreed by luck — and the server had to refuse the ones that did
              not. Choosing the source first makes the mismatch unrepresentable: in
              advice mode the schedule *is* the batch. */}
          <div className="border rounded p-2 mb-3 bg-light">
            <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
              <span className="fs-12 text-uppercase text-muted fw-semibold">Batch source</span>
              <Form.Check
                inline type="radio" id="disburse-src-select" name="disburse-source"
                label="Choose employees"
                checked={sourceMode === 'SELECT'}
                onChange={() => setSourceMode('SELECT')}
              />
              {/* Disabled rather than hidden when no letter has been issued: a control
                  that is simply absent teaches nobody why the option is unavailable. */}
              <Form.Check
                inline type="radio" id="disburse-src-advice" name="disburse-source"
                label="From a bank advice"
                disabled={payableAdvices.length === 0}
                checked={sourceMode === 'ADVICE'}
                onChange={() => setSourceMode('ADVICE')}
              />
            </div>
            <UniversalSearchableDropdown
              name="bank_advice_id"
              value={adviceId}
              disabled={sourceMode !== 'ADVICE'}
              options={payableAdvices.map((advice) => ({
                value: String(advice.id),
                label: `${advice.reference_no} — ${advice.employee_count} employee(s)`
                  + ` · ${formatCurrency(advice.total_amount)}`,
              }))}
              onChange={(e) => {
                setAdviceId(e.target.value)
                const chosen = payableAdvices.find(
                  (advice) => String(advice.id) === e.target.value)
                setAdviceRef(chosen?.reference_no || '')
              }}
              showIcon={false}
              placeholder={payableAdvices.length === 0
                ? 'No issued advice for this run'
                : 'Pick the letter this batch pays'}
            />
            <Form.Text muted>
              {sourceMode === 'ADVICE'
                ? 'The letter is the batch: the bank was instructed to pay exactly these '
                  + 'people, and the server refuses a batch naming anybody else.'
                : 'Pays a free selection. To tie a batch to a letter, pick the letter '
                  + 'here first — that way the two can never disagree about who was paid.'}
            </Form.Text>
            {sourceMode === 'ADVICE' && adviceLoading && (
              <div className="text-muted fs-12 mt-1">Loading the advice…</div>
            )}
          </div>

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
              {visible.length} shown · {unpaid.length} unpaid of {rows.length}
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
            {/* Narration only. Picking a *tracked* advice happens on the Employees step,
                because doing it here — after the batch was chosen — is what let the
                letter and the payment name two different sets of people. In advice mode
                this is filled in from the letter and is read-only; otherwise it is free
                text, which is the path for a letter written outside the system. */}
            <Col md={6}>
              <Form.Label className="fs-13">Bank Advice Reference</Form.Label>
              <Form.Control
                value={adviceRef}
                readOnly={sourceMode === 'ADVICE'}
                plaintext={sourceMode === 'ADVICE'}
                onChange={(e) => setAdviceRef(e.target.value)}
                placeholder="Optional — appears on the voucher narration"
              />
              <Form.Text muted>
                {sourceMode === 'ADVICE'
                  ? 'From the advice this batch pays. Settling it marks the letter '
                    + 'disbursed once every line on it has been paid.'
                  : 'Appears on the voucher narration only. To have the letter itself '
                    + 'tracked and marked disbursed, pick it on the Employees step.'}
              </Form.Text>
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

          {sourceMode === 'ADVICE' && (
            <Alert variant="secondary" className="fs-12 mt-3 mb-0 py-2">
              <IconifyIcon icon="solar:document-text-broken" className="me-1" />
              Paying {selected.length} of {adviceRows.length} line(s) on {adviceRef}.
              {selected.length < adviceRows.length
                && ' The advice stays Issued until the rest are paid.'}
              {/* Reported, never blocked. The letter's amount is a snapshot from the day
                  it was raised; a correction since then is normal, and the voucher is
                  built from today's figure either way. Refusing would strand a payroll
                  over something only a person can judge. */}
              {drifted.length > 0 && ` ${drifted.length} line(s) are worth a different `
                + 'amount now than when the letter was written — the voucher posts '
                + "today's figure."}
            </Alert>
          )}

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
