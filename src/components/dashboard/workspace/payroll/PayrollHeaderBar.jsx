'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'
import { Avatar, Fact, greetingFor, tenureLabel } from '../IdentityBits'
import { PERIOD_DROPDOWN, periodOptions } from './payrollFilters'
import PayrollQuickLinks from './PayrollQuickLinks'
import PayrollReportsMenu from './PayrollReportsMenu'
import { compact } from './payrollAnalytics'

/**
 * Who is looking, which pay period they are looking at, and the two things
 * payroll reaches for that are not a number.
 *
 * Deliberately the same strip as `hr/HRHeaderBar`, down to the `Avatar` and `Fact`
 * components and the `xxl` split — the two analytics pages greet the same person
 * the same way, and a reader moving between them should not have to re-learn where
 * their own name is. What differs is the right-hand side, because the two pages are
 * opened for different reasons: HR's carries a headcount, this carries the pay
 * period and what it cost.
 *
 * ## The period selector lives HERE, not in the scope bar
 *
 * The shell's `ScopeBar` draws company, location, department and a date range. A
 * pay period is none of those: it is a payroll object with a name, a status and a
 * payment date, and no other tab has one. Putting it in the header rather than
 * three bands down is what makes the page's subject legible — every figure below
 * answers for the period named up here, and a selector buried mid-page invites the
 * reader to scroll past it and misread the whole screen.
 *
 * The status badge and the payment date travel with it for the same reason. "June
 * 2026" is ambiguous between a period that is open, one that is being processed
 * and one that closed months ago, and those are three different pages.
 *
 * ## The clock
 *
 * Read once on mount rather than ticking. "Good morning" does not need to be
 * correct to the second, and a per-second interval on a page with seven polling
 * widgets is a re-render nobody asked for. Rendered blank on the server and filled
 * on mount, because the hour is the client's — greeting from the server's clock is
 * wrong for anybody in another zone.
 */
const PayrollHeaderBar = ({
  tab, filters, user, period, gross, employees, periods = [],
  payPeriod, onPayPeriodChange, refreshing, onRefresh,
}) => {
  const { cardBg, borderColor } = useChartTheme()

  // Memoised for referential stability — the dropdown re-normalises its options
  // whenever the array identity changes, and `periods` is a fresh array on every
  // render of the tab above.
  const options = useMemo(() => periodOptions(periods), [periods])

  const [greeting, setGreeting] = useState('')
  useEffect(() => setGreeting(greetingFor(new Date())), [])

  const person = user?.employee || null

  const facts = useMemo(() => ([
    { icon: 'solar:medal-ribbon-broken', label: 'Role', value: person?.designation },
    { icon: 'solar:users-group-rounded-broken', label: 'Dept', value: person?.department },
    { icon: 'solar:map-point-broken', label: 'Site', value: person?.location },
    { icon: 'solar:calendar-date-broken', label: 'Tenure', value: tenureLabel(person?.tenure_months) },
  ].filter((fact) => fact.value)), [person])

  // No employee record behind the login — a superuser or a service account.
  // `HRMUser.employee_profile` is nullable, so this is a real state rather than a
  // defensive habit.
  const title = person?.name || user?.username || 'Payroll Analytics'

  return (
    <Card
      className="mb-3"
      style={{
        background: `linear-gradient(135deg, rgba(34,197,94,0.10) 0%, rgba(99,102,241,0.05) 45%, ${cardBg} 100%)`,
        borderColor,
      }}>
      <CardBody className="p-3">
        <Row className="g-3 align-items-center">
          {/* Split only at `xxl`, for the reason the HR strip documents: at `xl`
              the right-hand column cannot hold the period panel, Go to, Reports
              and Refresh, so Refresh alone wrapped and sat orphaned. Below `xxl`
              the identity takes full width and the controls get a clean row. */}
          <Col xs={12} xxl={6}>
            <div className="d-flex align-items-center gap-3">
              <Avatar name={person?.name} url={person?.photo_url} size={52} />

              <div className="min-w-0">
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {greeting ? `${greeting},` : ' '}
                </div>
                {/* The full name, not the first. This is an identity line — the
                    one people read back when they raise a ticket about
                    themselves — and "Tanvir!" is a greeting, not an identity. */}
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

          <Col xs={12} xxl={6}>
            <div className="d-flex flex-column gap-2">
              <div className="d-flex align-items-center gap-2 flex-wrap justify-content-xxl-end">
                {/* What the period cost, beside the period it belongs to. The one
                    figure that answers "why am I here" without scrolling. */}
                <div className="d-flex align-items-center gap-3 px-3 py-2 rounded-3 me-auto me-xxl-0"
                     style={{ background: 'rgba(var(--bs-success-rgb), 0.08)' }}>
                  <IconifyIcon icon="solar:wallet-money-broken"
                               className="text-success" style={{ width: 18, height: 18 }} />
                  <div className="lh-sm">
                    <div className="fw-bold text-success-emphasis" style={{ fontSize: '0.95rem' }}>
                      {gross === null || gross === undefined ? '—' : compact(gross)}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.64rem' }}>
                      gross{typeof employees === 'number'
                        ? ` · ${employees} ${employees === 1 ? 'person' : 'people'}`
                        : ''}
                    </div>
                  </div>
                </div>

                {refreshing && <Spinner animation="border" size="sm" className="text-muted" />}
                <PayrollQuickLinks companyId={filters?.company} />
                <PayrollReportsMenu tab={tab} filters={filters} />
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-flex align-items-center"
                  title="Recompute every figure on this page, bypassing the server's cache"
                  onClick={onRefresh}>
                  <IconifyIcon icon="solar:refresh-broken" />
                </button>
              </div>

              {/* The period the whole page answers for. Searchable, because
                  twelve period names is more than a reader wants to scan and the
                  one they came for is usually one they can name. Full width on a
                  phone — a fixed-width control truncated "September 2026" to
                  "September 20…" on the screens where the year matters most.

                  Clearing it means "current period", which is what an empty
                  `pay_period` filter already means to every provider on this tab —
                  so the placeholder is the state, not a prompt. */}
              {periods.length > 0 && (
                <div className="d-flex align-items-center gap-2 flex-wrap justify-content-xxl-end">
                  <div className="d-flex align-items-center gap-2 flex-grow-1 flex-xxl-grow-0"
                       style={{ minWidth: 0 }}>
                    <span className="text-muted text-nowrap" style={{ fontSize: '0.72rem' }}>
                      Pay period
                    </span>
                    <div className="flex-grow-1" style={{ minWidth: 170, maxWidth: 260 }}>
                      <UniversalSearchableDropdown
                        {...PERIOD_DROPDOWN}
                        name="pay_period"
                        options={options}
                        value={payPeriod}
                        placeholder="Current period"
                        emptyPlaceholder="No pay periods for this company"
                        onChange={(event) => onPayPeriodChange(event.target.value)}
                      />
                    </div>
                  </div>

                  {period && (
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <Badge bg={`${period.status_variant}-subtle`}
                             text={`${period.status_variant}-emphasis`}
                             style={{ fontSize: '0.64rem' }}>
                        {period.status}
                      </Badge>
                      <span className="text-muted" style={{ fontSize: '0.68rem' }}>
                        {period.start_date} to {period.end_date} · paid {period.payment_date}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default PayrollHeaderBar
