'use client'

import GlobalDropdown from '@/components/form/GlobalDropdown'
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
 *
 * ## On a phone
 *
 * A `btn-group` is a single non-wrapping row by definition, and this one holds
 * six presets plus Custom: about 400px, inside a card header that is 343px wide
 * on the narrowest phone in common use. It overflowed rather than wrapped,
 * because the header's own `flex-wrap` can only move the group as one piece.
 * Below `sm` the presets collapse into a `<select>` -- the same five choices,
 * one control -- and the two date inputs go full width and stack.
 *
 * `text-nowrap` on each pill is load-bearing above that: a `btn-group` cannot
 * wrap, so when the group is squeezed the LABELS wrap instead and the row grows
 * to double height with "This / week" stacked inside a button. Refusing to wrap
 * the label makes the group overflow its column visibly rather than deform
 * quietly, which is the failure the caller can actually see and fix.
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

      {/* Below `sm`: one select. The pills need ~400px and the narrowest
          phone header is 343px, so they cannot simply wrap. */}
      <div className="d-sm-none" style={{ minWidth: 135, maxWidth: 165 }}>
        <GlobalDropdown
          options={[
            ...PRESETS.map((entry) => ({ value: entry.key, label: entry.label })),
            { value: 'custom', label: 'Custom…' },
          ]}
          value={isCustom ? 'custom' : preset}
          aria-label="Date range"
          onChange={(val) => val && setPreset(val)}
          showLabel={false}
          isClearable={false}
          searchable={false}
          size="sm"
        />
      </div>

      <div className="btn-group btn-group-sm d-none d-sm-inline-flex" role="group" aria-label="Date range">
        {PRESETS.map((entry) => (
          <button
            key={entry.key}
            type="button"
            aria-pressed={preset === entry.key}
            className={`btn btn-sm text-nowrap ${preset === entry.key ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={{ fontSize: '0.72rem' }}
            onClick={() => setPreset(entry.key)}>
            {entry.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={isCustom}
          className={`btn btn-sm text-nowrap ${isCustom ? 'btn-primary' : 'btn-outline-secondary'}`}
          style={{ fontSize: '0.72rem' }}
          onClick={() => setPreset('custom')}>
          <IconifyIcon icon="solar:calendar-broken" className="me-1" />
          Custom
        </button>
      </div>

      {isCustom && (
        <div className="d-flex align-items-center gap-1 flex-wrap w-100 w-sm-auto">
          <UniversalDatePicker
            size="sm"
            compact
            value={from}
            max={to || today}
            className="flex-grow-1 flex-sm-grow-0"
            style={{ minWidth: 0, maxWidth: 138 }}
            onChange={(event) => setCustom(event.target.value, to)}
          />
          <span className="text-muted" style={{ fontSize: '0.72rem' }}>to</span>
          <UniversalDatePicker
            size="sm"
            compact
            value={to}
            min={from}
            className="flex-grow-1 flex-sm-grow-0"
            style={{ minWidth: 0, maxWidth: 138 }}
            onChange={(event) => setCustom(from, event.target.value)}
          />
        </div>
      )}
    </div>
  )
}

export default RangeControl
