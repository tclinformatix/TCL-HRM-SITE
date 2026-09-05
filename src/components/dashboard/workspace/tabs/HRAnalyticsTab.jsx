'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatTile from '@/components/dashboard/StatTile'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import { fmtInt } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import HierarchyBoard from './HierarchyBoard'

/**
 * HR Analytics: workforce, attendance health, leave and data quality.
 *
 * Replaces a 4,519-line page that fetched with inline `fetch`, drew its own
 * Chart.js charts, and carried ~160 lines of commented-out duplicate fetchers.
 * Nothing here computes a number: every figure arrives from a provider that
 * scoped its own queryset, so the page cannot disagree with the API about who
 * was counted.
 *
 * The download buttons generate nothing either. Each is an existing report in
 * one of the four workforce hubs, and the manifest decides which of them the
 * reader may run -- export permission belongs to the report, not to this tab,
 * so somebody who may read attendance on screen but not walk out with the
 * register sees no button rather than a 403 on click. The attendance summary
 * behind that button is built from the same `attendance_math` module as the
 * cards above it, so the PDF and the screen cannot disagree.
 */

/** A header strip carrying a title and, when the manifest allows one, an export menu. */
const WidgetHeader = ({ icon, iconClass, title, widget, filters, children }) => (
  <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
    {icon && <IconifyIcon icon={icon} className={`${iconClass || 'text-primary'} fs-18`} />}
    <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>{title}</span>
    {children}
    <div className="ms-auto">
      <WidgetExports widget={widget} filters={filters} />
    </div>
  </div>
)

const percent = (rate) => (rate === null || rate === undefined ? 'N/A' : `${rate.toFixed(1)}%`)

const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 95) return 'success'
  if (rate >= 85) return 'warning'
  return 'danger'
}

const WorkforceCards = ({ filters, widget }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/workforce/summary/',
    params: filters,
    refreshSeconds: 900,
  })

  const headcount = data?.headcount || {}
  const movement = data?.movement || {}

  return (
    <WidgetBoundary status={status} error={error} minHeight={110} onRetry={refetch}>
      <>
      <WidgetHeader icon="solar:users-group-rounded-broken" title="Workforce"
                    widget={widget} filters={filters} />
      <Row className="g-2">
        <Col xs={6} lg={3}>
          <StatTile
            label="Employed"
            value={headcount.employed ?? '—'}
            sub={`${headcount.total_on_file ?? 0} on file`}
            icon="solar:users-group-rounded-broken"
            variant="primary"
            href="/employees"
          />
        </Col>
        <Col xs={6} lg={3}>
          <StatTile
            label="Joiners"
            value={movement.joiners ?? '—'}
            sub="In this period"
            icon="solar:user-plus-broken"
            variant="success"
          />
        </Col>
        <Col xs={6} lg={3}>
          <StatTile
            label="Leavers"
            value={movement.leavers ?? '—'}
            sub="Resigned, terminated or retired"
            icon="solar:user-minus-broken"
            variant="danger"
          />
        </Col>
        <Col xs={6} lg={3}>
          <StatTile
            label="Net change"
            value={movement.net === undefined ? '—' : (movement.net > 0 ? `+${movement.net}` : movement.net)}
            // The backend labels this a count, not a turnover rate: there is no
            // headcount history to average, so a rate would be invented.
            sub={movement.basis || ''}
            icon="solar:transfer-horizontal-broken"
            variant={movement.net >= 0 ? 'info' : 'warning'}
          />
        </Col>
      </Row>
      </>
    </WidgetBoundary>
  )
}

const AttendanceCards = ({ filters, widget }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/attendance/summary/',
    params: filters,
    refreshSeconds: 300,
  })

  const totals = data?.totals || {}
  const quality = data?.data_quality || {}

  return (
    <WidgetBoundary status={status} error={error} minHeight={110} onRetry={refetch}>
      <>
      <WidgetHeader icon="solar:calendar-broken" title="Attendance health"
                    widget={widget} filters={filters} />
        <Row className="g-2">
          <Col xs={6} lg={3}>
            <StatTile
              label="Attendance rate"
              // A rate over a period that was barely recorded is not a finding
              // about the workforce, it is a finding about the attendance sync.
              // Showing it in red as though it were a performance problem is
              // the misreading this guards against.
              value={quality.coverage_is_low ? 'Low data' : percent(totals.rate)}
              sub={
                totals.rate === null
                  ? 'No working days in this period'
                  : quality.coverage_is_low
                    ? `${percent(totals.rate)} over only ${percent(quality.coverage)} of owed days`
                    : `${totals.credited_days} of ${totals.working_days} owed days`
              }
              icon="solar:clock-circle-broken"
              variant={quality.coverage_is_low ? 'secondary' : rateVariant(totals.rate)}
            />
          </Col>
          <Col xs={6} lg={3}>
            <StatTile
              label="Absent"
              value={totals.absent ?? '—'}
              sub="Recorded absences"
              icon="solar:user-cross-broken"
              variant="danger"
              href="/attendance/attendance-records"
            />
          </Col>
          <Col xs={6} lg={3}>
            <StatTile
              label="Late"
              value={totals.late ?? '—'}
              sub={`${totals.half_day ?? 0} half days`}
              icon="solar:alarm-broken"
              variant="warning"
            />
          </Col>
          <Col xs={6} lg={3}>
            <StatTile
              label="On leave"
              value={totals.on_leave ?? '—'}
              sub="Counted as met, not absent"
              icon="solar:suitcase-tag-broken"
              variant="info"
            />
          </Col>
        </Row>

        {(quality.unrecorded_days > 0 || quality.employees_without_schedule > 0) && (
          // Named, never folded into the rate. Both are gaps in what was
          // recorded, and a percentage that absorbs them reports a data-entry
          // problem as a performance one.
          <div className="d-flex align-items-start gap-2 px-3 py-2 mt-2 rounded-3 bg-warning-subtle text-warning-emphasis">
            <IconifyIcon icon="solar:info-circle-bold" className="fs-16 mt-1 flex-shrink-0" />
            <div style={{ fontSize: '0.78rem' }}>
              <span className="fw-semibold">
                {quality.coverage_is_low
                  ? 'Attendance is largely unrecorded for this period. '
                  : 'Excluded from the rate: '}
              </span>
              {[
                quality.unrecorded_days ? `${quality.unrecorded_days} owed day(s) with no attendance record` : null,
                quality.employees_without_schedule ? `${quality.employees_without_schedule} employee(s) with no work schedule` : null,
              ].filter(Boolean).join(' · ')}.
              {quality.coverage_is_low && ' Treat the rate as unreliable until the records are in.'}
            </div>
          </div>
        )}
      </>
    </WidgetBoundary>
  )
}

const AttendanceByGroup = ({ filters, widget }) => {
  const [by, setBy] = useState('department')
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/attendance/breakdown/',
    params: { ...filters, by },
    refreshSeconds: 600,
  })

  const rows = data?.rows || []
  const worst = rows.filter((row) => row.rate !== null)
  const ceiling = Math.max(100, ...worst.map((row) => row.rate || 0))

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom">
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Attendance by group</span>
          <div className="d-flex align-items-center gap-2">
            <Form.Select size="sm" style={{ width: 150 }} value={by}
                         onChange={(event) => setBy(event.target.value)}>
              <option value="department">By department</option>
              <option value="location">By location</option>
            </Form.Select>
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>
        <WidgetBoundary
          bare
          minHeight={160}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage="Nothing to compare"
          onRetry={refetch}>
          <div className="p-3 d-flex flex-column gap-2">
            {rows.map((row) => (
              <div key={row.key}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-truncate" style={{ fontSize: '0.78rem' }}>{row.key}</span>
                  <span className="d-flex align-items-center gap-2">
                    <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                      {row.employees} people
                    </span>
                    <span className={`fw-semibold text-${rateVariant(row.rate)}`}
                          style={{ fontSize: '0.8rem' }}>
                      {row.rate_display}
                    </span>
                  </span>
                </div>
                <div className="progress" style={{ height: 6 }}>
                  {/* A group with no owed days gets no bar at all rather than a
                      zero-length one, which would read as the worst score. */}
                  {row.rate !== null && (
                    <div
                      className={`progress-bar bg-${rateVariant(row.rate)}`}
                      style={{ width: `${Math.min((row.rate / ceiling) * 100, 100)}%` }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const WhoIsOff = ({ filters, widget }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/leave/summary/',
    params: filters,
    refreshSeconds: 300,
  })

  const people = data?.people || []

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:suitcase-tag-broken" className="text-info fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Who is off</span>
          {data && <Badge bg="info">{data.on_leave_today}</Badge>}
          <span className="ms-auto text-muted" style={{ fontSize: '0.72rem' }}>
            {data ? `${data.pending_requests} pending · ${data.starting_within_7_days} starting this week` : ''}
          </span>
          <WidgetExports widget={widget} filters={filters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={140}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !people.length}
          emptyMessage="Everyone is in"
          emptyHint="People currently on approved leave appear here."
          onRetry={refetch}>
          <>
            {people.slice(0, 12).map((person) => (
              <div key={person.employee_id} className="d-flex align-items-center gap-3 px-3 py-2 border-bottom">
                <div className="min-w-0 flex-grow-1">
                  <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>
                    {person.name}
                  </div>
                  <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                    {[person.department, person.leave_type].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <span className="text-muted flex-shrink-0" style={{ fontSize: '0.72rem' }}>
                  back {person.returns_on}
                </span>
              </div>
            ))}
            {people.length > 12 && (
              <div className="px-3 py-2 text-center">
                <Link href="/leave-management/leave-request" className="small">
                  See all {people.length}
                </Link>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

/**
 * Workforce composition — headcount split by one dimension.
 *
 * `hr.workforce_breakdown` has been in the manifest since this tab was built,
 * permitted and backed by a working provider, with nothing rendering it. A
 * widget that exists in the catalogue and nowhere on screen is worse than an
 * absent one: it is counted as delivered, its export is offered in the manifest,
 * and nobody can reach either.
 *
 * The provider labels an employee with no department, designation or location
 * as "Unassigned" rather than dropping them, so the bars sum to headcount --
 * the endpoint this workspace replaces silently lost those people from every
 * ranking with no total to notice it against.
 */
const WorkforceComposition = ({ filters, widget }) => {
  const [by, setBy] = useState('department')
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/workforce/breakdown/',
    params: { ...filters, by },
    refreshSeconds: 900,
  })

  const rows = (data?.rows || []).map((row) => ({ label: row.key, value: row.value }))

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary fs-18" />
            <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Workforce composition</span>
            {data && <Badge bg="primary-subtle" text="primary-emphasis">{data.total}</Badge>}
          </div>
          <div className="d-flex align-items-center gap-2">
            <Form.Select size="sm" style={{ width: 160 }} value={by}
                         onChange={(event) => setBy(event.target.value)}>
              <option value="department">By department</option>
              <option value="location">By location</option>
              <option value="designation">By designation</option>
              <option value="status">By status</option>
            </Form.Select>
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>
        <WidgetBoundary
          bare
          minHeight={200}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage="Nobody to group"
          emptyHint="Employees appear here once they are in your scope."
          onRetry={refetch}>
          <div className="p-2">
            <RankedBarChart
              title=""
              data={rows.slice(0, 12)}
              color="#0ea5e9"
              height={280}
              valueFormatter={fmtInt}
              labelFormatter={fmtInt}
              emptyText="Nobody to group."
            />
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const RecordsNeedingAttention = ({ filters, widget }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/data-quality/',
    params: filters,
    refreshSeconds: 900,
  })

  const issues = data?.issues || []
  const integrity = data?.integrity || {}

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Records needing attention</span>
          <span className="ms-auto text-muted" style={{ fontSize: '0.72rem' }}>
            {data ? `${data.population} employees checked` : ''}
          </span>
          <WidgetExports widget={widget} filters={filters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={140}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !issues.length && !integrity.cycles}
          emptyMessage="Nothing outstanding"
          emptyHint="Missing profiles, schedules and broken reporting lines appear here."
          onRetry={refetch}>
          <>
            {issues.map((issue) => (
              <Link
                key={issue.key}
                href={issue.action}
                className="d-flex align-items-center gap-3 px-3 py-2 border-bottom text-decoration-none text-body">
                <Badge bg="warning-subtle" text="warning-emphasis" className="flex-shrink-0"
                       style={{ minWidth: 40, fontSize: '0.72rem' }}>
                  {issue.count}
                </Badge>
                <div className="min-w-0 flex-grow-1">
                  <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>
                    {issue.label}
                  </div>
                  <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                    {issue.why}
                  </div>
                </div>
              </Link>
            ))}
            {integrity.checked && (
              <div className="px-3 py-2 text-muted" style={{ fontSize: '0.74rem' }}>
                Reporting lines: {integrity.cycles} cycle(s),{' '}
                {integrity.without_reporting_line} employee(s) with no line.
                {integrity.cycles > 0 && (
                  <span className="text-danger fw-semibold">
                    {' '}A cycle stops approvals walking the chain.
                  </span>
                )}
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const HRAnalyticsTab = ({ tab, filters, scope }) => {
  // A Map rather than a Set: each widget carries the export menu the manifest
  // built for it, and that menu is per-widget -- the attendance cards offer the
  // attendance reports, the data-quality panel offers profile completeness and
  // the approval workload. Passing only the keys, as this did, meant the tab
  // could tell whether a widget was permitted but not what it could download.
  const widgets = useMemo(
    () => new Map((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )
  const widget = (key) => widgets.get(key)

  return (
    <>
      {widgets.has('hr.workforce_summary') && (
        <div className="mb-3">
          <WorkforceCards filters={filters} widget={widget('hr.workforce_summary')} />
        </div>
      )}
      {widgets.has('hr.attendance_summary') && (
        <div className="mb-3">
          <AttendanceCards filters={filters} widget={widget('hr.attendance_summary')} />
        </div>
      )}

      <Row className="g-3">
        <Col xs={12} xl={6}>
          {widgets.has('hr.attendance_breakdown') && (
            <AttendanceByGroup filters={filters} widget={widget('hr.attendance_breakdown')} />
          )}
          {widgets.has('hr.leave_summary') && (
            <WhoIsOff filters={filters} widget={widget('hr.leave_summary')} />
          )}
        </Col>
        <Col xs={12} xl={6}>
          {widgets.has('hr.data_quality') && (
            <RecordsNeedingAttention filters={filters} widget={widget('hr.data_quality')} />
          )}
          {widgets.has('hr.workforce_breakdown') && (
            <WorkforceComposition filters={filters}
                                  widget={widget('hr.workforce_breakdown')} />
          )}
        </Col>
      </Row>

      {widgets.has('hr.hierarchy') && (
        <HierarchyBoard filters={filters} scope={scope}
                        widget={widget('hr.hierarchy')} />
      )}
    </>
  )
}

export default HRAnalyticsTab
