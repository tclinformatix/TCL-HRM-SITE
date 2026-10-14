'use client'

import React from 'react'
import { Alert, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

const QUICK_PICKS = [25, 50, 75, 100]

/** A slider step that keeps the handle useful at any limit: ৳1 for small ones, ৳100 for large. */
const stepFor = (max) => (max >= 10000 ? 100 : max >= 1000 ? 10 : 1)

/**
 * The advance amount, aware of the limit for the chosen period.
 *
 * `maxRequestable` is the headroom's figure (or null while unknown). Once it is known the
 * input gains a slider over 0 → limit and quick picks (25 / 50 / 75 % / Max), so the usual
 * answer is one click rather than typing and checking. Typing stays the precise route; an
 * amount above the limit is marked invalid here, before the server would refuse it.
 */
const AdvanceAmountField = ({
  value,
  onChange,
  name = 'advance_amount',
  maxRequestable = null,
  bindingConstraint,
  error,
  serverError,
  disabled = false,
  /** Field label; the advance modals' default. */
  label = 'Advance Amount',
  /** Overrides the "limited by…" message when the limit is not an advance cap. */
  capMessage,
}) => {
  const amount = Number(value || 0)
  const known = maxRequestable !== null && maxRequestable !== undefined
  const max = Number(maxRequestable || 0)
  const overCap = known && amount > max
  const capError = overCap
    ? (capMessage || `Up to ${formatCurrency(max)} — limited by your ${bindingConstraint === 'NET' ? 'projected net pay' : 'basic salary'}.`)
    : null
  const step = stepFor(max)

  const set = (next) => onChange({ target: { name, value: String(next) } })
  const pick = (pct) => set(pct === 100 ? max : Math.floor((max * pct) / 100))
  const slide = (event) => {
    const next = Number(event.target.value)
    // A limit that is not a multiple of the step is still reachable at the far end.
    set(next > max - step ? max : next)
  }

  return (
    <Form.Group>
      <Form.Label className="d-flex align-items-center justify-content-between gap-2 w-100">
        <span>{label} <span className="text-danger">*</span></span>
        {known && (
          <span className="fs-12 text-muted fw-normal">
            up to <span className="font-monospace fw-semibold text-body">{formatCurrency(max)}</span>
          </span>
        )}
      </Form.Label>
      <InputGroup hasValidation>
        <InputGroup.Text>৳</InputGroup.Text>
        <Form.Control
          type="number"
          step="0.01"
          min="0"
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required
          placeholder="0.00"
          className="font-monospace fw-semibold"
          isInvalid={!!serverError || !!error || overCap}
        />
      </InputGroup>
      {(error || capError) && (
        <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
          {error || capError}
        </Form.Control.Feedback>
      )}

      {known && max > 0 && !disabled && (
        <div className="mt-2">
          <Form.Range
            min={0}
            max={max}
            step={step}
            value={Math.min(amount, max)}
            onChange={slide}
            aria-label={label}
          />
          <div className="d-flex gap-1 flex-wrap">
            {QUICK_PICKS.map((pct) => {
              const target = pct === 100 ? max : Math.floor((max * pct) / 100)
              const active = amount > 0 && amount === target
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => pick(pct)}
                  title={formatCurrency(target)}
                  aria-pressed={active}
                  className={`btn btn-sm py-0 px-2 fs-12 d-inline-flex align-items-center gap-1 ${
                    active ? 'btn-primary' : pct === 100 ? 'btn-soft-success' : 'btn-soft-secondary'
                  }`}>
                  {pct === 100 ? (
                    <>
                      <IconifyIcon icon="solar:magic-stick-3-broken" />
                      Max
                    </>
                  ) : `${pct}%`}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {serverError && (
        <Alert variant="danger" className="py-2 mt-2 mb-0">
          <small>{Array.isArray(serverError) ? serverError[0] : serverError}</small>
        </Alert>
      )}
    </Form.Group>
  )
}

export default AdvanceAmountField
