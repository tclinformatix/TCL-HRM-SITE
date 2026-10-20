'use client'

import { useEffect, useRef } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtCompact } from '@/components/dashboard/dashboardHelpers'

/**
 * The strip of pay periods above "My pay", oldest on the left, the one being worked on the
 * right. Each chip says where that period's payroll is and, once it is decided, what it
 * paid — so a year of pay reads at a glance, and any month opens with one click.
 *
 * The backend only offers periods that have started (a month not begun has no attendance
 * to project from), so there is nothing here to hide.
 */
export const PERIOD_STATE = {
  PAID: { label: 'Paid', variant: 'success', icon: 'solar:check-circle-bold' },
  APPROVED: { label: 'Approved', variant: 'warning', icon: 'solar:clock-circle-bold' },
  ON_HOLD: { label: 'On hold', variant: 'danger', icon: 'solar:lock-keyhole-bold' },
  CALCULATED: { label: 'Calculated', variant: 'info', icon: 'solar:calculator-bold' },
  FORECAST: { label: 'Forecast', variant: 'primary', icon: 'solar:graph-up-bold' },
}

const shortLabel = (row) => {
  const start = row.from ? new Date(`${row.from}T00:00:00`) : null
  if (!start || Number.isNaN(start.getTime())) return row.name
  return start.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }).replace(' ', " '")
}

const PayPeriodTimeline = ({ periods = [], selectedId, onSelect, busy = false }) => {
  const scroller = useRef(null)
  const ordered = [...periods].reverse()

  // Keep the chosen chip in view (the newest is on the right, past the fold on a phone)
  // without scrolling the page itself.
  useEffect(() => {
    const box = scroller.current
    const chip = box?.querySelector('[data-selected="true"]')
    if (!box || !chip) return
    // The strip is the chips' offset parent (position-relative), so offsetLeft is within it.
    const left = chip.offsetLeft
    if (left < box.scrollLeft || left + chip.offsetWidth > box.scrollLeft + box.clientWidth) {
      box.scrollTo({ left: left - (box.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
    }
  }, [selectedId, periods.length])

  if (!periods.length) return null

  return (
    <div ref={scroller} className="d-flex gap-2 overflow-auto px-3 pt-3 pb-2 border-bottom position-relative"
         role="tablist" aria-label="Pay periods" style={{ scrollbarWidth: 'thin' }}>
      {ordered.map((row) => {
        const meta = PERIOD_STATE[row.state] || PERIOD_STATE.FORECAST
        const selected = String(row.id) === String(selectedId)
        return (
          <button
            key={row.id}
            type="button"
            role="tab"
            aria-selected={selected}
            data-selected={selected}
            disabled={busy && !selected}
            onClick={() => onSelect(row.id)}
            title={`${row.name} · ${meta.label}`}
            className={`btn btn-sm flex-shrink-0 text-start rounded-3 border position-relative px-2 py-1 ${
              selected ? `border-${meta.variant} bg-${meta.variant}-subtle` : 'bg-body'
            }`}
            style={{ minWidth: 82 }}>
            {row.is_current && (
              <span className="position-absolute badge rounded-pill bg-primary"
                    style={{ top: -7, right: 6, fontSize: '0.55rem' }}>
                NOW
              </span>
            )}
            <div className="d-flex align-items-center gap-1 text-muted" style={{ fontSize: '0.68rem' }}>
              <IconifyIcon icon={meta.icon} className={`text-${meta.variant}`} />
              {shortLabel(row)}
            </div>
            <div className={`font-monospace fw-semibold ${selected ? 'text-body-emphasis' : ''}`}
                 style={{ fontSize: '0.78rem' }}>
              {row.net !== null && row.net !== undefined ? fmtCompact(row.net) : (
                <span className="fst-italic text-muted fw-normal">{meta.label.toLowerCase()}</span>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}

export default PayPeriodTimeline
