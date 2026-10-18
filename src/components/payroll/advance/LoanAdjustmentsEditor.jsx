'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * HR only (Salary Advance Management): the employee's loan installments for the period the
 * advance is repaid from, each of which can be taken as scheduled, skipped, or replaced with
 * a custom amount. The projection is re-run with the choice, and once the advance is
 * approved payroll takes the same installment. Never rendered from My Advances — the
 * employee endpoint does not accept adjustments.
 */

const MODES = [
  { value: 'SCHEDULED', label: 'As scheduled' },
  { value: 'SKIP', label: 'Skip' },
  { value: 'CUSTOM', label: 'Custom' },
]

/** Saved rows (`[{loan, amount}]`) → editor state (`{[loanId]: {mode, amount}}`). */
export const adjustmentsFromSaved = (rows = []) => Object.fromEntries(
  rows.map((row) => [
    String(row.loan),
    Number(row.amount) === 0
      ? { mode: 'SKIP', amount: '' }
      : { mode: 'CUSTOM', amount: String(Number(row.amount)) },
  ]),
)

/** Editor state → the `[{loan, amount}]` the API takes. An empty custom amount is ignored. */
export const adjustmentsPayload = (adjustments = {}) => Object.entries(adjustments)
  .filter(([, value]) => value.mode === 'SKIP' || (value.mode === 'CUSTOM' && value.amount !== ''))
  .map(([loan, value]) => ({ loan: Number(loan), amount: value.mode === 'SKIP' ? 0 : Number(value.amount) }))
  .sort((a, b) => a.loan - b.loan)

/**
 * The adjustments, plus a debounced payload for the headroom fetch so a custom amount is not
 * re-projected on every keystroke.
 */
export const useLoanAdjustments = (initial = {}, delay = 400) => {
  const [adjustments, setAdjustments] = useState(initial)
  const payload = useMemo(() => adjustmentsPayload(adjustments), [adjustments])
  const [debounced, setDebounced] = useState(payload)
  const key = JSON.stringify(payload)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(JSON.parse(key)), delay)
    return () => clearTimeout(timer)
  }, [key, delay])

  return { adjustments, setAdjustments, payload, debouncedPayload: debounced }
}

const LoanRow = ({ loan, value, onChange, disabled }) => {
  const mode = value?.mode || 'SCHEDULED'
  const scheduled = Number(loan.scheduled_amount || 0)
  const remaining = Number(loan.remaining_balance || 0)
  const custom = value?.amount ?? ''
  const customError = mode === 'CUSTOM' && custom !== '' && Number(custom) > remaining
    ? `Cannot exceed what is still owed (${formatCurrency(remaining)}).`
    : null

  const setMode = (next) => {
    if (next === 'SCHEDULED') onChange(null)
    else onChange({ mode: next, amount: next === 'CUSTOM' ? (custom || '') : '' })
  }

  return (
    <div className="py-2 border-bottom">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div style={{ minWidth: 0 }}>
          <div className="fw-semibold fs-13 text-body-emphasis text-truncate">{loan.name}</div>
          <div className="fs-12 text-muted">
            Installment <span className="font-monospace">{formatCurrency(scheduled)}</span>
            <span className="mx-1">·</span>
            owed <span className="font-monospace">{formatCurrency(remaining)}</span>
          </div>
        </div>
        <div className="btn-group btn-group-sm" role="group" aria-label={`${loan.name} installment`}>
          {MODES.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              className={`btn ${mode === option.value ? 'btn-primary' : 'btn-outline-secondary'}`}
              aria-pressed={mode === option.value}
              onClick={() => setMode(option.value)}>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {mode === 'CUSTOM' && (
        <div className="mt-2" style={{ maxWidth: 260 }}>
          <InputGroup size="sm" hasValidation>
            <InputGroup.Text>Deduct</InputGroup.Text>
            <Form.Control
              type="number"
              min="0"
              step="0.01"
              value={custom}
              disabled={disabled}
              placeholder={String(scheduled)}
              isInvalid={Boolean(customError)}
              onChange={(e) => onChange({ mode: 'CUSTOM', amount: e.target.value })}
              aria-label={`Custom installment for ${loan.name}`}
            />
            <Form.Control.Feedback type="invalid">{customError}</Form.Control.Feedback>
          </InputGroup>
        </div>
      )}
      {loan.other_adjustment && (
        <div className="fs-12 text-info mt-1 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:info-circle-broken" />
          Advance #{loan.other_adjustment.advance} already sets this installment to{' '}
          {formatCurrency(loan.other_adjustment.amount)}; the lower amount applies.
        </div>
      )}
    </div>
  )
}

const LoanAdjustmentsEditor = ({ loans = [], adjustments, onChange, periodName, disabled = false }) => {
  if (!loans.length) return null

  const changed = Object.keys(adjustments || {}).length
  const update = (loanId, value) => {
    const next = { ...(adjustments || {}) }
    if (value === null) delete next[String(loanId)]
    else next[String(loanId)] = value
    onChange(next)
  }

  return (
    <div className="rounded-3 border px-3 pt-2 pb-1">
      <div className="d-flex align-items-center justify-content-between gap-2">
        <span className="fw-semibold fs-13 d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:hand-money-bold-duotone" className="fs-18 text-primary" />
          Loan installments{periodName ? ` in ${periodName}` : ''}
        </span>
        {changed > 0 && (
          <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                  disabled={disabled} onClick={() => onChange({})}>
            Reset
          </button>
        )}
      </div>
      <div className="fs-12 text-muted mb-1">
        Skip or reduce an installment so the advance fits this salary. It is applied to payroll
        for this period once the advance is approved.
      </div>
      {loans.map((loan) => (
        <LoanRow
          key={loan.id}
          loan={loan}
          value={adjustments?.[String(loan.id)]}
          onChange={(value) => update(loan.id, value)}
          disabled={disabled}
        />
      ))}
    </div>
  )
}

export default LoanAdjustmentsEditor
