'use client'

import { useMemo } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import RangeControl from './RangeControl'

/**
 * The scope strip: who the numbers are about, and when.
 *
 * Every control here is drawn only when the ACTIVE TAB declares the filter, and
 * only when there is more than one thing to choose. That rule already governed
 * company and location and is why the employee workspace never grew a location
 * dropdown offering to narrow a population of one; department, period and
 * granularity follow it. A tab that declares no filters at all gets no strip,
 * which is what keeps this off the employee's own page entirely.
 *
 * ## The controls are the app's, not this file's
 *
 * These were four bare `<Form.Select>`s. Everywhere else in NEXORA a filter is a
 * `UniversalSearchableDropdown` (or `CompanyFilter`, which wraps it): searchable,
 * clearable, keyboard-navigable, portal-rendered so the menu is never clipped by
 * a card, and themed with the rest of the app. The difference is not cosmetic
 * here -- this deployment has fifteen locations and over sixty department rows,
 * because `CompanyDepartment` exists once per location, and a native select over
 * sixty options with no search is a scroll-and-squint exercise. Reusing the
 * component the employee list and the hierarchy page already use means one
 * behaviour to learn and one component to fix.
 *
 * ## The sentence
 *
 * The right-hand line spells the resolved scope out in words. It exists because
 * a dashboard whose filters live in the URL can be arrived at pre-filtered --
 * from a bookmark, a shared link, or yesterday's tab -- and every number on the
 * page then answers a question the reader did not ask and cannot see. Reading
 * back "Alpha Ltd - Dhaka - Engineering - March 2026" costs one line and removes
 * the entire class of mistake.
 *
 * Purely presentational. The shell owns the state and the URL.
 */
//
// `auto` rather than `''` for the default. `useOpt`, which every searchable
// dropdown in the app normalises its options through, DROPS any option whose
// value is the empty string -- so an "Auto" entry spelled the way the URL spells
// it simply would not appear in the list. The wire value stays empty (blank
// means "let the backend choose by span"); the translation is the two lines at
// the control.
const AUTO = 'auto'
const GRANULARITIES = [
  { id: AUTO, name: 'Auto' },
  { id: 'day', name: 'Daily' },
  { id: 'week', name: 'Weekly' },
  { id: 'month', name: 'Monthly' },
  { id: 'quarter', name: 'Quarterly' },
  { id: 'year', name: 'Yearly' },
]

/**
 * The dropdown settings every control here shares.
 *
 * `renderInPortal` matters: the strip lives inside a `Card` with `overflow`
 * constraints and the menu is taller than the strip, so an in-flow menu is
 * clipped at the card's edge.
 */
const SHARED = {
  size: 'sm',
  searchable: true,
  renderInPortal: true,
  valueKey: 'id',
  labelKey: 'name',
  truncateLength: 26,
}

const ScopeBar = ({
  show, companies, locations, departments,
  company, location, department, granularity,
  range, sentence, refreshing, onChange,
}) => {
  // Departments are disambiguated by location in `useScopeOptions` (a
  // `CompanyDepartment` row exists per location, so "Civil Engineering" appears
  // fifteen times), and `label` is where that disambiguated name lives.
  const departmentOptions = useMemo(
    () => departments.map((row) => ({ id: row.id, name: row.label || row.name })),
    [departments],
  )

  if (!show.company && !show.location && !show.department && !show.range && !show.granularity) {
    return null
  }

  return (
    <div className="border-top px-3 py-2">
      <Row className="g-2 align-items-end">
        {show.company && (
          <Col xs={12} sm={6} md={4} xl={2}>
            <CompanyFilter
              {...SHARED}
              options={companies}
              value={company}
              label={null}
              placeholder="All companies"
              isClearable
              required={false}
              // Changing company invalidates the chosen location AND department:
              // ids from the old company would silently scope every widget to
              // nothing, which reads as "this company has no data".
              onChange={(event) =>
                onChange({ company: event.target.value, location: '', department: '' })}
            />
          </Col>
        )}

        {show.location && (
          <Col xs={12} sm={6} md={4} xl={2}>
            <UniversalSearchableDropdown
              {...SHARED}
              name="location"
              options={locations}
              value={location}
              placeholder="All locations"
              emptyPlaceholder="No locations in scope"
              onChange={(event) =>
                onChange({ location: event.target.value, department: '' })}
            />
          </Col>
        )}

        {show.department && (
          <Col xs={12} sm={6} md={4} xl={2}>
            <UniversalSearchableDropdown
              {...SHARED}
              name="department"
              options={departmentOptions}
              value={department}
              placeholder="All departments"
              emptyPlaceholder="No departments in scope"
              onChange={(event) => onChange({ department: event.target.value })}
            />
          </Col>
        )}

        {show.granularity && (
          <Col xs={12} sm={6} md={4} xl={2}>
            <UniversalSearchableDropdown
              {...SHARED}
              name="granularity"
              options={GRANULARITIES}
              value={granularity || AUTO}
              placeholder="Auto"
              // Six fixed options: a search box over them is noise, and clearing
              // would mean the same thing as picking "Auto".
              searchable={false}
              isClearable={false}
              onChange={(event) => onChange({
                granularity: event.target.value === AUTO ? '' : event.target.value,
              })}
            />
          </Col>
        )}

        {show.range && (
          // Its own row until `xxl`, and this is a laptop fix rather than a
          // phone one. The seven presets need about 470px; at 1366 -- the
          // commonest laptop width -- three dropdowns took half the strip and
          // left the pills ~460px, so every two-word label ("This week", "Last
          // 90 days") wrapped and the strip grew to two ragged lines of
          // half-height buttons. Given a row of their own they sit on one line
          // from 992px up, and below that they were already wrapping to a row
          // anyway.
          <Col xs={12} xxl className="d-flex justify-content-xxl-end">
            <RangeControl {...range} />
          </Col>
        )}
      </Row>

      {sentence && (
        <div className="d-flex align-items-center gap-1 mt-2 text-muted"
             style={{ fontSize: '0.7rem' }}>
          <IconifyIcon icon="solar:filter-broken" className="flex-shrink-0" />
          <span className="text-truncate">Showing {sentence}</span>
          {refreshing && <Spinner animation="border" size="sm" className="ms-1" style={{ width: 11, height: 11 }} />}
        </div>
      )}
    </div>
  )
}

export default ScopeBar
