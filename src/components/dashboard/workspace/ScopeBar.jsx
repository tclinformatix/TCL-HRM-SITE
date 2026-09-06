'use client'

import { Col, Form, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RangeControl from './RangeControl'

/**
 * The scope strip: who the numbers are about, and when.
 *
 * Every control here is drawn only when the ACTIVE TAB declares the filter, and
 * only when there is more than one thing to choose. That rule already governed
 * company and location and is why the employee workspace never grew a location
 * dropdown offering to narrow a population of one; department, period and
 * granularity now follow it.
 *
 * ## The sentence
 *
 * The right-hand line spells the resolved scope out in words. It exists because
 * a dashboard whose filters live in the URL can be arrived at pre-filtered —
 * from a bookmark, a shared link, or yesterday's tab — and every number on the
 * page then answers a question the reader did not ask and cannot see. Reading
 * back "Alpha Ltd · Dhaka · Engineering · March 2026" costs one line and removes
 * the entire class of mistake.
 *
 * Purely presentational. The shell owns the state and the URL.
 */
const GRANULARITIES = [
  { key: '', label: 'Auto' },
  { key: 'day', label: 'Daily' },
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
  { key: 'quarter', label: 'Quarterly' },
  { key: 'year', label: 'Yearly' },
]

const ScopeBar = ({
  show, companies, locations, departments,
  company, location, department, granularity,
  range, sentence, refreshing, onChange,
}) => {
  if (!show.company && !show.location && !show.department && !show.range && !show.granularity) {
    return null
  }

  return (
    <div className="border-top px-3 py-2">
      <Row className="g-2 align-items-center">
        {show.company && (
          <Col xs={6} sm={4} md={3} xl={2}>
            <Form.Select
              size="sm"
              aria-label="Company"
              style={{ fontSize: '0.78rem' }}
              value={company}
              // Changing company invalidates the chosen location AND department:
              // ids from the old company would silently scope every widget to
              // nothing, which reads as "this company has no data".
              onChange={(event) =>
                onChange({ company: event.target.value, location: '', department: '' })}>
              <option value="">All companies</option>
              {companies.map((row) => (
                <option key={row.id} value={row.id}>{row.name}</option>
              ))}
            </Form.Select>
          </Col>
        )}

        {show.location && (
          <Col xs={6} sm={4} md={3} xl={2}>
            <Form.Select
              size="sm"
              aria-label="Location"
              style={{ fontSize: '0.78rem' }}
              value={location}
              onChange={(event) =>
                onChange({ location: event.target.value, department: '' })}>
              <option value="">All locations</option>
              {locations.map((row) => (
                <option key={row.id} value={row.id}>{row.name}</option>
              ))}
            </Form.Select>
          </Col>
        )}

        {show.department && (
          <Col xs={6} sm={4} md={3} xl={2}>
            <Form.Select
              size="sm"
              aria-label="Department"
              style={{ fontSize: '0.78rem' }}
              value={department}
              onChange={(event) => onChange({ department: event.target.value })}>
              <option value="">All departments</option>
              {departments.map((row) => (
                <option key={row.id} value={row.id}>{row.label || row.name}</option>
              ))}
            </Form.Select>
          </Col>
        )}

        {show.granularity && (
          <Col xs={6} sm={4} md={2} xl={2}>
            <Form.Select
              size="sm"
              aria-label="Granularity"
              title="How the trend charts are bucketed"
              style={{ fontSize: '0.78rem' }}
              value={granularity}
              onChange={(event) => onChange({ granularity: event.target.value })}>
              {GRANULARITIES.map((entry) => (
                <option key={entry.key} value={entry.key}>{entry.label}</option>
              ))}
            </Form.Select>
          </Col>
        )}

        {show.range && (
          <Col xs={12} xl className="d-flex justify-content-xl-end">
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
