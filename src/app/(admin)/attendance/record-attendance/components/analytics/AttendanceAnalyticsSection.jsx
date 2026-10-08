'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import AlertsPanel from '@/components/dashboard/AlertsPanel'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import RateBar from '@/components/dashboard/RateBar'
import StatTile from '@/components/dashboard/StatTile'
import StatusDonut from '@/components/dashboard/StatusDonut'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtDuration, fmtInt, fmtMinutes, fmtPercent } from '@/components/dashboard/dashboardHelpers'

import { guideAnchor } from '@/guidance/anchor'
import {
  buildAttentionChips,
  buildKpiTiles,
  confidenceNote,
  links,
  statusMeta,
} from './attendanceAnalyticsConfig'

/** How many departments the absence ranking draws before the labels stop fitting. */
const MAX_RANKED_DEPARTMENTS = 8

/**
 * The attendance analytics strip above the records table.
 *
 * Purely presentational — it renders whatever `/attendance-records/analytics/`
 * returned and owns no fetching, so the numbers on screen are the numbers the
 * server computed and there is no second, browser-side arithmetic to disagree
 * with them. (The panel this replaces built its department chart in the browser
 * from the current page of table rows and labelled it company-wide.)
 *
 * Every element is composed from the shared kit in `@/components/dashboard/`, so
 * the same layout can be reused by any other module's dashboard.
 */
const AttendanceAnalyticsSection = ({
  guideId,
  analytics,
  loading = false,
  open,
  onToggle,
  selectedStatus = '',
  onStatusChange,
  companyId,
  date,
  locationId,
  departmentId,
}) => {
  const day = analytics?.day
  const headcount = analytics?.headcount
  const rates = analytics?.rates
  const hours = analytics?.hours
  const coverage = analytics?.coverage
  const punctuality = analytics?.punctuality

  const hasData = !!analytics && !!headcount

  const kpiTiles = useMemo(
    () => (hasData ? buildKpiTiles({ headcount, rates, hours, companyId, date }) : []),
    [hasData, headcount, rates, hours, companyId, date],
  )

  const composition = useMemo(
    () =>
      (analytics?.status_breakdown || []).map((row) => {
        const meta = statusMeta(row.status)
        return {
          key: row.status,
          label: meta.label,
          value: row.count,
          color: meta.color,
          onClick: () => onStatusChange?.(row.status),
        }
      }),
    [analytics, onStatusChange],
  )

  const donutData = useMemo(
    () =>
      (analytics?.status_breakdown || []).map((row) => ({
        label: statusMeta(row.status).label,
        value: row.count,
        color: statusMeta(row.status).color,
      })),
    [analytics],
  )

  const trend = useMemo(() => {
    const rows = analytics?.trend || []
    return {
      categories: rows.map((row) => row.date.slice(5)), // MM-DD keeps the axis readable
      series: [
        {
          name: 'Attendance rate',
          data: rows.map((row) => (row.attendance_rate === null ? 0 : row.attendance_rate)),
          color: '#10b981',
        },
      ],
    }
  }, [analytics])

  /**
   * Top departments by absence.
   *
   * Rolled up by *name* first. Departments are per-project here, so one company has
   * 84 department rows in which "Civil Engineering" appears fourteen times and
   * "Driver & Operator" thirteen — charting them raw drew the same label over and
   * over with a bar of 1 next to each. Someone asking "which department has the most
   * absences" means the function, not the project instance; the per-row detail is
   * still in the payload and in the table below.
   *
   * Then capped, because a horizontal bar is only legible while its label has room.
   */
  const rankedDepartments = useMemo(() => {
    const byName = new Map()
    for (const row of analytics?.department_breakdown || []) {
      if (!row.absent) continue
      byName.set(row.name, (byName.get(row.name) || 0) + row.absent)
    }
    return [...byName.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
  }, [analytics])

  const absenceByDepartment = rankedDepartments.slice(0, MAX_RANKED_DEPARTMENTS)
  const departmentChartHeight = Math.max(260, absenceByDepartment.length * 34 + 70)
  const hiddenDepartments = rankedDepartments.length - absenceByDepartment.length

  /**
   * A few derived figures worth stating in words next to the composition bar.
   *
   * Every duration goes through `fmtDuration`: working time is stored as decimal
   * hours, but "0.69h" is not a length of time anyone recognises — it is 41 minutes.
   */
  const glance = useMemo(() => {
    if (!hasData) return []
    return [
      {
        key: 'avg_hours',
        label: 'Avg worked',
        value: fmtDuration(hours.avg_workhours),
        icon: 'solar:clock-circle-broken',
        variant: 'primary',
      },
      {
        key: 'standard',
        label: 'Standard day',
        value: fmtDuration(hours.standard_work_hours),
        icon: 'solar:calendar-mark-broken',
        variant: 'secondary',
      },
      {
        key: 'punctuality',
        label: 'On time',
        value: rates.punctuality_rate === null ? '—' : `${rates.punctuality_rate}%`,
        icon: 'solar:check-circle-broken',
        variant: 'success',
      },
      {
        key: 'avg_late',
        label: 'Avg lateness',
        value: punctuality.late_count ? fmtMinutes(punctuality.avg_late_minutes) : '—',
        icon: 'solar:alarm-broken',
        variant: 'warning',
      },
    ]
  }, [hasData, hours, rates, punctuality])

  /**
   * Which list the "needs attention" panel is showing. A chip carrying a `listKey`
   * selects its own list rather than navigating — a bare count ("184 short days")
   * is not actionable when it names nobody and clicking it does nothing.
   */
  const [attentionList, setAttentionList] = useState('late')

  // Back to the default list whenever the day changes. The selection is about one
  // day's rows, so carrying it over meant landing on a new date already showing a
  // list nobody chose for it — which is how "the late arrivals stopped appearing on
  // older dates" happened.
  useEffect(() => {
    setAttentionList('late')
  }, [day?.date])

  const rawChips = useMemo(
    () =>
      hasData
        ? buildAttentionChips({
            coverage, hours, punctuality, companyId, date, locationId, departmentId,
          })
        : [],
    [hasData, coverage, hours, punctuality, companyId, date, locationId, departmentId],
  )

  /** The one thing on this panel a count cannot say for itself. */
  const attentionNote = useMemo(
    () => (hasData ? confidenceNote({ coverage, date: day?.date }) : null),
    [hasData, coverage, day],
  )

  const attentionChips = useMemo(
    () =>
      rawChips.map(({ listKey, ...chip }) =>
        listKey
          ? {
              ...chip,
              active: attentionList === listKey,
              onClick: () =>
                setAttentionList((current) => (current === listKey ? 'late' : listKey)),
            }
          : chip,
      ),
    [rawChips, attentionList],
  )

  const lateRows = useMemo(
    () =>
      (punctuality?.worst_late || []).map((person) => ({
        key: person.employee_id,
        title: person.name,
        subtitle: person.employee_id,
        // Minutes stop reading as a length of time somewhere around the hour mark:
        // "357 min late" has to be divided before it means anything.
        badge: `${fmtMinutes(person.late_minutes)} late`,
        badgeVariant: 'warning',
        href: links.employee(person.pk),
      })),
    [punctuality],
  )

  const shortDayRows = useMemo(
    () =>
      (hours?.shortest_days || []).map((person) => ({
        key: person.employee_id,
        title: person.name,
        subtitle: person.employee_id,
        badge: `${fmtDuration(person.workhours)} worked`,
        badgeVariant: 'warning',
        href: links.employee(person.pk),
      })),
    [hours],
  )

  const attention =
    attentionList === 'short_days'
      ? {
          rows: shortDayRows,
          label: `Shortest days (under ${fmtDuration(hours?.short_day_threshold)})`,
          empty: 'Nobody worked a short day.',
        }
      : {
          rows: lateRows,
          label: 'Latest arrivals',
          empty: 'Everybody who came in was on time.',
        }

  const headerExtra = (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      {day?.date && (
        <Badge bg="secondary-subtle" className="text-secondary-emphasis border border-secondary-subtle fw-normal">
          <IconifyIcon icon="solar:calendar-linear" className="me-1" />
          {day.weekday}, {day.date}
        </Badge>
      )}
      {day?.is_holiday && (
        <Badge bg="primary-subtle" className="text-primary-emphasis border border-primary-subtle fw-normal">
          <IconifyIcon icon="solar:sun-fog-bold" className="me-1" />
          {day.holiday_name || 'Holiday'}
        </Badge>
      )}
      {day?.is_locked && (
        <Badge bg="dark-subtle" className="text-dark-emphasis border border-dark-subtle fw-normal">
          <IconifyIcon icon="solar:lock-broken" className="me-1" />
          Locked
        </Badge>
      )}
      {selectedStatus && (
        <Badge
          bg="warning-subtle"
          className="text-warning-emphasis border border-warning-subtle fw-normal d-inline-flex align-items-center gap-1"
          role="button"
          onClick={() => onStatusChange?.('')}>
          Table filtered: {statusMeta(selectedStatus).label}
          <IconifyIcon icon="solar:close-circle-bold" className="fs-14" />
        </Badge>
      )}
    </div>
  )

  return (
    <div {...guideAnchor(guideId)}>
    <CollapsibleDashboardSection
      title="Attendance Analytics"
      subtitle="Company-wide for the selected day — unaffected by the status filter below"
      icon="solar:chart-square-bold"
      iconVariant="primary"
      open={open}
      onToggle={onToggle}
      headerExtra={headerExtra}
      loading={loading}
      loadingText="Loading attendance analytics…">
      {!hasData ? (
        <div className="text-center py-4 text-muted">
          Select a company and date to see analytics for that day.
        </div>
      ) : (
        <>
          {/*
            Band 1 — the headline numbers. A tile with an `href` takes you to the
            page that number is about (On Leave -> the leave requests themselves);
            otherwise it filters the table below and shows itself as active. The
            status segments in the composition bar cover filtering for the rest.
          */}
          <Row className="g-2 row-cols-2 row-cols-md-3 row-cols-xl-6 mb-3">
            {kpiTiles.map((tile) => (
              <Col key={tile.key}>
                <StatTile
                  label={tile.label}
                  value={typeof tile.value === 'number' ? fmtInt(tile.value) : tile.value}
                  sub={tile.sub}
                  icon={tile.icon}
                  variant={tile.variant}
                  compact
                  active={!!tile.status && selectedStatus === tile.status}
                  href={tile.href}
                  onClick={
                    !tile.href && tile.status
                      ? () => onStatusChange?.(selectedStatus === tile.status ? '' : tile.status)
                      : undefined
                  }
                />
              </Col>
            ))}
          </Row>

          {/* Band 2 — how the day is made up, and how it compares with the recent past. */}
          <Row className="g-3 mb-3">
            <Col xs={12} xl={4}>
              <RateBar
                title="Day composition"
                icon="solar:layers-minimalistic-broken"
                segments={composition}
                totalLabel="Records on this day"
                valueFormatter={fmtInt}
                emptyText="No attendance records for this day."
                footer={
                  <div className="row g-2 mt-3">
                    {glance.map((item) => (
                      <div key={item.key} className="col-6">
                        <div
                          className="d-flex align-items-center gap-2 rounded-3 px-2 py-2 h-100"
                          style={{
                            background: `rgba(var(--bs-${item.variant}-rgb), 0.06)`,
                            border: `1px solid rgba(var(--bs-${item.variant}-rgb), 0.16)`,
                          }}>
                          <div
                            className="d-flex align-items-center justify-content-center flex-shrink-0 rounded-2"
                            style={{
                              width: 30,
                              height: 30,
                              background: `rgba(var(--bs-${item.variant}-rgb), 0.14)`,
                            }}>
                            <IconifyIcon icon={item.icon} className={`text-${item.variant}`} style={{ width: 16, height: 16 }} />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="text-muted text-uppercase text-truncate fw-semibold"
                              style={{ fontSize: '0.6rem', letterSpacing: '0.05em' }}>
                              {item.label}
                            </div>
                            <div
                              className={`fw-bold text-${item.variant}-emphasis text-truncate`}
                              style={{ fontSize: '1rem', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                              {item.value}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                }
              />
            </Col>
            <Col xs={12} md={6} xl={4}>
              <StatusDonut
                title="Status split"
                data={donutData}
                totalLabel="Records"
                valueFormatter={fmtInt}
                height={300}
                // A 1% slice cannot hold a label; ApexCharts pushed it outside the
                // arc and the card clipped it. The counts live in the legend instead.
                showDataLabels={false}
                legendShowsValues
                emptyText="No attendance records for this day."
              />
            </Col>
            <Col xs={12} md={6} xl={4}>
              <TrendChart
                title="Attendance rate trend"
                icon="solar:graph-up-broken"
                categories={trend.categories}
                series={trend.series}
                height={260}
                valueFormatter={fmtPercent}
                axisFormatter={(value) => `${Math.round(value)}%`}
                emptyText="Not enough history yet for a trend."
              />
            </Col>
          </Row>

          {/* Band 3 — where to look next. */}
          <Row className="g-3">
            <Col xs={12} xl={7}>
              <RankedBarChart
                title={
                  hiddenDepartments > 0
                    ? `Absences by department (top ${absenceByDepartment.length})`
                    : 'Absences by department'
                }
                icon="solar:buildings-broken"
                data={absenceByDepartment}
                color="#ef4444"
                height={departmentChartHeight}
                valueFormatter={fmtInt}
                labelFormatter={fmtInt}
                emptyText="No absences recorded for this day."
              />
            </Col>
            <Col xs={12} xl={5}>
              <AlertsPanel
                title="Needs attention"
                icon="solar:bell-bing-broken"
                chips={attentionChips}
                note={attentionNote}
                rows={attention.rows}
                rowsLabel={attention.label}
                emptyText={attention.empty}
              />
            </Col>
          </Row>
        </>
      )}
    </CollapsibleDashboardSection>
    </div>
  )
}

export default AttendanceAnalyticsSection
