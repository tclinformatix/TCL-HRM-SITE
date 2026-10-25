'use client'

import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import {
  ADJUSTMENT_ADD,
  ADJUSTMENT_DEDUCT,
  adjustmentTotals,
  grandTotalFrom,
  isInItemCost,
} from '../utils/poCalculations'

/**
 * PO-level adjustments: any number of named charges or deductions, each applied once to the
 * grand total. Shared by the create modal and the PO details edit form.
 *
 * Each row is either part of item cost (freight, insurance, a trade discount: spread over the
 * lines by value into received stock cost) or not (installation, an admin fee: booked to the
 * configured expense account when the supplier's bill posts).
 *
 * Rows are `{ key, name, direction: 'ADD' | 'DEDUCT', amount, in_item_cost }`; `key` is client-only.
 */

const PRESETS = [
  { name: 'Freight', direction: ADJUSTMENT_ADD, icon: 'solar:delivery-broken' },
  { name: 'Handling', direction: ADJUSTMENT_ADD, icon: 'solar:box-broken' },
  { name: 'Insurance', direction: ADJUSTMENT_ADD, icon: 'solar:shield-check-broken' },
  { name: 'Additional discount', direction: ADJUSTMENT_DEDUCT, icon: 'solar:tag-price-broken' },
  { name: 'Rebate', direction: ADJUSTMENT_DEDUCT, icon: 'solar:hand-money-broken' },
]

let keySeq = 0
const nextKey = () => `adj-new-${Date.now()}-${keySeq++}`

export const newAdjustment = (preset = {}) => ({
  key: nextKey(),
  name: preset.name || '',
  direction: preset.direction || ADJUSTMENT_ADD,
  amount: '',
  in_item_cost: preset.in_item_cost !== false,
})

export const adjustmentsFromRecord = (record) =>
  (record?.adjustments || []).map((adj) => ({
    key: `adj-${adj.id}`,
    name: adj.name,
    direction: adj.direction,
    amount: adj.amount,
    in_item_cost: isInItemCost(adj),
  }))

export const adjustmentsPayload = (rows) =>
  rows.map((row) => ({
    name: String(row.name || '').trim(),
    direction: row.direction,
    amount: Number(row.amount).toFixed(3),
    in_item_cost: isInItemCost(row),
  }))

const rowProblems = (row) => {
  const problems = {}
  if (!String(row.name || '').trim()) problems.name = 'Give it a name'
  const amount = Number(row.amount)
  if (row.amount === '' || row.amount == null || !Number.isFinite(amount) || amount <= 0) {
    problems.amount = 'Enter an amount above 0'
  } else if (/\.\d{4,}$/.test(String(row.amount))) {
    problems.amount = 'Up to 3 decimals'
  }
  return problems
}

/**
 * Messages that block saving — mirrors the backend's checks. `taxableTotal` (Σ gross − line
 * discounts) enables the item-cost rule: deductions in item cost can't take stock below zero.
 */
export const validateAdjustments = (rows, linesTotal, taxableTotal = null) => {
  const messages = []
  rows.forEach((row, idx) => {
    const problems = rowProblems(row)
    const label = String(row.name || '').trim() || `Adjustment ${idx + 1}`
    if (problems.name) messages.push(`Adjustment ${idx + 1}: name is required.`)
    if (problems.amount) messages.push(`${label}: ${problems.amount.toLowerCase()}.`)
  })
  if (linesTotal != null && grandTotalFrom(linesTotal, rows) < 0) {
    messages.push('Deductions exceed the lines total — the grand total cannot be negative.')
  }
  if (taxableTotal != null) {
    const { net } = adjustmentTotals(rows, true)
    if (net < 0 && -net > Number(taxableTotal) + 0.0005) {
      messages.push('Deductions marked as part of item cost exceed the goods value after line discounts — the received stock cost would be negative.')
    }
  }
  return messages
}

const DirectionToggle = ({ value, onChange, disabled }) => (
  <div className="btn-group btn-group-sm po-adj-direction" role="radiogroup" aria-label="Add or deduct">
    {[
      { v: ADJUSTMENT_ADD, label: 'Add', sign: '+', on: 'btn-success' },
      { v: ADJUSTMENT_DEDUCT, label: 'Deduct', sign: '−', on: 'btn-danger' },
    ].map((opt) => {
      const active = value === opt.v
      return (
        <button
          key={opt.v}
          type="button"
          role="radio"
          aria-checked={active}
          className={`btn ${active ? opt.on : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`}
          onClick={() => onChange(opt.v)}
          disabled={disabled}
        >
          <span className="fw-bold font-monospace">{opt.sign}</span>
          {opt.label}
        </button>
      )
    })}
  </div>
)

const ItemCostToggle = ({ value, onChange, disabled, isDeduct }) => (
  <Form.Check
    type="switch"
    className="po-adj-item-cost mb-0 d-inline-flex align-items-center gap-1 text-nowrap"
    style={{ fontSize: '0.72rem', paddingTop: 5 }}
    checked={value}
    onChange={(e) => onChange(e.target.checked)}
    disabled={disabled}
    label={value ? 'In item cost' : 'Not in item cost'}
    title={value
      ? `Spread over the lines by value — ${isDeduct ? 'lowers' : 'raises'} the stock cost of received goods.`
      : 'Kept out of stock cost — booked to the "PO charges not in item cost" account when the bill posts.'}
  />
)

const PoAdjustmentsEditor = ({ rows, onChange, linesTotal = null, currency = '', disabled = false, linesTotalLabel = 'Lines total' }) => {
  const update = (key, patch) => onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)))
  const remove = (key) => onChange(rows.filter((row) => row.key !== key))
  const add = (preset) => onChange([...rows, newAdjustment(preset)])

  const { added, deducted } = adjustmentTotals(rows)
  const itemCostNet = adjustmentTotals(rows, true).net
  const otherNet = adjustmentTotals(rows, false).net
  const grand = linesTotal != null ? grandTotalFrom(linesTotal, rows) : null
  const usedNames = new Set(rows.map((row) => String(row.name || '').trim().toLowerCase()))

  return (
    <div className="po-adjustments border rounded bg-body">
      <div className="d-flex align-items-start justify-content-between gap-2 px-3 pt-3">
        <div>
          <div className="fw-semibold text-dark d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:tuning-2-broken" className="text-primary fs-16" />
            PO-level adjustments
            {rows.length > 0 && <span className="badge bg-primary-subtle text-primary ms-1">{rows.length}</span>}
          </div>
          <div className="text-muted" style={{ fontSize: '0.72rem' }}>
            Charges or deductions for the whole order (freight, a rebate, an extra discount…). Each is applied once
            to the grand total. <b>In item cost</b> spreads it over the lines into the received stock cost; otherwise
            it is booked to an expense account on the supplier&apos;s bill.
          </div>
        </div>
      </div>

      <div className="px-3 pt-2">
        {rows.length === 0 ? (
          <div className="text-center text-muted border rounded py-3 fs-12" style={{ borderStyle: 'dashed' }}>
            No adjustments. The grand total equals the lines total.
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {rows.map((row, idx) => {
              const problems = rowProblems(row)
              const isDeduct = row.direction === ADJUSTMENT_DEDUCT
              return (
                <div
                  key={row.key}
                  className={`po-adj-row rounded border-start border-3 ps-2 py-1 ${isDeduct ? 'border-danger' : 'border-success'}`}
                >
                  <div className="d-flex flex-wrap align-items-start gap-2">
                    <DirectionToggle
                      value={row.direction}
                      onChange={(direction) => update(row.key, { direction })}
                      disabled={disabled}
                    />
                    <div className="flex-grow-1" style={{ minWidth: 160 }}>
                      <Form.Control
                        size="sm"
                        value={row.name}
                        onChange={(e) => update(row.key, { name: e.target.value })}
                        placeholder="Name, e.g. Freight"
                        maxLength={200}
                        isInvalid={!!problems.name && row.name !== ''}
                        disabled={disabled}
                        aria-label={`Adjustment ${idx + 1} name`}
                      />
                    </div>
                    <div className="input-group input-group-sm" style={{ width: 170 }}>
                      <span className={`input-group-text fw-bold font-monospace ${isDeduct ? 'text-danger' : 'text-success'}`}>
                        {isDeduct ? '−' : '+'}
                      </span>
                      <Form.Control
                        type="number"
                        step="0.001"
                        min="0"
                        value={row.amount}
                        onChange={(e) => update(row.key, { amount: e.target.value })}
                        placeholder="0.000"
                        className="text-end"
                        isInvalid={!!problems.amount && row.amount !== ''}
                        disabled={disabled}
                        aria-label={`Adjustment ${idx + 1} amount`}
                      />
                    </div>
                    <ItemCostToggle
                      value={isInItemCost(row)}
                      onChange={(inItemCost) => update(row.key, { in_item_cost: inItemCost })}
                      disabled={disabled}
                      isDeduct={isDeduct}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-soft-danger"
                      onClick={() => remove(row.key)}
                      disabled={disabled}
                      aria-label={`Remove adjustment ${idx + 1}`}
                      title="Remove"
                    >
                      <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                    </button>
                  </div>
                  {(problems.name || problems.amount) && (row.name !== '' || row.amount !== '') && (
                    <div className="text-danger mt-1" style={{ fontSize: '0.68rem' }}>
                      {[problems.name, problems.amount].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="d-flex flex-wrap align-items-center gap-1 px-3 pt-2 pb-3">
        <span className="text-muted me-1" style={{ fontSize: '0.72rem' }}>Add:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            className={`btn btn-sm py-0 px-2 rounded-pill ${preset.direction === ADJUSTMENT_DEDUCT ? 'btn-outline-danger' : 'btn-outline-success'}`}
            style={{ fontSize: '0.72rem' }}
            onClick={() => add(preset)}
            disabled={disabled || usedNames.has(preset.name.toLowerCase())}
            title={preset.direction === ADJUSTMENT_DEDUCT ? 'Deduction' : 'Charge'}
          >
            <IconifyIcon icon={preset.icon} className="me-1" />
            {preset.direction === ADJUSTMENT_DEDUCT ? '−' : '+'} {preset.name}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-sm btn-soft-primary py-0 px-2 rounded-pill"
          style={{ fontSize: '0.72rem' }}
          onClick={() => add()}
          disabled={disabled}
        >
          <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
          Custom
        </button>
      </div>

      {linesTotal != null && (
        <div className="border-top bg-light-subtle px-3 py-2 d-flex flex-wrap align-items-center gap-2 fs-12">
          <span className="text-muted">{linesTotalLabel}</span>
          <span className="fw-semibold font-monospace">{formatAmount(linesTotal)}</span>
          {added > 0 && <span className="text-success font-monospace">+ {formatAmount(added)}</span>}
          {deducted > 0 && <span className="text-danger font-monospace">− {formatAmount(deducted)}</span>}
          <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
          <span className="text-muted">Net payable</span>
          <span className={`fw-bold font-monospace ${grand < 0 ? 'text-danger' : 'text-primary'}`}>
            {currency ? `${currency} ` : ''}{formatAmount(grand)}
          </span>
          {grand < 0 && (
            <span className="text-danger">— deductions exceed the lines total</span>
          )}
          {rows.length > 0 && (
            <span className="ms-auto text-muted" style={{ fontSize: '0.7rem' }}>
              Into stock cost <span className="font-monospace">{itemCostNet < 0 ? '−' : '+'}{formatAmount(Math.abs(itemCostNet))}</span>
              {otherNet !== 0 && (
                <> · on the bill <span className="font-monospace">{otherNet < 0 ? '−' : '+'}{formatAmount(Math.abs(otherNet))}</span></>
              )}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default PoAdjustmentsEditor
