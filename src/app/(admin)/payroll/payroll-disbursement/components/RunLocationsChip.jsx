'use client'

import { useMemo, useState } from 'react'
import { Form, OverlayTrigger, Popover } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * A run's locations as one chip — "Head Office +18" — that opens the full list.
 *
 * A run over twenty sites printed every name into the page header, which pushed the action
 * buttons into a narrow column and the header to five lines. The chip keeps the header to
 * one line at any width; the list, searchable once it is long, is a click away.
 */
const SEARCH_FROM = 8

const RunLocationsChip = ({ locations = [] }) => {
  const [search, setSearch] = useState('')
  const names = useMemo(() => locations.map((l) => l.name).filter(Boolean), [locations])
  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return needle ? names.filter((n) => n.toLowerCase().includes(needle)) : names
  }, [names, search])

  if (!names.length) return null
  const label = names.length === 1 ? names[0] : `${names[0]} +${names.length - 1}`

  const popover = (
    <Popover id="run-locations" style={{ maxWidth: 320 }}>
      <Popover.Header as="div" className="fs-12 fw-semibold d-flex align-items-center gap-1">
        <IconifyIcon icon="solar:map-point-broken" />
        {names.length} location{names.length === 1 ? '' : 's'}
      </Popover.Header>
      <Popover.Body className="p-2">
        {names.length >= SEARCH_FROM && (
          <Form.Control size="sm" className="mb-2" placeholder="Find a location"
            value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
        )}
        <div className="overflow-auto d-flex flex-column gap-1" style={{ maxHeight: 240 }}>
          {shown.map((name) => (
            <div key={name} className="fs-12 px-2 py-1 rounded bg-body-tertiary text-body">{name}</div>
          ))}
          {!shown.length && <div className="fs-12 text-muted px-2">No match.</div>}
        </div>
      </Popover.Body>
    </Popover>
  )

  return (
    <OverlayTrigger trigger="click" rootClose placement="bottom-start" overlay={popover}
      onExit={() => setSearch('')}>
      <button type="button"
        className="btn btn-sm rounded-pill border bg-body-tertiary text-body d-inline-flex align-items-center gap-1 px-2 py-0 fs-12"
        style={{ fontFamily: 'var(--bs-font-sans-serif)', maxWidth: 260 }}
        title={names.join(', ')}>
        <IconifyIcon icon="solar:map-point-broken" className="text-info flex-shrink-0" />
        <span className="text-truncate">{label}</span>
        {names.length > 1 && <IconifyIcon icon="solar:alt-arrow-down-linear" className="flex-shrink-0 text-muted" />}
      </button>
    </OverlayTrigger>
  )
}

export default RunLocationsChip
