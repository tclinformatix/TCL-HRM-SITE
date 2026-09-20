'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Dropdown, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import IconActionButton from '@/components/ui/buttons/IconActionButton'
import StatTile from '@/components/dashboard/StatTile'
import GaugeCard from '@/components/dashboard/GaugeCard'
import TrendChart from '@/components/dashboard/TrendChart'
import StatusDonut from '@/components/dashboard/StatusDonut'
import {
  fmtDuration, fmtInt, fmtPercent, useChartHeight, useIsNarrow, useLastGood,
} from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { showToast } from '@/utils/toast'
import WidgetBoundary from '../WidgetBoundary'
import RangeControl from '../RangeControl'
import { CHART_COLORS, STATUS_ORDER, buildTiles, metaFor } from './attendanceConfig'

/**
 * My attendance — the section that replaces four vague KPI tiles.
 *
 * Structured as three bands, the same shape as the attendance analytics on
 * `record-attendance`, because the question is the same one asked of a
 * population of one:
 *
 *   1. Where do I stand — the headline counts and the rate as a dial.
 *   2. How was the time spent — hours against overtime, the status mix, the
 *      running total against what was expected.
 *   3. What is the pattern — which weekday is the problem, how late is late,
 *      and then the day-by-day table underneath.
 *
 * Every chart reads from one `me.attendance` call over the chosen range. The
 * derived aggregates (`by_status`, `by_weekday`, `late_buckets`, `cumulative`)
 * are computed server-side so five charts cannot reach five slightly different
 * answers from the same rows.
 *
 * The tiles double as filters for the table below, following the pattern in
 * `AttendanceAnalyticsSection` — clicking "Late" is the fastest way to get from
 * "six late days" to *which* six.
 */

const REPORT_PATH = '/api/employee/employees/download-attendance-report/'

/**
 * The employee's own attendance report, as a PDF.
 *
 * `download-attendance-report/` resolves the employee from `request.user` and
 * takes no employee parameter, so it can only ever produce your own -- which is
 * why an ordinary employee may call it. It answers in fixed periods (daily,
 * weekly, monthly, yearly) anchored on a date, NOT an arbitrary span, so the
 * menu offers those four rather than silently posting the section's custom
 * range and handing back a file covering something else.
 *
 * PDF and nothing else. This is a personal record rather than a dataset, so the
 * Excel and CSV options that used to sit here are gone from both ends.
 *
 * Opened through the Next PDF proxy, as every other report in the app is, so
 * the file lands in a tab with a real URL and the viewer's own Download button
 * saves the backend's filename instead of a blob id.
 *
 * One more thing worth knowing: this used to send `format=pdf` while the
 * endpoint read `file_format`. That single mismatch is why the button answered
 * 400 to every click it ever received.
 */
const PERIODS = [
  { key: 'daily', label: 'This day', icon: 'solar:sun-broken' },
  { key: 'weekly', label: 'This week', icon: 'solar:calendar-minimalistic-broken' },
  { key: 'monthly', label: 'This month', icon: 'solar:calendar-broken' },
  { key: 'yearly', label: 'This year', icon: 'solar:calendar-mark-broken' },
]

const ReportMenu = ({ anchorDate }) => {
  const [failed, setFailed] = useState(false)

  const run = (period) => {
    setFailed(false)
    try {
      openPdfPreview({
        path: REPORT_PATH,
        query: { period, file_format: 'pdf', date: anchorDate },
      })
    } catch (error) {
      setFailed(true)
      showToast(error?.message || 'The report could not be opened.', 'danger')
    }
  }

  return (
    <Dropdown align="end">
      {/* Icon only: the label lives in the tooltip, and the period names in the
          menu already say what the button produces. */}
      <Dropdown.Toggle
        variant="outline-secondary"
        size="sm"
        aria-label="Download my attendance report as PDF"
        title="Download my attendance report as PDF"
        className="d-inline-flex align-items-center justify-content-center"
        style={{ width: 32, height: 32, padding: 0 }}>
        <IconifyIcon icon={failed ? 'solar:danger-triangle-broken' : 'solar:file-text-broken'} />
      </Dropdown.Toggle>
      <Dropdown.Menu className="dashboard-menu">
        <Dropdown.Header style={{ fontSize: '0.7rem' }}>
          PDF report, ending {anchorDate}
        </Dropdown.Header>
        {PERIODS.map((period) => (
          <Dropdown.Item
            key={period.key}
            onClick={() => run(period.key)}
            className="d-flex align-items-center gap-2"
            style={{ fontSize: '0.78rem' }}>
            <IconifyIcon icon={period.icon} className="text-muted" />
            {period.label}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  )
}

const STATUS_BADGE = ({ status }) => {
  const meta = metaFor(status)
  return (
    <Badge bg={`${meta.variant}-subtle`} text={`${meta.variant}-emphasis`} style={{ fontSize: '0.66rem' }}>
      {meta.label}
    </Badge>
  )
}

const TodayCard = ({ today, shift, expected }) => {
  const meta = today?.status ? metaFor(today.status) : null
  const worked = today?.work_hours

  return (
    <Card className="border shadow-none rounded-4 h-100 mb-0">
      <CardBody className="p-3">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span className="text-muted text-uppercase fw-semibold"
                style={{ fontSize: '0.64rem', letterSpacing: '0.05em' }}>
            Today
          </span>
          {meta ? (
            <Badge bg={`${meta.variant}-subtle`} text={`${meta.variant}-emphasis`}
                   className="d-inline-flex align-items-center gap-1" style={{ fontSize: '0.66rem' }}>
              <IconifyIcon icon={meta.icon} style={{ width: 12, height: 12 }} />
              {meta.label}
            </Badge>
          ) : (
            <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.66rem' }}>
              {today?.is_off ? 'Day off' : 'Not recorded yet'}
            </Badge>
          )}
        </div>

        <Row className="g-2 text-center">
          <Col xs={4}>
            <div className="fw-bold" style={{ fontSize: '1.05rem' }}>{today?.check_in || '—'}</div>
            <div className="text-muted text-uppercase" style={{ fontSize: '0.6rem' }}>In</div>
          </Col>
          <Col xs={4}>
            <div className="fw-bold" style={{ fontSize: '1.05rem' }}>{today?.check_out || '—'}</div>
            <div className="text-muted text-uppercase" style={{ fontSize: '0.6rem' }}>Out</div>
          </Col>
          <Col xs={4}>
            <div className="fw-bold text-primary" style={{ fontSize: '1.05rem' }}>
              {worked !== null && worked !== undefined ? fmtDuration(worked) : '—'}
            </div>
            <div className="text-muted text-uppercase" style={{ fontSize: '0.6rem' }}>Worked</div>
          </Col>
        </Row>

        {shift && (
          <div className="mt-3 pt-2 border-top d-flex align-items-center gap-2 text-muted"
               style={{ fontSize: '0.7rem' }}>
            <IconifyIcon icon="solar:clock-circle-broken" style={{ width: 13, height: 13 }} />
            <span className="text-truncate">
              {shift.name}
              {shift.start_time ? ` · ${shift.start_time}–${shift.end_time}` : ''}
              {expected ? ` · ${expected}h expected` : ''}
            </span>
          </div>
        )}

        {today?.late_minutes > 0 && (
          <div className="mt-2 text-warning-emphasis" style={{ fontSize: '0.7rem' }}>
            <IconifyIcon icon="solar:info-circle-bold" className="me-1" />
            {today.late_minutes} minutes late today
          </div>
        )}
        {today?.is_regularized && (
          <div className="mt-1 text-info-emphasis" style={{ fontSize: '0.7rem' }}>
            <IconifyIcon icon="solar:check-square-broken" className="me-1" />
            This day was regularized
          </div>
        )}
      </CardBody>
    </Card>
  )
}

/**
 * Days ahead and days genuinely missing, stated separately.
 *
 * The banner this replaces said "Not counted in your rate: 19 working day(s)
 * with no attendance recorded. Ask HR if this looks wrong." on the 10th of a
 * month, because the backend counted the rest of the month as owed. It does not
 * any more, so what is left here is only ever days that have actually passed —
 * and the days still ahead are reported as the neutral fact they are.
 */
const CoverageNote = ({ totals }) => {
  if (!totals) return null
  const notes = []

  if (totals.unrecorded_days > 0) {
    notes.push({
      variant: 'warning',
      icon: 'solar:danger-triangle-bold',
      text: `${totals.unrecorded_days} working day${totals.unrecorded_days === 1 ? '' : 's'} so far `
        + 'have no attendance recorded. These are not counted against you — ask HR if that looks wrong.',
    })
  }
  if (totals.unscheduled_days > 0) {
    notes.push({
      variant: 'secondary',
      icon: 'solar:calendar-minimalistic-broken',
      text: `${totals.unscheduled_days} day${totals.unscheduled_days === 1 ? '' : 's'} in this range `
        + 'had no shift on your schedule, so no attendance was owed.',
    })
  }
  if (totals.scheduled_ahead > 0) {
    notes.push({
      variant: 'info',
      icon: 'solar:calendar-broken',
      text: `${totals.scheduled_ahead} scheduled day${totals.scheduled_ahead === 1 ? '' : 's'} `
        + 'in this range are still ahead, so they are not in your rate yet.',
    })
  }
  // The three below are why this rate used to read over 100%.
  //
  // Approving leave writes an attendance record for every date in the span at
  // approval time, so leave booked for next week already exists as a row today.
  // Those rows were counted as attendance while the days themselves were
  // (correctly) left out of what was owed -- numerator up, denominator flat.
  // They are excluded now, and said out loud here instead, because "your leave
  // is booked" is a fact worth seeing rather than one to silently drop.
  if (totals.credited_ahead_days > 0) {
    notes.push({
      variant: 'info',
      icon: 'solar:calendar-add-broken',
      text: `${totals.credited_ahead_days} day${totals.credited_ahead_days === 1 ? '' : 's'} `
        + 'of approved leave in this range have not come round yet, so they '
        + 'count towards neither side of your rate.',
    })
  }
  if (totals.credited_off_days > 0) {
    notes.push({
      variant: 'success',
      icon: 'solar:star-broken',
      text: `You were at work on ${totals.credited_off_days} day`
        + `${totals.credited_off_days === 1 ? '' : 's'} that were a holiday or a `
        + 'weekly off. Nothing was owed on them, so they are not in your rate.',
    })
  }
  if (totals.credited_unscheduled_days > 0) {
    notes.push({
      variant: 'warning',
      icon: 'solar:calendar-search-broken',
      text: `${totals.credited_unscheduled_days} day`
        + `${totals.credited_unscheduled_days === 1 ? '' : 's'} you attended had no `
        + 'shift on your schedule, so they are not in your rate. If that looks '
        + 'wrong, your work schedule may start later than your attendance does.',
    })
  }
  if (!notes.length) return null

  return (
    <div className="d-flex flex-column gap-1 mb-3">
      {notes.map((note, index) => (
        <div
          key={index}
          className={`d-flex align-items-start gap-2 px-3 py-2 rounded-3 bg-${note.variant}-subtle text-${note.variant}-emphasis`}>
          <IconifyIcon icon={note.icon} className="fs-16 mt-1 flex-shrink-0" />
          <div style={{ fontSize: '0.76rem' }}>{note.text}</div>
        </div>
      ))}
    </div>
  )
}

const AttendanceSection = ({
  widget,
  range,
  canRegularize,
  onRegularize,
  canDownloadReport,
}) => {
  const [statusFilter, setStatusFilter] = useState('')
  const tableSectionRef = useRef(null)
  const isNarrow = useIsNarrow()
  // The combo chart carries a point per day, so it needs more room than the
  // rest and gets a higher floor rather than the default proportional shrink.
  const hoursHeight = useChartHeight(340, { narrow: 260 })
  const weekdayHeight = useChartHeight(220, { narrow: 190 })
  const donutHeight = useChartHeight(196, { narrow: 170 })
  const dialHeight = useChartHeight(158, { narrow: 140, floor: 130 })

  const scrollToTable = () => {
    if (tableSectionRef.current) {
      const topbarEl = document.querySelector('.topbar') || document.querySelector('header')
      // The theme publishes its own topbar height; read that before falling
      // back to a number, which goes stale the moment the topbar is restyled.
      const declared = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--bs-topbar-height'),
        10,
      )
      const topbarHeight = topbarEl
        ? topbarEl.getBoundingClientRect().height
        : (Number.isFinite(declared) ? declared : 70)
      
      const targetElement = tableSectionRef.current
      const elementRect = targetElement.getBoundingClientRect()
      
      // Absolute document center of the target element
      const elementCenter = elementRect.top + window.pageYOffset + (elementRect.height / 2)
      // Viewport center in the visible area below topbar
      const visibleCenterOffset = topbarHeight + ((window.innerHeight - topbarHeight) / 2)
      
      const centeredPosition = elementCenter - visibleCenterOffset

      window.scrollTo({
        top: Math.max(0, centeredPosition),
        behavior: 'smooth',
      })
    }
  }

  const handleTileClick = (status) => {
    if (status) {
      setStatusFilter((current) => (current === status ? '' : status))
    }
    scrollToTable()
  }

  const query = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/attendance/',
    params: { date_from: range.from, date_to: range.to },
    refreshSeconds: widget?.refresh_seconds || 120,
    refreshOnFocus: true,
  })

  // Changing the range changes the cache key, so the query has nothing to serve
  // and would report `loading` -- blanking six charts and a table every time
  // somebody compares two months. Holding the previous answer keeps the section
  // on screen and marks it updating while the new one arrives.
  const { value: data, isStale } = useLastGood(query.data)
  const { status, error, refetch } = query
  const isRefreshing = query.isRefreshing || isStale
  // Only the very first paint, before any range has ever resolved, is a loading
  // state; after that a swap is a refresh.
  const boundaryStatus = status === 'loading' && data ? 'ready' : status

  const totals = data?.totals
  const punctuality = data?.punctuality || {}
  const series = useMemo(() => data?.series || [], [data])

  const tiles = useMemo(() => buildTiles(data), [data])

  // Only elapsed days go in the day-by-day charts. Plotting the rest of the
  // month as zero hours draws a cliff that reads as a fortnight off.
  const elapsed = useMemo(() => series.filter((row) => !row.is_future), [series])

  /**
   * One chart, two questions.
   *
   * Daily hours and the running total share an x-axis and answer "how was each
   * day" and "am I ahead or behind" — questions people ask together and used to
   * need two cards and two screens of scrolling to compare. The cumulative
   * series sits on its own right-hand axis because it climbs to ten times the
   * daily figure, and on a shared scale it would flatten the columns to nothing.
   *
   * ## The day's hours are split at the end of the shift, not double-counted
   *
   * `overtime_hours` is a SUBSET of `work_hours`, not a figure beside it. The
   * attendance engine (`attendance/attendance_calculator.compute_hours`) sets
   * `worked` to the whole span less the break, and `overtime` to the part of
   * that span falling after the shift end -- so a 09:00-18:00 employee who
   * leaves at 20:20 records 10.3 worked hours of which 2.3 are overtime.
   *
   * Drawing the two raw fields as two columns claimed 12.6 hours for that day.
   * The worst case is a holiday or weekly off, where the same function makes
   * EVERY worked hour overtime: five hours on a Sunday arrived as a 5h bar
   * beside an identical 5h bar, reading as a ten-hour Sunday and making the
   * overtime series look impossibly tall next to the weekdays around it. That
   * is the "overtime bar is too high" the chart was reporting.
   *
   * So the first series is the REGULAR part -- worked less overtime -- and the
   * two together partition the day: the orange begins exactly where the
   * contracted hours end, which is what overtime means. The pair still sums to
   * `work_hours`, so the columns reconcile with the "Hours worked" tile, with
   * the cumulative line over them, and with the day table underneath.
   *
   * Floored at zero. Nothing should produce overtime exceeding worked hours,
   * but a regularization writes the two fields independently
   * (`utils_regularization_signatory`), and a negative bar would render
   * downward through the axis rather than reporting the inconsistency.
   */
  const hoursChart = useMemo(() => {
    const cumulative = data?.cumulative || []
    const hasExpected = cumulative.some((row) => row.expected !== null && row.expected !== undefined)
    const overtimeOf = (row) => Math.max(row.overtime_hours || 0, 0)
    const regularOf = (row) => Math.max((row.work_hours || 0) - overtimeOf(row), 0)
    return {
      categories: elapsed.map((row) => row.date.slice(5)),
      series: [
        {
          name: 'Regular hours',
          type: 'column',
          data: elapsed.map(regularOf),
          color: CHART_COLORS.hours,
        },
        {
          name: 'Overtime',
          type: 'column',
          data: elapsed.map(overtimeOf),
          color: CHART_COLORS.overtime,
        },
        {
          name: 'Worked to date',
          type: 'line',
          opposite: true,
          data: cumulative.map((row) => row.worked),
          color: '#0ea5e9',
        },
        ...(hasExpected ? [{
          name: 'Expected to date',
          type: 'line',
          opposite: true,
          dashed: true,
          data: cumulative.map((row) => row.expected || 0),
          color: CHART_COLORS.expected,
        }] : []),
      ],
    }
  }, [elapsed, data])

  const donut = useMemo(() => {
    const counts = data?.by_status || {}
    return STATUS_ORDER
      .filter((key) => counts[key])
      .map((key) => ({ label: metaFor(key).label, value: counts[key], color: metaFor(key).color }))
  }, [data])

  const composition = useMemo(() => {
    const counts = data?.by_status || {}
    return STATUS_ORDER
      .filter((key) => counts[key])
      .map((key) => ({
        key,
        label: metaFor(key).label,
        value: counts[key],
        color: metaFor(key).color,
        onClick: metaFor(key).label && key !== 'off' && key !== 'no_record'
          ? () => handleTileClick(key)
          : undefined,
      }))
  }, [data])

  /**
   * The week as a habit, rather than as two unrelated rankings.
   *
   * "Average hours by weekday" and "how late, when late" were separate cards
   * with different categories and different units, so neither could be read
   * against the other — and the interesting question is exactly that crossing:
   * whether the short days are also the late ones. Per weekday they share a
   * category axis honestly, so they belong in one frame. Lateness keeps its own
   * axis because minutes and hours are not the same scale.
   */
  const compositionTotal = useMemo(
    () => composition.reduce((sum, segment) => sum + segment.value, 0),
    [composition],
  )

  const weekdayChart = useMemo(() => {
    const rows = (data?.by_weekday || []).filter((row) => row.days > 0)
    const hasLate = rows.some((row) => row.avg_late_minutes)
    return {
      categories: rows.map((row) => row.weekday),
      series: [
        {
          name: 'Avg hours',
          type: 'column',
          data: rows.map((row) => row.avg_work_hours ?? 0),
          color: CHART_COLORS.weekday,
        },
        ...(hasLate ? [{
          name: 'Avg late',
          type: 'line',
          opposite: true,
          data: rows.map((row) => row.avg_late_minutes ?? 0),
          color: CHART_COLORS.late,
        }] : []),
      ],
    }
  }, [data])

  // The lateness distribution survives as chips rather than a second chart:
  // three bars of height one told the reader nothing a sentence cannot.
  const lateBuckets = useMemo(
    () => (data?.late_buckets || []).filter((row) => row.days > 0),
    [data],
  )

  const tableRows = useMemo(() => {
    const rows = elapsed.filter((row) => row.status || !row.is_off)
    if (!statusFilter) return rows
    return rows.filter((row) => row.status === statusFilter)
  }, [elapsed, statusFilter])

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:chart-square-bold" className="text-primary fs-20" />
            <span className="fw-semibold" style={{ fontSize: '0.92rem' }}>My attendance</span>
            <span className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
              {data?.period?.label || range.label}
            </span>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <RangeControl {...range} refreshing={isRefreshing} />
            {canDownloadReport && <ReportMenu anchorDate={range.to} />}
          </div>
        </div>

        <div className="p-3">
          <WidgetBoundary
            bare
            minHeight={320}
            status={boundaryStatus}
            error={error}
            onRetry={refetch}>
            <>
              <CoverageNote totals={totals} />

              {/* Band 1 — today, and the counts.
                  The two dials used to sit here. They moved down to Band 2 so
                  this row is one plain answer to "what is today, and what has
                  this range added up to", and the dials sit beside the charts
                  they are a summary of. */}
              <Row className="g-2 mb-3">
                <Col xs={12} xl={4}>
                  <TodayCard
                    today={data?.today}
                    shift={data?.shift}
                    expected={data?.expected_hours_per_day}
                  />
                </Col>
                <Col xs={12} xl={8}>
                  <Row className="g-2">
                    {tiles.map((tile) => (
                      <Col xs={6} sm={4} xl={2} key={tile.key}>
                        <StatTile
                          label={tile.label}
                          value={typeof tile.value === 'number' ? fmtInt(tile.value) : tile.value}
                          sub={tile.sub}
                          icon={tile.icon}
                          variant={tile.variant}
                          compact
                          active={Boolean(tile.status) && statusFilter === tile.status}
                          onClick={() => handleTileClick(tile.status)}
                        />
                      </Col>
                    ))}
                  </Row>
                </Col>
              </Row>

              {/* Band 2 — two frames where there were four.
                  Left: the rate dial and the punctuality dial in one card. They
                  are two readings of one question — "am I where I should be" —
                  and in separate cards they read as two unrelated measures.
                  Right: everything about how the time was spent. Daily hours,
                  the running total and the day mix all come off the same rows
                  over the same range, so they belong in one frame; split apart
                  they made the reader scroll between numbers meant to be
                  compared at a glance. */}
              <Row className="g-3 mb-3">
                <Col xs={12} xl={3}>
                  <Card className="border shadow-none rounded-4 h-100 mb-0">
                    <CardBody className="p-3 d-flex flex-column">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <IconifyIcon icon="solar:speedometer-max-broken" className="text-primary fs-18" />
                        <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>
                          Where I stand
                        </span>
                      </div>
                      <Row className="g-2 flex-grow-1 align-items-center">
                        <Col xs={6} xl={12}>
                          <GaugeCard
                            bare
                            label="Attendance rate"
                            value={totals?.rate ?? null}
                            display={totals?.rate_display}
                            caption={totals?.working_days
                              ? `${totals.credited_days}/${totals.working_days} days`
                              : 'nothing owed'}
                            icon="solar:chart-2-broken"
                            height={dialHeight}
                          />
                        </Col>
                        <Col xs={6} xl={12}>
                          <GaugeCard
                            bare
                            label="On time"
                            value={punctuality.on_time_rate ?? null}
                            caption={punctuality.avg_check_in
                              ? `avg in ${punctuality.avg_check_in}`
                              : 'no arrivals yet'}
                            icon="solar:alarm-turn-off-broken"
                            height={dialHeight}
                            thresholds={[
                              { min: 0, color: '#ef4444' },
                              { min: 70, color: '#f59e0b' },
                              { min: 90, color: '#10b981' },
                            ]}
                          />
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>

                <Col xs={12} xl={9}>
                  <Card className="border shadow-none rounded-4 h-100 mb-0">
                    <CardBody className="p-3">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <IconifyIcon icon="solar:hourglass-line-broken" className="text-primary fs-18" />
                        <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>
                          How the time was spent
                        </span>
                      </div>
                      <Row className="g-3">
                        <Col xs={12} xl={8}>
                          <div className="text-muted text-uppercase mb-1"
                               style={{ fontSize: '0.6rem', letterSpacing: '0.05em' }}>
                            Each day&apos;s hours, split at the end of your shift
                          </div>
                          <TrendChart
                            bare
                            title=""
                            categories={hoursChart.categories}
                            series={hoursChart.series}
                            // Regular and overtime are one day split in two, so
                            // the column's height is the hours actually worked.
                            // Side by side they read as two separate totals to
                            // be added -- which is how a five-hour Sunday, all
                            // of it overtime by the engine's holiday rule, came
                            // to look like a ten-hour one.
                            stacked
                            height={hoursHeight}
                            valueFormatter={fmtDuration}
                            axisFormatter={(value) => `${Math.round(value)}h`}
                            secondaryFormatter={(value) => `${Math.round(value)}h`}
                            secondaryTitle="Cumulative"
                            emptyText="No hours recorded in this range."
                          />
                        </Col>
                        <Col xs={12} xl={4} className="border-start-xl">
                          <div className="text-muted text-uppercase mb-1"
                               style={{ fontSize: '0.6rem', letterSpacing: '0.05em' }}>
                            How the days were spent
                          </div>
                          <StatusDonut
                            bare
                            title=""
                            data={donut}
                            totalLabel="Days"
                            height={donutHeight}
                            valueFormatter={fmtInt}
                            showDataLabels={false}
                            emptyText="Nothing recorded in this range."
                            footer={
                              <>
                                {/* The legend, and the filter. Clicking a status
                                    narrows the table below, which is the fastest
                                    route from "two late days" to which two. */}
                                <div className="d-flex flex-column gap-1 pt-2 border-top">
                                  {composition.map((segment) => (
                                    <button
                                      key={segment.key}
                                      type="button"
                                      aria-pressed={statusFilter === segment.key}
                                      disabled={!segment.onClick}
                                      onClick={segment.onClick}
                                      className={`btn btn-sm d-flex align-items-center gap-2 px-2 py-1 border-0 ${
                                        statusFilter === segment.key ? 'bg-body-secondary' : ''
                                      }`}
                                      style={{ cursor: segment.onClick ? 'pointer' : 'default' }}>
                                      <span
                                        className="rounded-circle flex-shrink-0"
                                        style={{ width: 9, height: 9, background: segment.color }}
                                      />
                                      <span
                                        className="flex-grow-1 text-start text-truncate"
                                        style={{ fontSize: '0.74rem' }}>
                                        {segment.label}
                                      </span>
                                      <span className="fw-semibold" style={{ fontSize: '0.74rem' }}>
                                        {segment.value}
                                      </span>
                                      <span className="text-muted"
                                            style={{ fontSize: '0.68rem', minWidth: 34 }}>
                                        {compositionTotal
                                          ? `${Math.round((segment.value / compositionTotal) * 100)}%`
                                          : ''}
                                      </span>
                                    </button>
                                  ))}
                                </div>

                                <Row className="g-2 mt-2 pt-2 border-top">
                                  {/* Over ATTENDED days only, matching the
                                      on-time dial above. A Sunday visit or a
                                      tap of the reader on a holiday is real
                                      work and is counted everywhere else on
                                      this page, but it is not an answer to
                                      "what time do you normally start". */}
                                  <Col xs={6}>
                                    <div className="text-muted text-uppercase"
                                         title="Average over the days you attended"
                                         style={{ fontSize: '0.6rem' }}>
                                      Avg arrival
                                    </div>
                                    <div className="fw-semibold">{punctuality.avg_check_in || '—'}</div>
                                  </Col>
                                  <Col xs={6}>
                                    <div className="text-muted text-uppercase"
                                         title="Average over the days you attended"
                                         style={{ fontSize: '0.6rem' }}>
                                      Avg departure
                                    </div>
                                    <div className="fw-semibold">{punctuality.avg_check_out || '—'}</div>
                                  </Col>
                                  <Col xs={6}>
                                    {/* "Day worked", not "day". The average is
                                        over days actually worked -- holidays and
                                        approved leave are not zero-hour working
                                        days and are left out of it. */}
                                    <div className="text-muted text-uppercase"
                                         title={punctuality.avg_work_hours_label}
                                         style={{ fontSize: '0.6rem' }}>
                                      Avg day worked
                                    </div>
                                    <div className="fw-semibold">
                                      {punctuality.avg_work_hours
                                        ? fmtDuration(punctuality.avg_work_hours)
                                        : '—'}
                                    </div>
                                  </Col>
                                  <Col xs={6}>
                                    <div className="text-muted text-uppercase" style={{ fontSize: '0.6rem' }}>
                                      Coverage
                                    </div>
                                    <div className="fw-semibold">
                                      {totals?.working_days
                                        ? fmtPercent(
                                          (totals.working_days - totals.unrecorded_days)
                                            / totals.working_days * 100,
                                        )
                                        : '—'}
                                    </div>
                                  </Col>
                                </Row>
                              </>
                            }
                          />
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>
              </Row>

              {/* Band 3 — the weekly pattern and the days that made it, in one
                  card. The chart is a summary of the table directly beneath it,
                  so a card border between them was claiming they were two
                  subjects. The status filter still narrows the table only:
                  "which two days were late" is a question about the rows, and
                  the pattern above is what you narrowed away from. */}
              <Card className="border shadow-none rounded-4 mb-0">
                <CardBody className="p-0">
                  <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <IconifyIcon icon="solar:calendar-mark-broken" className="text-primary fs-18" />
                      <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>
                        Your week, day by day
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      {lateBuckets.map((bucket) => (
                        <Badge
                          key={bucket.bucket}
                          bg={bucket.bucket === 'On time' ? 'success-subtle' : 'warning-subtle'}
                          text={bucket.bucket === 'On time' ? 'success-emphasis' : 'warning-emphasis'}
                          style={{ fontSize: '0.64rem' }}>
                          {bucket.bucket} {bucket.days}
                        </Badge>
                      ))}
                      {widget?.drilldown && (
                        <Link href={widget.drilldown} className="text-decoration-none"
                              style={{ fontSize: '0.74rem' }}>
                          Open records →
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="px-3 pt-3">
                    <TrendChart
                      bare
                      title=""
                      categories={weekdayChart.categories}
                      series={weekdayChart.series}
                      height={weekdayHeight}
                      valueFormatter={fmtDuration}
                      axisFormatter={(value) => `${Math.round(value)}h`}
                      secondaryFormatter={(value) => `${Math.round(value)}m`}
                      secondaryTitle="Late (min)"
                      maxXLabels={7}
                      emptyText="Not enough recorded days to show a pattern yet."
                    />
                  </div>

                  <div ref={tableSectionRef}>
                    <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-top border-bottom flex-wrap">
                      <span className="fw-semibold" style={{ fontSize: '0.78rem' }}>
                        Every day in this range
                      </span>
                    <div className="d-flex align-items-center gap-2">
                      {statusFilter && (
                        <Badge
                          bg="primary" role="button"
                          className="d-inline-flex align-items-center gap-1"
                          style={{ fontSize: '0.66rem', cursor: 'pointer' }}
                          onClick={() => setStatusFilter('')}>
                          Showing {metaFor(statusFilter).label} only
                          <IconifyIcon icon="solar:close-circle-bold" style={{ width: 12, height: 12 }} />
                        </Badge>
                      )}
                      <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                        {tableRows.length} day{tableRows.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  {/* On a phone an inner y-scroll inside the page's own scroll,
                      with an x-scroll across nine columns, is three nested
                      scroll regions in one thumb-width. The inner one is
                      dropped there and the table simply runs on. */}
                  <div
                    className="table-responsive"
                    style={isNarrow ? undefined : { maxHeight: 380, overflowY: 'auto' }}>
                    <Table hover size="sm" className="mb-0 align-middle">
                      <thead className="table-light position-sticky top-0" style={{ zIndex: 1 }}>
                        <tr style={{ fontSize: '0.7rem' }}>
                          <th>Date</th>
                          <th>Day</th>
                          <th>Status</th>
                          <th className="text-center">In</th>
                          <th className="text-center">Out</th>
                          <th className="text-end">Worked</th>
                          <th className="text-end d-none d-md-table-cell">Overtime</th>
                          <th className="text-end d-none d-md-table-cell">Late</th>
                          {canRegularize && <th className="text-end">Fix</th>}
                        </tr>
                      </thead>
                      <tbody style={{ fontSize: '0.75rem' }}>
                        {tableRows.map((row) => (
                          <tr key={row.date} className={row.is_today ? 'table-active' : undefined}>
                            <td className="text-nowrap font-monospace">{row.date}</td>
                            <td className="text-muted">{row.weekday}</td>
                            <td>
                              {row.status
                                ? <STATUS_BADGE status={row.status} />
                                : (
                                  <Badge bg="secondary-subtle" text="secondary-emphasis"
                                         style={{ fontSize: '0.66rem' }}>
                                    {row.is_off ? 'Day off' : 'No record'}
                                  </Badge>
                                )}
                              {row.is_regularized && (
                                <IconifyIcon
                                  icon="solar:check-square-broken"
                                  className="text-info ms-1"
                                  title="Regularized"
                                  style={{ width: 13, height: 13 }}
                                />
                              )}
                            </td>
                            <td className="text-center text-nowrap">{row.check_in || '—'}</td>
                            <td className="text-center text-nowrap">{row.check_out || '—'}</td>
                            <td className="text-end">
                              {row.work_hours !== null && row.work_hours !== undefined
                                ? fmtDuration(row.work_hours) : '—'}
                            </td>
                            <td className="text-end d-none d-md-table-cell">
                              {row.overtime_hours ? fmtDuration(row.overtime_hours) : '—'}
                            </td>
                            <td className="text-end d-none d-md-table-cell">
                              {row.late_minutes ? `${row.late_minutes}m` : '—'}
                            </td>
                            {canRegularize && (
                              <td className="text-end">
                                {/* Only elapsed days: regularization corrects a
                                    record, and there is nothing yet to correct
                                    about next Tuesday. The date comes from the
                                    row, so the form opens on the day the reader
                                    was already looking at rather than asking
                                    them to find it again in a picker. */}
                                {!row.is_future && !row.is_off && (
                                  <IconActionButton
                                    variant="soft-warning"
                                    icon="solar:clock-square-broken"
                                    label="Regularize this day"
                                    hint={`Request a correction for ${row.date}`}
                                    onClick={() => onRegularize?.(row.date)}
                                  />
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                        {!tableRows.length && (
                          <tr>
                            <td colSpan={(isNarrow ? 6 : 8) + (canRegularize ? 1 : 0)}
                                className="text-center text-muted py-4"
                                style={{ fontSize: '0.78rem' }}>
                              {statusFilter
                                ? `No ${metaFor(statusFilter).label.toLowerCase()} days in this range.`
                                : 'Nothing recorded in this range yet.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                </div>
              </CardBody>
              </Card>
            </>
          </WidgetBoundary>
        </div>
      </CardBody>
    </Card>
  )
}

export default AttendanceSection
