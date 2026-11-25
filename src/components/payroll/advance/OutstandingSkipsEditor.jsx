'use client'

import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * HR only (Salary Advance Management): every deduction earlier periods could not collect, by
 * category, each of which can be left out of the advance limit on its own. One category can
 * hold several: the same arrear from two periods, or from two advances in one period.
 * Skipping only raises the limit: payroll still collects these as usual.
 */

const skipId = ({ run, key, source }) => `${run}|${source || ''}|${key}`

/** Saved rows or API items → the `[{run, key, source}]` the API takes, in a stable order. */
export const skipsPayload = (rows = []) => rows
  .map(({ run, key, source }) => ({ run, key, source: source || '' }))
  .sort((a, b) => skipId(a).localeCompare(skipId(b)))

const sourceLabel = (source) => {
  const [type, id] = String(source || '').split(':')
  if (type === 'ADVANCE') return `Advance #${id}`
  if (type === 'LOAN') return `Loan #${id}`
  return null
}

const OutstandingRow = ({ item, skipped, onToggle, disabled }) => {
  const label = sourceLabel(item.source)
  return (
    <div className="py-2 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div className="fs-13 text-body-emphasis" style={{ minWidth: 0 }}>
        <span className="font-monospace fw-semibold">{formatCurrency(Number(item.amount || 0))}</span>
        <span className="text-muted ms-2">
          from {item.period_name}{label ? ` · ${label}` : ''}
        </span>
      </div>
      <div className="btn-group btn-group-sm" role="group"
           aria-label={`${item.key} from ${item.period_name}${label ? `, ${label}` : ''}`}>
        {[{ value: false, text: 'Include' }, { value: true, text: 'Skip' }].map((option) => (
          <button
            key={option.text}
            type="button"
            disabled={disabled}
            className={`btn ${skipped === option.value ? 'btn-primary' : 'btn-outline-secondary'}`}
            aria-pressed={skipped === option.value}
            onClick={() => { if (skipped !== option.value) onToggle() }}>
            {option.text}
          </button>
        ))}
      </div>
    </div>
  )
}

const OutstandingSkipsEditor = ({ items = [], skips = [], onChange, periodName, disabled = false }) => {
  if (!items.length) return null

  const skippedIds = new Set(skips.map(skipId))
  const toggle = (item) => {
    const id = skipId(item)
    onChange(skipsPayload(skippedIds.has(id) ? skips.filter((row) => skipId(row) !== id) : [...skips, item]))
  }

  const categories = []
  items.forEach((item) => {
    let category = categories.find((entry) => entry.key === item.key)
    if (!category) {
      category = { key: item.key, items: [] }
      categories.push(category)
    }
    category.items.push(item)
  })

  return (
    <div className="rounded-3 border px-3 pt-2 pb-1">
      <div className="d-flex align-items-center justify-content-between gap-2">
        <span className="fw-semibold fs-13 d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:history-bold-duotone" className="fs-18 text-primary" />
          Outstanding deductions{periodName ? ` in ${periodName}` : ''}
        </span>
        {skips.length > 0 && (
          <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                  disabled={disabled} onClick={() => onChange([])}>
            Reset
          </button>
        )}
      </div>
      <div className="fs-12 text-muted mb-1">
        Skip any of these to raise how much can be advanced against this salary. Payroll still
        collects them as usual, so any shortfall carries forward as outstanding.
      </div>
      {categories.map((category) => (
        <div key={category.key} className="mt-2">
          <div className="fw-semibold fs-13 text-body-emphasis">{category.key}</div>
          {category.items.map((item) => (
            <OutstandingRow
              key={skipId(item)}
              item={item}
              skipped={skippedIds.has(skipId(item))}
              onToggle={() => toggle(item)}
              disabled={disabled}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export default OutstandingSkipsEditor
