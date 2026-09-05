'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatTile from '@/components/dashboard/StatTile'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtAmount, fmtCompact, fmtInt } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'

/**
 * Payroll: where the period stands, what it cost, what is broken, what is next.
 *
 * Two things here are unlike the other tabs, and both come from the data rather
 * than from taste.
 *
 * **The company prompt.** A pay period belongs to a company, and two companies'
 * "June 2026" are different periods that share a name. When the reader holds
 * several companies and has picked none, every provider returns `needs_company`
 * and this tab renders one prompt instead of five zeroes. Summing them would
 * produce a total for a period that does not exist.
 *
 * **The deduction list is not sorted by size.** It is in the order payroll
 * applies the families, because the family that runs last is the one that goes
 * short when a salary cannot cover everything. Re-sorting it by magnitude would
 * make a prettier chart that answers a different question, which is why this is
 * a list with a share bar rather than a ranked chart.
 */

const money = (value) => fmtAmount(Number(value || 0))
const compact = (value) => fmtCompact(Number(value || 0))
const percent = (value) =>
  value === null || value === undefined ? 'N/A' : `${Number(value).toFixed(1)}%`

const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 99) return 'success'
  if (rate >= 80) return 'warning'
  return 'danger'
}

const SEVERITY_ICON = {
  danger: 'solar:danger-triangle-broken',
  warning: 'solar:clock-circle-broken',
}

/** The shared "pick a company" state, rendered identically by every widget. */
const CompanyPrompt = ({ data }) => (
  <Card className="mb-3 border-warning-subtle bg-warning-subtle">
    <CardBody className="d-flex align-items-start gap-2 py-3">
      <IconifyIcon icon="solar:buildings-3-broken" className="text-warning-emphasis fs-20 flex-shrink-0" />
      <div>
        <div className="fw-semibold text-warning-emphasis" style={{ fontSize: '0.85rem' }}>
          Choose a company to see payroll
        </div>
        <div className="text-body-secondary mt-1" style={{ fontSize: '0.78rem' }}>
          {data?.reason}
        </div>
      </div>
    </CardBody>
  </Card>
)

// ---------------------------------------------------------------------------

const PeriodSummary = ({ widget, filters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/payroll/summary/',
    params: filters,
    refreshSeconds: widget?.refresh_seconds || 120,
    refreshOnFocus: true,
  })

  if (data?.needs_company) return <CompanyPrompt data={data} />

  const totals = data?.totals || {}
  const disbursement = data?.disbursement || {}
  const coverage = data?.coverage || {}
  const period = data?.period

  // "Current period" is an empty filter that the provider resolves server-side,
  // but the payroll reports require an explicit `pay_period_id`. Handing the
  // export the period the response actually described is what stops the default
  // selection from producing a 400 on click.
  const exportFilters = { ...filters, pay_period: filters.pay_period || period?.id || '' }

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-20" />
            <div>
              <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>
                {period?.name || 'Pay period'}
              </div>
              {period && (
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {period.start_date} to {period.end_date} · paid {period.payment_date}
                </div>
              )}
            </div>
            {period && (
              <Badge bg={`${period.status_variant}-subtle`} text={`${period.status_variant}-emphasis`}>
                {period.status}
              </Badge>
            )}
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>

        <WidgetBoundary
          bare
          minHeight={120}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && data?.periods_exist === false}
          emptyMessage="No pay periods yet"
          emptyHint="Payroll analytics appear once a pay period exists for this company.">
          <>
            <Row className="g-2">
              <Col xs={6} lg={3}>
                <StatTile
                  label="Gross cost"
                  value={compact(totals.gross)}
                  sub={`${fmtInt(totals.employees || 0)} employees`}
                  icon="solar:banknote-2-broken"
                  variant="primary"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Deductions"
                  value={compact(totals.deductions)}
                  sub={`${money(totals.allowances)} allowances`}
                  icon="solar:minus-circle-broken"
                  variant="warning"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Net pay"
                  value={compact(totals.net)}
                  sub="What leaves the account"
                  icon="solar:hand-money-broken"
                  variant="success"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Disbursed"
                  value={percent(disbursement.rate)}
                  sub={`${fmtInt(disbursement.paid_count || 0)} paid · ${fmtInt(
                    disbursement.unpaid_count || 0,
                  )} not`}
                  icon="solar:check-circle-broken"
                  variant={rateVariant(disbursement.rate)}
                />
              </Col>
            </Row>

            {/* The number no existing screen shows: a payroll that ran for 340
                of 347 people looks finished from every other angle. */}
            {coverage.missing > 0 && (
              <div className="d-flex gap-2 mt-3 p-2 rounded-3 border border-warning-subtle bg-warning-subtle">
                <IconifyIcon icon="solar:user-cross-broken" className="text-warning-emphasis fs-18 flex-shrink-0" />
                <div style={{ fontSize: '0.76rem', lineHeight: 1.5 }}>
                  <span className="fw-semibold">
                    {fmtInt(coverage.missing)} of {fmtInt(coverage.expected)} employees have no
                    payroll record in this period.
                  </span>{' '}
                  {coverage.sample?.length > 0 && (
                    <span className="text-body-secondary">
                      {coverage.sample.slice(0, 4).map((row) => row.name).join(', ')}
                      {coverage.missing > 4 ? ` and ${coverage.missing - 4} more` : ''}.
                    </span>
                  )}
                  {/* On a historical period this number can be large and
                      surprising -- a company that has grown will show most of
                      its current staff as absent from an old month. The rule it
                      was counted by is what makes that readable rather than
                      alarming, so it is printed, not left in the API. */}
                  {coverage.basis && (
                    <div className="text-body-secondary mt-1" style={{ fontSize: '0.7rem' }}>
                      {coverage.basis}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

// ---------------------------------------------------------------------------

const PayrollExceptions = ({ widget, filters }) => {
  const [selected, setSelected] = useState(null)
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/payroll/exceptions/',
    params: filters,
    refreshSeconds: widget?.refresh_seconds || 120,
  })

  if (data?.needs_company) return null

  const groups = data?.groups || []
  // The chips select rather than navigate, which is what `AlertsPanel` was
  // built for. Merging every group's rows into one flat list was the obvious
  // first version and it was unreadable: a rejected ledger posting and an
  // employee with no record sat next to each other with nothing saying which
  // was which. The groups already arrive worst-first, so the default selection
  // is the most severe one.
  const active = groups.find((group) => group.key === selected) || groups[0]

  const chips = groups.map((group) => ({
    key: group.key,
    icon: SEVERITY_ICON[group.severity] || 'solar:info-circle-broken',
    label: group.label,
    value: fmtInt(group.count),
    variant: group.severity || 'warning',
    title: group.why,
    active: active?.key === group.key,
    onClick: () => setSelected(group.key),
  }))

  const rows = (active?.rows || []).map((row, index) => ({
    key: `${active.key}-${row.id ?? index}`,
    title: row.title,
    subtitle: row.subtitle,
    badge: row.amount ? money(row.amount) : undefined,
    badgeVariant: active.severity,
    note: row.note,
    noteVariant: active.severity === 'danger' ? 'danger' : 'warning',
  }))

  return (
    <WidgetBoundary status={status} error={error} minHeight={200} onRetry={refetch}>
      <AlertsPanel
        title="Payroll exceptions"
        icon="solar:shield-warning-broken"
        chips={chips}
        rows={rows}
        rowsLabel={active ? active.label : 'Needs a decision'}
        note={active?.why || null}
        emptyText="Nothing outstanding: every posting landed and every approved salary is paid."
      />
    </WidgetBoundary>
  )
}

// ---------------------------------------------------------------------------

const PeriodHistory = ({ widget, filters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/payroll/periods/',
    params: filters,
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  if (data?.needs_company) return null

  const periods = data?.periods || []
  const categories = periods.map((row) => row.name)

  return (
    <Card className="mb-3">
      <CardBody>
        <WidgetBoundary
          bare
          minHeight={260}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !periods.length}
          emptyMessage="No payroll history"
          emptyHint="A trend appears once this company has run payroll for a period.">
          <>
            <TrendChart
              title="Cost over time"
              icon="solar:chart-2-broken"
              categories={categories}
              series={[
                { name: 'Gross', data: periods.map((row) => row.gross), color: '#6366f1' },
                { name: 'Net paid out', data: periods.map((row) => row.paid_amount), color: '#22c55e' },
              ]}
              height={260}
              maxXLabels={6}
            />
            <div className="text-muted mt-2 mb-2" style={{ fontSize: '0.7rem' }}>
              {data?.basis}
            </div>
            <div className="table-responsive">
              <Table size="sm" hover className="mb-0 align-middle" style={{ fontSize: '0.78rem' }}>
                <thead>
                  <tr className="text-muted">
                    <th>Period</th>
                    <th className="text-end">People</th>
                    <th className="text-end">Gross</th>
                    <th className="text-end">Deductions</th>
                    <th className="text-end">Net</th>
                    <th className="text-end">Disbursed</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Newest first in the table, oldest first in the chart: a
                      trend reads forwards, a list reads most-recent-first. */}
                  {[...periods].reverse().map((row) => (
                    <tr key={row.id} className={row.is_selected ? 'table-active' : undefined}>
                      <td className="fw-semibold">{row.name}</td>
                      <td className="text-end">{fmtInt(row.employees)}</td>
                      <td className="text-end">{money(row.gross)}</td>
                      <td className="text-end text-warning-emphasis">{money(row.deductions)}</td>
                      <td className="text-end">{money(row.net)}</td>
                      <td className={`text-end text-${rateVariant(row.disbursement_rate)}`}>
                        {percent(row.disbursement_rate)}
                      </td>
                      <td>
                        <Badge bg={`${row.status_variant}-subtle`} text={`${row.status_variant}-emphasis`}>
                          {row.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

// ---------------------------------------------------------------------------

const DeductionWaterfall = ({ widget, filters }) => {
  const [open, setOpen] = useState(null)
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/payroll/deductions/',
    params: filters,
    refreshSeconds: widget?.refresh_seconds || 900,
  })

  if (data?.needs_company) return null

  const families = data?.families || []
  const exportFilters = {
    ...filters, pay_period: filters.pay_period || data?.period?.id || '',
  }
  const largest = families.reduce(
    (max, row) => Math.max(max, Number(row.total || 0)), 0,
  )

  return (
    <Row className="g-3 mb-3">
      <Col lg={7}>
        <Card className="h-100">
          <CardBody>
            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:sort-vertical-broken" className="text-primary fs-20" />
                <div>
                  <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Where the money went</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                    {data?.ordering_note}
                  </div>
                </div>
              </div>
              <WidgetExports widget={widget} filters={exportFilters} />
            </div>

            <WidgetBoundary
              bare
              minHeight={220}
              status={status}
              error={error}
              onRetry={refetch}
              isEmpty={status === 'ready' && !families.length}
              emptyMessage="Nothing was deducted"
              emptyHint="This period's records carry no deductions of any family.">
              <div className="d-flex flex-column gap-2">
                {families.map((family, index) => {
                  const share = largest ? (Number(family.total) / largest) * 100 : 0
                  const expanded = open === family.family
                  return (
                    <div key={family.family}>
                      <button
                        type="button"
                        onClick={() => setOpen(expanded ? null : family.family)}
                        aria-expanded={expanded}
                        className="btn btn-link text-decoration-none w-100 p-0 text-start">
                        <div className="d-flex align-items-center justify-content-between">
                          <span className="d-flex align-items-center gap-2" style={{ fontSize: '0.8rem' }}>
                            <span className="text-muted font-monospace" style={{ fontSize: '0.68rem' }}>
                              {index + 1}
                            </span>
                            <span className="fw-semibold text-body">{family.label}</span>
                          </span>
                          <span className="fw-semibold text-body" style={{ fontSize: '0.8rem' }}>
                            {money(family.total)}
                          </span>
                        </div>
                        <div className="progress mt-1" style={{ height: 6 }}>
                          <div
                            className="progress-bar bg-warning"
                            style={{ width: `${share}%` }}
                            role="presentation"
                          />
                        </div>
                      </button>
                      {expanded && (
                        <div className="ps-3 pt-2 d-flex flex-column gap-1">
                          {family.items.map((item) => (
                            <div
                              key={item.label}
                              className="d-flex justify-content-between text-body-secondary"
                              style={{ fontSize: '0.74rem' }}>
                              <span className="text-truncate">{item.label}</span>
                              <span className="font-monospace ms-2">{money(item.value)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>
      <Col lg={5}>
        {/* This one genuinely is a ranking, so it gets the ranked chart. */}
        <RankedBarChart
          title="Net pay by department"
          icon="solar:buildings-2-broken"
          data={(data?.by_department || []).map((row) => ({
            label: row.label,
            value: Number(row.value || 0),
          }))}
          color="#22c55e"
          height={300}
          emptyText="No departmental split for this period."
        />
      </Col>
    </Row>
  )
}

// ---------------------------------------------------------------------------

const Forecast = ({ widget, filters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/payroll/forecast/',
    params: filters,
    refreshSeconds: widget?.refresh_seconds || 900,
  })

  if (data?.needs_company) return null

  const estimate = data?.estimate
  const recovery = data?.committed_recovery || {}

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon="solar:graph-new-broken" className="text-primary fs-20" />
          <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
            {data?.next_period?.name ? `Next: ${data.next_period.name}` : 'Next period'}
          </div>
          <Badge bg="secondary-subtle" text="secondary-emphasis">Estimated</Badge>
        </div>

        <WidgetBoundary
          bare
          minHeight={140}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !estimate}
          emptyMessage="Nothing settled to forecast from"
          emptyHint={data?.reason}>
          <>
            <Row className="g-2">
              <Col xs={6} lg={3}>
                <StatTile
                  label="Base period"
                  value={compact(data?.base?.gross)}
                  sub={data?.base_period?.name || ''}
                  icon="solar:history-broken"
                  variant="secondary"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Estimated gross"
                  value={compact(estimate?.gross)}
                  sub={`${Number(estimate?.change) >= 0 ? '+' : ''}${money(estimate?.change)} vs base`}
                  icon="solar:banknote-2-broken"
                  variant={Number(estimate?.change) >= 0 ? 'warning' : 'success'}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Change"
                  value={percent(estimate?.change_percent)}
                  sub="On the base period"
                  icon="solar:transfer-horizontal-broken"
                  variant="info"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Committed recovery"
                  value={compact(recovery.total)}
                  sub="Loan and advance installments due"
                  icon="solar:card-recive-broken"
                  variant="primary"
                />
              </Col>
            </Row>

            <div className="table-responsive mt-3">
              <Table size="sm" className="mb-0 align-middle" style={{ fontSize: '0.78rem' }}>
                <tbody>
                  {(data?.adjustments || []).map((row) => (
                    <tr key={row.key}>
                      <td className="fw-semibold">{row.label}</td>
                      <td className="text-muted" style={{ fontSize: '0.72rem' }}>{row.basis}</td>
                      <td className="text-end">{fmtInt(row.count)}</td>
                      <td className={`text-end text-${row.direction === 'up' ? 'warning' : 'success'}-emphasis`}>
                        {row.direction === 'up' ? '+' : '-'}{money(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>

            {/* Shown, not buried. A forecast whose omissions are invisible gets
                read as complete, which is the failure this guards against. */}
            {data?.not_modelled?.length > 0 && (
              <div
                className="d-flex gap-2 mt-3 p-2 rounded-3 border border-secondary-subtle bg-secondary-subtle"
                style={{ fontSize: '0.72rem', lineHeight: 1.5 }}>
                <IconifyIcon icon="solar:info-circle-broken" className="text-secondary fs-16 flex-shrink-0" />
                <div>
                  <span className="fw-semibold">This estimate does not model: </span>
                  <ul className="mb-0 ps-3">
                    {data.not_modelled.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

// ---------------------------------------------------------------------------

const PayrollTab = ({ tab, filters, scope }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  // Period and department are this tab's own filters rather than the shell's:
  // no other tab has a pay period, and the department list depends on the
  // company chosen in the shell.
  const [payPeriod, setPayPeriod] = useState('')
  const [department, setDepartment] = useState('')

  const scoped = useMemo(
    () => ({ ...filters, department, pay_period: payPeriod }),
    [filters, department, payPeriod],
  )
  // The history is the same answer whichever period is selected, so it is
  // fetched without one -- otherwise changing the selector would refetch the
  // list that populates the selector.
  const history = useMemo(() => ({ ...filters, department }), [filters, department])

  // The same endpoint `PeriodHistory` reads, with the same params, so
  // `useDashboardQuery` serves both from one request and one cache entry. The
  // selector and the table cannot disagree about which periods exist.
  const periodOptions = useDashboardQuery({
    endpoint: '/api/dashboard/payroll/periods/',
    params: history,
    refreshSeconds: 600,
  })

  const departments = useMemo(() => {
    let all = scope?.departments || []
    if (filters?.company) {
      all = all.filter((row) => String(row.company_id) === String(filters.company))
    }
    if (filters?.location) {
      all = all.filter((row) => String(row.location_id) === String(filters.location))
    }
    // Same reasoning as the hierarchy board: a `CompanyDepartment` row exists
    // per location, so names repeat and de-duplicating by name would silently
    // pick one department's id.
    const counts = all.reduce((totals, row) => {
      totals[row.name] = (totals[row.name] || 0) + 1
      return totals
    }, {})
    const locationName = (id) =>
      (scope?.locations || []).find((row) => String(row.id) === String(id))?.name
    return all
      .map((row) => ({
        ...row,
        label: counts[row.name] > 1 && locationName(row.location_id)
          ? `${row.name} — ${locationName(row.location_id)}`
          : row.name,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [scope, filters?.company, filters?.location])

  const periods = periodOptions.data?.periods || []

  return (
    <div>
      {(periods.length > 0 || departments.length > 1) && (
        <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
          {periods.length > 0 && (
            <Form.Group className="d-flex align-items-center gap-2">
              <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>
                Pay period
              </Form.Label>
              <Form.Select
                size="sm"
                style={{ width: 220 }}
                value={payPeriod}
                onChange={(event) => setPayPeriod(event.target.value)}>
                <option value="">Current period</option>
                {[...periods].reverse().map((row) => (
                  <option key={row.id} value={row.id}>{row.name}</option>
                ))}
              </Form.Select>
            </Form.Group>
          )}
          {departments.length > 1 && (
            <Form.Group className="d-flex align-items-center gap-2">
              <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>
                Department
              </Form.Label>
              <Form.Select
                size="sm"
                style={{ width: 220 }}
                value={department}
                onChange={(event) => setDepartment(event.target.value)}>
                <option value="">All departments</option>
                {departments.map((row) => (
                  <option key={row.id} value={row.id}>{row.label}</option>
                ))}
              </Form.Select>
            </Form.Group>
          )}
        </div>
      )}

      {widgets['payroll.summary'] && (
        <PeriodSummary widget={widgets['payroll.summary']} filters={scoped} />
      )}

      <Row className="g-3 mb-3">
        {widgets['payroll.exceptions'] && (
          <Col lg={6}>
            <PayrollExceptions widget={widgets['payroll.exceptions']} filters={scoped} />
          </Col>
        )}
        {widgets['payroll.forecast'] && (
          <Col lg={6}>
            <Forecast widget={widgets['payroll.forecast']} filters={history} />
          </Col>
        )}
      </Row>

      {widgets['payroll.deductions'] && (
        <DeductionWaterfall widget={widgets['payroll.deductions']} filters={scoped} />
      )}

      {widgets['payroll.periods'] && (
        <PeriodHistory widget={widgets['payroll.periods']} filters={history} />
      )}
    </div>
  )
}

export default PayrollTab
