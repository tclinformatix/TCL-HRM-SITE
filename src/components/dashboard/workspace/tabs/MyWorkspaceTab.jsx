'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatTile from '@/components/dashboard/StatTile'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import MyAttendanceReport from './MyAttendanceReport'
import MyCalendar from './MyCalendar'
import MyReportingLine from './MyReportingLine'

/**
 * My Workspace: the caller's own month.
 *
 * Replaces the 3,558-line employee dashboard, which fetched with inline
 * `fetch`, drew its own Chart.js charts and its own cards, and shared no code
 * with the rest of the app. Every tile here comes from the shared kit, and every
 * fetch from the shared hook, so the loading, empty, denied and error states are
 * the ones every other widget uses.
 *
 * The four tiles are deliberately the same four the old page led with -- leave
 * balance, attendance rate, present days, last salary -- because those are what
 * people open this page to check. Three of them now show a different number,
 * because three of them were wrong.
 */

const percent = (rate) => (rate === null || rate === undefined ? 'N/A' : `${rate.toFixed(1)}%`)

const money = (value) =>
  value === null || value === undefined
    ? '—'
    : new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)

const SummaryTiles = ({ data }) => {
  const attendance = data?.attendance || {}
  const leave = data?.leave || {}
  const pay = data?.pay || {}

  return (
    <Row className="g-2 mb-3">
      <Col xs={6} lg={3}>
        <StatTile
          label="Leave balance"
          value={leave.total_available ?? '—'}
          // The old tile said "days remaining" whether the number was a balance
          // or, for anyone with no balance row, the company's total entitlement.
          // Those are different claims and the backend now says which one it is.
          sub={leave.basis === 'entitlement' ? 'Annual entitlement (no balance opened)' : `Days left in ${leave.year}`}
          icon="solar:calendar-mark-broken"
          variant="info"
          href="/leave-management/leave-request"
        />
      </Col>
      <Col xs={6} lg={3}>
        <StatTile
          label="Attendance rate"
          value={percent(attendance.rate)}
          // "N/A" rather than 0% for a period that owed nothing. A month of
          // holidays is not a month of absence.
          sub={
            attendance.rate === null
              ? 'No working days in this period'
              : `${attendance.credited_days} of ${attendance.working_days} working days`
          }
          icon="solar:clock-circle-broken"
          variant={attendance.rate === null ? 'secondary' : attendance.rate >= 90 ? 'success' : 'warning'}
        />
      </Col>
      <Col xs={6} lg={3}>
        <StatTile
          label="Present days"
          value={(attendance.present ?? 0) + (attendance.late ?? 0) + (attendance.half_day ?? 0)}
          sub={`${attendance.absent ?? 0} absent · ${attendance.on_leave ?? 0} on leave`}
          icon="solar:user-check-broken"
          variant="primary"
          href="/attendance/attendance-records"
        />
      </Col>
      <Col xs={6} lg={3}>
        <StatTile
          label="Last salary"
          value={pay.has_record ? money(pay.net_salary) : '—'}
          sub={pay.has_record ? `${pay.pay_period || 'Paid'} · ${pay.payment_date}` : 'No payment recorded yet'}
          icon="solar:wallet-money-broken"
          variant="success"
        />
      </Col>
    </Row>
  )
}

const DataQualityNote = ({ attendance }) => {
  const gaps = []
  if (attendance?.unscheduled_days) {
    gaps.push(`${attendance.unscheduled_days} day(s) with no work schedule on record`)
  }
  if (attendance?.unrecorded_days) {
    gaps.push(`${attendance.unrecorded_days} working day(s) with no attendance recorded`)
  }
  if (!gaps.length) return null

  // Surfaced rather than absorbed. Folding either of these into the percentage
  // turns a data-entry gap into a performance figure.
  return (
    <div className="d-flex align-items-start gap-2 px-3 py-2 mb-3 rounded-3 bg-warning-subtle text-warning-emphasis">
      <IconifyIcon icon="solar:info-circle-bold" className="fs-16 mt-1 flex-shrink-0" />
      <div style={{ fontSize: '0.78rem' }}>
        <span className="fw-semibold">Not counted in your rate: </span>
        {gaps.join(' · ')}. Ask HR if this looks wrong.
      </div>
    </div>
  )
}

const RequestRow = ({ row }) => (
  <div className="d-flex align-items-center gap-3 px-3 py-2 border-bottom">
    <Badge bg="secondary-subtle" text="secondary-emphasis" className="flex-shrink-0"
           style={{ fontSize: '0.68rem' }}>
      {row.state}
    </Badge>
    <div className="min-w-0 flex-grow-1">
      <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>{row.title}</div>
      <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
        {[row.label, row.subtitle].filter(Boolean).join(' · ')}
      </div>
    </div>
    <Link href={row.deep_link} className="btn btn-sm btn-outline-secondary flex-shrink-0">Open</Link>
  </div>
)

const MyRequests = ({ filters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/me/requests/',
    params: filters,
    refreshSeconds: 120,
  })

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:posts-carousel-vertical-broken" className="text-primary fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Waiting on someone else</span>
          {data?.total > 0 && <Badge bg="primary">{data.total}</Badge>}
        </div>
        <WidgetBoundary
          bare
          minHeight={110}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !(data?.rows || []).length}
          emptyMessage="Nothing outstanding"
          emptyHint="Leave, loan and advance requests you submit appear here until they are decided."
          onRetry={refetch}>
          <>{(data?.rows || []).map((row) => <RequestRow key={`${row.kind}-${row.record_id}`} row={row} />)}</>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const MyWorkspaceTab = ({ tab, filters }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  const summary = useDashboardQuery({
    endpoint: '/api/dashboard/me/summary/',
    params: filters,
    enabled: Boolean(widgets['me.summary']),
    refreshSeconds: widgets['me.summary']?.refresh_seconds || 120,
    refreshOnFocus: true,
  })

  return (
    <>
      <WidgetBoundary
        status={summary.status}
        error={summary.error}
        minHeight={120}
        onRetry={summary.refetch}>
        <>
          <SummaryTiles data={summary.data} />
          <DataQualityNote attendance={summary.data?.attendance} />
        </>
      </WidgetBoundary>

      <Row className="g-3">
        <Col xs={12} xl={7}>
          {widgets['me.calendar'] && <MyCalendar widget={widgets['me.calendar']} />}
        </Col>
        <Col xs={12} xl={5}>
          {widgets['me.requests'] && <MyRequests filters={filters} />}
          {widgets['me.org_graph'] && (
            <CollapsibleDashboardSection title="My reporting line" defaultOpen={false}>
              <MyReportingLine />
            </CollapsibleDashboardSection>
          )}
        </Col>
      </Row>

      {/* The personal month, day by day -- what `/dashboards/my-attendance-report`
          used to be. Collapsed by default: it is a long table and the tiles above
          already answer the question most readers open the tab with. */}
      {widgets['me.attendance_report'] && (
        <CollapsibleDashboardSection title="My attendance report" defaultOpen={false}>
          <MyAttendanceReport widget={widgets['me.attendance_report']} />
        </CollapsibleDashboardSection>
      )}
    </>
  )
}

export default MyWorkspaceTab
