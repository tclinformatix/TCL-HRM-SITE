'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme, fmtCompact } from '@/components/dashboard/dashboardHelpers'
import { Avatar, Fact, greetingFor } from '../IdentityBits'
import FinanceReportsMenu from './FinanceReportsMenu'
import { amount } from './financeAnalytics'
import { moneyTone } from './financeVisuals'

/**
 * Who is looking, at which book, as at when -- and every statement they can
 * download.
 *
 * The HR page's twin, and deliberately the same shape so a reader moving
 * between the two analytics pages does not have to relearn where anything is.
 * What differs is the right-hand summary: HR shows a headcount because that is
 * the population under discussion, and finance shows the RESULT because that is
 * the one number somebody wants before they have read anything else.
 *
 * ## The as-at line is not decoration
 *
 * Position figures are as at a date and performance figures cover a period, and
 * the page shows both at once. Every previous version of this tab left the
 * reader to work out which was which; stating both in the header is what makes
 * the tiles below unambiguous without repeating the caveat on each one.
 *
 * The clock is read once on mount rather than ticking -- "good morning" does
 * not need to be correct to the second, and a per-second interval on a page
 * with polling widgets is a re-render nobody asked for.
 */
const FinanceHeaderBar = ({
  tab, exportFilters, user, summary, period, refreshing, onRefresh,
}) => {
  const { cardBg, borderColor } = useChartTheme()

  // Rendered blank on the server and filled on mount: the hour is the client's,
  // and greeting from the server's clock is wrong for anybody in another zone.
  const [greeting, setGreeting] = useState('')
  useEffect(() => setGreeting(greetingFor(new Date())), [])

  const person = user?.employee || null
  const result = amount(summary?.performance?.result)
  const balances = summary?.position?.balances

  const facts = useMemo(() => ([
    { icon: 'solar:medal-ribbon-broken', label: 'Role', value: person?.designation },
    { icon: 'solar:buildings-3-broken', label: 'Company', value: person?.company },
    {
      icon: 'solar:calendar-date-broken',
      label: 'Period',
      value: period?.label || summary?.period?.label,
    },
    {
      icon: 'solar:calendar-mark-broken',
      label: 'As at',
      value: summary?.as_of,
    },
  ].filter((fact) => fact.value)), [person, period, summary])

  // No employee record behind the login -- a superuser or a service account.
  // A nullable profile is a real state here, not a defensive habit.
  const title = person?.name || user?.username || 'Finance & Accounting'

  return (
    <Card
      className="mb-3"
      style={{
        background:
          `linear-gradient(135deg, rgba(34,197,94,0.10) 0%, rgba(99,102,241,0.05) 45%, ${cardBg} 100%)`,
        borderColor,
      }}>
      <CardBody className="p-3">
        <Row className="g-3 align-items-center">
          {/* Split only at `xxl`, matching the HR bar: at `xl` the right-hand
              column cannot hold the result panel, Reports and Refresh without
              orphaning one onto its own line. */}
          <Col xs={12} xxl={7}>
            <div className="d-flex align-items-center gap-3">
              <Avatar name={person?.name} url={person?.photo_url} size={52} />

              <div className="min-w-0">
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {greeting ? `${greeting},` : ' '}
                </div>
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
                  {/* The ledger's own health, stated where it cannot be missed.
                      A page of figures drawn from a book that does not balance
                      needs to say so before the figures, not after them. */}
                  {balances !== undefined && (
                    <Badge
                      bg={balances ? 'success-subtle' : 'danger-subtle'}
                      text={balances ? 'success-emphasis' : 'danger-emphasis'}
                      style={{ fontSize: '0.64rem' }}>
                      {balances ? 'Ledger balances' : 'Ledger out of balance'}
                    </Badge>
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
              <div
                className="d-flex align-items-center gap-2 px-3 py-2 rounded-3 me-auto me-xxl-0"
                style={{ background: `rgba(var(--bs-${moneyTone(result)}-rgb), 0.08)` }}>
                <IconifyIcon
                  icon={result !== null && result < 0
                    ? 'solar:graph-down-broken'
                    : 'solar:graph-up-broken'}
                  className={`text-${moneyTone(result)}`}
                  style={{ width: 18, height: 18 }}
                />
                <div className="lh-sm">
                  <div className={`fw-bold text-${moneyTone(result)}-emphasis`}
                       style={{ fontSize: '0.95rem' }}>
                    {result === null ? '—' : fmtCompact(result)}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.64rem' }}>
                    result this period
                  </div>
                </div>
              </div>

              {/* Reports and Refresh travel together. Left to wrap
                  independently, a narrow viewport orphaned the refresh button
                  onto a line of its own under the menu, where it read as an
                  unrelated control rather than as the other half of a pair. */}
              <div className="d-flex align-items-center gap-2 flex-shrink-0">
                {refreshing && <Spinner animation="border" size="sm" className="text-muted" />}
                <FinanceReportsMenu tab={tab} filters={exportFilters} />
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-flex align-items-center"
                  title="Recompute every figure on this page, bypassing the server's cache"
                  onClick={onRefresh}>
                  <IconifyIcon icon="solar:refresh-broken" />
                </button>
              </div>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default FinanceHeaderBar
