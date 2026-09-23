'use client'

import { useMemo } from 'react'
import ChartPanel from '@/components/planning/ChartPanel'
import { fmtMoney } from '@/components/planning/planningFormat'

/**
 * Where the money is, in one bar.
 *
 * The lines table answers "what is line 3?"; it does not answer "is this a
 * materials job or a labour job?". One 100%-stacked bar over the planned cost
 * per category answers that before anyone reads a row, and the legend carries
 * the amount so the bar never has to be measured by eye.
 *
 * Hues are assigned in fixed order by rank, so a category keeps its colour as
 * long as the mix does; the bar is the summary, the table remains the record.
 */

// Fixed order, never cycled: past the eighth category everything folds into
// "Other" rather than reusing a hue that already means something else.
const HUES = ['primary', 'info', 'success', 'warning', 'danger', 'secondary', 'purple', 'teal']

const CostBreakdownBar = ({ lines = [], totalCount, groupBy = 'category_name', label = 'Cost mix', scope }) => {
  // A mix computed from one page of a longer list is not a mix, it is a
  // sample presented as a total. Better to show nothing than to mislead.
  const complete = totalCount === undefined || totalCount <= lines.length

  const slices = useMemo(() => {
    const totals = new Map()
    lines.forEach((l) => {
      const key = l[groupBy] || l.cost_type || 'Uncategorised'
      const amount = Number(l.planned_amount ?? l.planned_cost ?? l.total_planned_cost ?? 0) || 0
      totals.set(key, (totals.get(key) || 0) + amount)
    })
    const sorted = [...totals.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    const grand = sorted.reduce((s, [, v]) => s + v, 0)
    if (!grand) return []

    const head = sorted.slice(0, HUES.length - 1)
    const tail = sorted.slice(HUES.length - 1)
    const rows = head.map(([name, value], i) => ({ name, value, hue: HUES[i] }))
    if (tail.length) {
      rows.push({
        name: `Other (${tail.length})`,
        value: tail.reduce((s, [, v]) => s + v, 0),
        hue: HUES[HUES.length - 1],
      })
    }
    return rows.map((r) => ({ ...r, pct: (r.value / grand) * 100, grand }))
  }, [lines, groupBy])

  if (slices.length === 0 || !complete) return null
  const grand = slices[0].grand

  return (
    <ChartPanel title={label} subtitle={`${slices.length} categories · ${fmtMoney(grand)} planned`}
      scope={scope} className="mb-3">

      {/* 2px surface gaps keep adjacent fills from reading as one block. */}
      <div className="d-flex rounded-pill overflow-hidden" style={{ height: '10px', gap: '2px' }}>
        {slices.map((s) => (
          <div
            key={s.name}
            className={`bg-${s.hue}`}
            style={{ width: `${s.pct}%`, minWidth: '3px' }}
            title={`${s.name} — ${fmtMoney(s.value)} (${s.pct.toFixed(1)}%)`}
          />
        ))}
      </div>

      <div className="d-flex flex-wrap gap-3 mt-2">
        {slices.map((s) => (
          <span key={s.name} className="d-inline-flex align-items-center gap-1" style={{ fontSize: '0.7rem' }}>
            <span className={`bg-${s.hue} rounded-circle flex-shrink-0`} style={{ width: '8px', height: '8px' }} />
            <span className="text-body">{s.name}</span>
            <span className="text-muted">{fmtMoney(s.value)} · {s.pct.toFixed(0)}%</span>
          </span>
        ))}
      </div>
    </ChartPanel>
  )
}

export default CostBreakdownBar
