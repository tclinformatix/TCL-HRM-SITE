'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { Avatar, Fact, greetingFor, tenureLabel } from '../IdentityBits'
import HRQuickLinks from './HRQuickLinks'
import HRReportsMenu from './HRReportsMenu'

/**
 * Who is looking, what they are looking at, and the two things HR reaches for
 * that are not a number.
 *
 * ## The greeting is a real identity now
 *
 * This used to read the manifest's `username` and try to make a first name out
 * of it. In this deployment the username IS the employee id, so the page opened
 * with "Good evening, TCL10001" -- and it had a rule to detect that and drop the
 * name entirely, which meant the usual outcome was an anonymous "Good evening"
 * on a page that knew perfectly well who was reading it. Meanwhile the employee's
 * own workspace, two clicks away, showed their photo, full name, role and tenure.
 *
 * The manifest now carries the caller's employee identity -- the same
 * `identity()` payload the workspace card is built from, on the one call every
 * analytics page already makes -- and this strip renders it with the same
 * `Avatar` and `Fact` components, so the two pages greet the same person the
 * same way.
 *
 * ## Still a strip, not the workspace's hero card
 *
 * The employee workspace is ABOUT the person looking at it, so a 76px face, a
 * live clock and a shift track earn their space there. This page is about a
 * workforce: the reader is the analyst, not the subject. So the same parts are
 * arranged as one row -- a smaller face, the name, the facts inline -- and the
 * right-hand side is given to what the reader came for: how many people are in
 * view, every report they may download, and where to go next. The whole strip is
 * shorter than the greeting-only version it replaces was tall on mobile.
 *
 * The clock is read once on mount rather than ticking. "Good morning" does not
 * need to be correct to the second, and a per-second interval on a page with
 * eight polling widgets is a re-render nobody asked for.
 */
const HRHeaderBar = ({ tab, filters, user, headcount, refreshing, onRefresh }) => {
  const { cardBg, borderColor } = useChartTheme()

  // Rendered blank on the server and filled on mount: the hour is the client's,
  // and greeting from the server's clock is wrong for anybody in another zone.
  const [greeting, setGreeting] = useState('')
  useEffect(() => setGreeting(greetingFor(new Date())), [])

  const person = user?.employee || null

  const facts = useMemo(() => ([
    { icon: 'solar:medal-ribbon-broken', label: 'Role', value: person?.designation },
    { icon: 'solar:users-group-rounded-broken', label: 'Dept', value: person?.department },
    { icon: 'solar:map-point-broken', label: 'Site', value: person?.location },
    { icon: 'solar:calendar-date-broken', label: 'Tenure', value: tenureLabel(person?.tenure_months) },
  ].filter((fact) => fact.value)), [person])

  // No employee record behind the login -- a superuser or a service account.
  // `HRMUser.employee_profile` is nullable and the old dashboard dereferenced it
  // unguarded in three places, so this is a real state, not a defensive habit.
  const title = person?.name || user?.username || 'HR Analytics'

  return (
    <Card
      className="mb-3"
      style={{
        background: `linear-gradient(135deg, rgba(99,102,241,0.10) 0%, rgba(139,92,246,0.04) 45%, ${cardBg} 100%)`,
        borderColor,
      }}>
      <CardBody className="p-3">
        <Row className="g-3 align-items-center">
          {/* Split only at `xxl`. At `xl` -- 1200 to 1399, which is where most
              laptops land -- the right-hand column was about 470px and could not
              hold the headcount panel, Go to, Reports and Refresh, so Refresh
              alone wrapped to a second line and sat orphaned under the others.
              Below `xxl` the identity takes the full width and the actions get a
              clean row of their own beneath it. */}
          <Col xs={12} xxl={7}>
            <div className="d-flex align-items-center gap-3">
              <Avatar name={person?.name} url={person?.photo_url} size={52} />

              <div className="min-w-0">
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {greeting ? `${greeting},` : ' '}
                </div>
                {/* The full name, not the first. This is an identity line -- the
                    one people read back when they raise a ticket about
                    themselves -- and "Tanvir!" is a greeting, not an identity. */}
                <div
                  className="fw-bold text-truncate"
                  style={{
                    fontFamily: 'Outfit, sans-serif',
                    fontSize: 'clamp(1rem, 2.2vw, 1.25rem)',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.2,
                  }}
                  title={title}>
                  {title}
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                  {person?.employee_id && (
                    <Badge bg="primary-subtle" text="primary-emphasis" className="font-monospace"
                           style={{ fontSize: '0.66rem' }}>
                      {person.employee_id}
                    </Badge>
                  )}
                  {person?.employment_status && (
                    <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.64rem' }}>
                      {person.employment_status}
                    </Badge>
                  )}
                  {person?.company && (
                    <span className="text-muted text-truncate" style={{ fontSize: '0.68rem' }}>
                      {person.company}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {facts.length > 0 && (
              <Row className="g-2 mt-1 ps-1">
                {facts.map((fact) => (
                  <Col xs={12} sm={6} xl={3} key={fact.label}>
                    <Fact icon={fact.icon} label={fact.label} value={fact.value} />
                  </Col>
                ))}
              </Row>
            )}
          </Col>

          <Col xs={12} xxl={5}>
            <div className="d-flex align-items-center gap-2 flex-wrap justify-content-xxl-end">
              <div className="d-flex align-items-center gap-2 px-3 py-2 rounded-3 me-auto me-xxl-0"
                   style={{ background: 'rgba(var(--bs-primary-rgb), 0.08)' }}>
                <IconifyIcon icon="solar:users-group-two-rounded-broken"
                             className="text-primary" style={{ width: 18, height: 18 }} />
                <div className="lh-sm">
                  <div className="fw-bold text-primary-emphasis" style={{ fontSize: '0.95rem' }}>
                    {typeof headcount === 'number' ? headcount : '—'}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.64rem' }}>
                    {headcount === 1 ? 'person in view' : 'people in view'}
                  </div>
                </div>
              </div>

              {refreshing && <Spinner animation="border" size="sm" className="text-muted" />}
              <HRQuickLinks companyId={filters?.company} />
              <HRReportsMenu tab={tab} filters={filters} />
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary d-flex align-items-center"
                title="Recompute every figure on this page, bypassing the server's cache"
                onClick={onRefresh}>
                <IconifyIcon icon="solar:refresh-broken" />
              </button>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default HRHeaderBar
