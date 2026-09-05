'use client'

import { Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { PRESETS, iso } from './useRangeFilter'

/**
 * The range picker for a workspace section.
 *
 * Presets as pills rather than a `<select>`: the five people actually use are
 * one click each, and the set is small enough to read at a glance. Custom opens
 * two date inputs beside them rather than in a popover, so the chosen span stays
 * visible while you look at the charts it produced.
 *
 * Purely presentational — `useRangeFilter` owns the state and the URL.
 */
const RangeControl = ({ preset, isCustom, from, to, setPreset, setCustom, refreshing = false }) => {
  const today = iso(new Date())

  return (
    <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
      {refreshing && (
        <span className="text-muted d-inline-flex align-items-center gap-1" style={{ fontSize: '0.68rem' }}>
          <span className="spinner-border spinner-border-sm" style={{ width: 12, height: 12 }} />
          updating
        </span>
      )}

      <div className="btn-group btn-group-sm" role="group" aria-label="Date range">
        {PRESETS.map((entry) => (
          <button
            key={entry.key}
            type="button"
            aria-pressed={preset === entry.key}
            className={`btn btn-sm ${preset === entry.key ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={{ fontSize: '0.72rem' }}
            onClick={() => setPreset(entry.key)}>
            {entry.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={isCustom}
          className={`btn btn-sm ${isCustom ? 'btn-primary' : 'btn-outline-secondary'}`}
          style={{ fontSize: '0.72rem' }}
          onClick={() => setPreset('custom')}>
          <IconifyIcon icon="solar:calendar-broken" className="me-1" />
          Custom
        </button>
      </div>

      {isCustom && (
        <div className="d-flex align-items-center gap-1">
          <UniversalDatePicker
            size="sm"
            compact
            value={from}
            max={to || today}
            style={{ width: 138 }}
            onChange={(event) => setCustom(event.target.value, to)}
          />
          <span className="text-muted" style={{ fontSize: '0.72rem' }}>to</span>
          <UniversalDatePicker
            size="sm"
            compact
            value={to}
            min={from}
            style={{ width: 138 }}
            onChange={(event) => setCustom(from, event.target.value)}
          />
        </div>
      )}
    </div>
  )
}

export default RangeControl
