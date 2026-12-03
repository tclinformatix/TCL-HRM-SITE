'use client'

import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/** The three ways to look at who is still owed. Keys are the server's record states. */
export const PAY_FILTERS = [
  { key: 'payable', label: 'All owed', icon: 'solar:users-group-rounded-broken' },
  { key: 'unpaid', label: 'Not paid yet', icon: 'solar:wallet-broken' },
  { key: 'partial', label: 'Part-paid', icon: 'solar:wallet-money-broken', tone: 'warning' },
]

/**
 * Filter chips for the To Pay list, each with its count, plus a searchable location picker.
 *
 * Part-paid people are the ones most likely to be chased — somebody was paid some of their
 * salary and is waiting for the rest — so they get a filter of their own rather than being
 * found by scanning the Paid column for non-zero amounts.
 */
const RecordStateFilter = ({
  value,
  onChange,
  counts = {},
  locations = [],
  locationId = '',
  onLocationChange,
}) => (
  <div className="d-flex flex-wrap align-items-center gap-2">
    <div className="d-flex flex-wrap gap-1" role="group" aria-label="Who is still owed">
      {PAY_FILTERS.map((filter) => {
        const active = value === filter.key
        const tone = filter.tone || 'primary'
        return (
          <button
            key={filter.key}
            type="button"
            aria-pressed={active}
            className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 ${
              active ? `btn-${tone}` : `btn-soft-${tone === 'warning' ? 'warning' : 'secondary'}`}`}
            onClick={() => onChange(filter.key)}
          >
            <IconifyIcon icon={filter.icon} />
            {filter.label}
            <span className={`badge rounded-pill ${active ? 'bg-body text-body' : 'bg-body-tertiary text-muted'} ms-1`}>
              {counts[filter.key] ?? 0}
            </span>
          </button>
        )
      })}
    </div>
    <LocationFilter locations={locations} value={locationId} onChange={onLocationChange} />
  </div>
)

/** The run's locations as the app's standard searchable dropdown; empty means all. */
export const LocationFilter = ({ locations = [], value = '', onChange }) => (
  locations.length > 0 ? (
    <div style={{ width: 220 }}>
      <UniversalSearchableDropdown
        name="location"
        options={locations.map((location) => ({ value: String(location.id), label: location.name }))}
        value={value ? String(value) : ''}
        onChange={(e) => onChange(e.target.value || '')}
        placeholder="All Locations"
        icon="solar:map-point-broken"
        isClearable
      />
    </div>
  ) : null
)

export default RecordStateFilter
