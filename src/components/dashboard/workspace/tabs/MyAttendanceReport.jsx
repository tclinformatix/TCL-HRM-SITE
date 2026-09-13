'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Form, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'

/**
 * My attendance report — the personal month, day by day.
 *
 * This replaces `/dashboards/my-attendance-report`, a 1,615-line page that
 * fetched with inline `fetch` and drew its own Chart.js charts. It is the last
 * widget the workspace was missing: `me.attendance_report` has been in the
 * manifest since the tab was built, permitted and pointing at a real endpoint,
 * with no component rendering it — so the tab silently offered less than the
 * page it replaced, which is why the old route could not be retired until now.
 *
 * No new endpoint. `attendance-records/my-monthly-report/` already exists, is
 * gated `analytics:view`, and resolves the employee from `request.user`, so it
 * is self-scoped by construction: there is no employee parameter to supply and
 * none to tamper with.
 *
 * **The month is required.** The endpoint returns 400 without a `month=YYYY-MM`
 * parameter, so the picker below always sends one and defaults to the current
 * month. The tab's own date range is deliberately not translated into it — a
 * range spanning three months has no single value to send, and quietly sending
 * the first or last of them would show a month the reader did not ask for.
 */

const STATUS_VARIANT = {
  present: 'success',
  late: 'warning',
  half_day: 'warning',
  on_leave: 'info',
  exchanged_leave: 'info',
  absent: 'danger',
  holiday: 'secondary',
}

const STATUS_LABEL = {
  present: 'Present',
  late: 'Late',
  half_day: 'Half day',
  on_leave: 'On leave',
  exchanged_leave: 'Exchanged leave',
  absent: 'Absent',
  holiday: 'Holiday',
}

/** `YYYY-MM` for a date, in local time — `toISOString` would shift the month at month ends. */
const monthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

const monthLabel = (key) => {
  const [year, month] = String(key || '').split('-')
  if (!year || !month) return key || ''
  return new Date(Number(year), Number(month) - 1, 1)
    .toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

/** The last twelve months, newest first. */
const recentMonths = () => {
  const now = new Date()
  return Array.from({ length: 12 }, (_, offset) =>
    monthKey(new Date(now.getFullYear(), now.getMonth() - offset, 1)))
}

const Tile = ({ label, value, variant = 'secondary' }) => (
  <div className="d-flex flex-column align-items-center px-2 py-1">
    <span className={`fw-semibold text-${variant}`} style={{ fontSize: '1.05rem' }}>{value}</span>
    <span className="text-muted text-uppercase" style={{ fontSize: '0.62rem', letterSpacing: '0.03em' }}>
      {label}
    </span>
  </div>
)

const MyAttendanceReport = ({ widget }) => {
  const months = useMemo(recentMonths, [])
  const [month, setMonth] = useState(months[0])

  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/service_attendance/attendance-records/my-monthly-report/',
    params: { month },
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const summary = data?.summary || {}
  const time = data?.time_summary || {}
  const rows = data?.detailed_attendance || []

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom flex-wrap">
          <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>My attendance report</span>
          {summary.attendance_percentage && (
            <Badge bg="primary-subtle" text="primary-emphasis">
              {summary.attendance_percentage}
            </Badge>
          )}
          <Form.Select
            size="sm"
            className="ms-auto"
            style={{ width: 170 }}
            value={month}
            aria-label="Month"
            onChange={(event) => setMonth(event.target.value)}>
            {months.map((key) => (
              <option key={key} value={key}>{monthLabel(key)}</option>
            ))}
          </Form.Select>
        </div>

        <WidgetBoundary
          bare
          minHeight={200}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage="Nothing recorded this month"
          emptyHint="Days appear here once attendance has been synced or entered."
          onRetry={refetch}>
          <>
            <div className="d-flex flex-wrap justify-content-between border-bottom px-2 py-2">
              <Tile label="Working days" value={summary.working_days ?? '—'} />
              <Tile label="Present" value={summary.present_days ?? '—'} variant="success" />
              <Tile label="Late" value={summary.late_days ?? '—'} variant="warning" />
              <Tile label="Half day" value={summary.half_days ?? '—'} variant="warning" />
              <Tile label="On leave" value={summary.on_leave_days ?? '—'} variant="info" />
              <Tile label="Absent" value={summary.absent_days ?? '—'} variant="danger" />
              {/* A day with no record is not an absence. The endpoint counts the
                  two separately and so does this strip. */}
              <Tile label="No record" value={summary.no_record_days ?? '—'} variant="secondary" />
              <Tile label="Hours" value={time.total_worked_hours ?? '—'} />
              <Tile label="Overtime" value={time.total_overtime_hours ?? '—'} variant="info" />
            </div>

            <div className="table-responsive" style={{ maxHeight: 420, overflowY: 'auto' }}>
              <Table hover size="sm" className="mb-0 align-middle">
                <thead className="table-light position-sticky top-0">
                  <tr style={{ fontSize: '0.72rem' }}>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Status</th>
                    <th className="text-center">In</th>
                    <th className="text-center">Out</th>
                    <th className="text-end">Hours</th>
                    <th className="text-end">Overtime</th>
                    <th className="text-end">Late (min)</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '0.76rem' }}>
                  {rows.map((row) => (
                    <tr key={row.date}>
                      <td className="text-nowrap">{row.date}</td>
                      <td className="text-muted">{row.weekday}</td>
                      <td>
                        <Badge bg={`${STATUS_VARIANT[row.status] || 'secondary'}-subtle`}
                               text={`${STATUS_VARIANT[row.status] || 'secondary'}-emphasis`}>
                          {STATUS_LABEL[row.status] || row.status || '—'}
                        </Badge>
                      </td>
                      <td className="text-center text-nowrap">{row.clock_in}</td>
                      <td className="text-center text-nowrap">{row.clock_out}</td>
                      <td className="text-end">{row.total_worked_hours}</td>
                      <td className="text-end">{row.overtime_hours}</td>
                      <td className="text-end">{row.late_minutes || 0}</td>
                      <td className="text-muted" style={{ maxWidth: 220 }}>
                        {row.holiday_info?.name || row.notes || ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>

            <div className="px-3 py-2 border-top d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                {data?.report_period
                  ? `${data.report_period.start_date} to ${data.report_period.end_date} · ${data.report_period.total_days} days`
                  : ''}
              </span>
              {widget?.drilldown && (
                <Link href={widget.drilldown} className="text-decoration-none"
                      style={{ fontSize: '0.74rem' }}>
                  Open attendance records →
                </Link>
              )}
            </div>
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default MyAttendanceReport
