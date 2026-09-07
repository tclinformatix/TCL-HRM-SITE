'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import GaugeCard from '@/components/dashboard/GaugeCard'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import RateBar from '@/components/dashboard/RateBar'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtInt, useChartHeight, useIsNarrow, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { RATE_COLOR, STATUS_COLORS, ratePercent, rateVariant } from './attendanceVisuals'
import { attendanceLink } from './hrLinks'
import { useWidgetQuery } from './useHRData'
import { forecast } from './hrAnalytics'

/**
 * Attendance, in four frames that answer four different questions.
 *
 *   * **When** -- the trend over the period, with a projected tail.
 *   * **How much, and can it be trusted** -- the two dials and the day mix.
 *   * **On which day** -- the weekly pattern.
 *   * **By whom** -- the weakest groups, and the people inside them.
 *
 * ## Why it was rebuilt rather than restyled
 *
 * The version this replaces drew the trend across two thirds of the page and
 * then gave the group ranking a full-width row of its own, which on a laptop is
 * a screen and a half of attendance before anything else on the page is
 * reachable -- and neither frame answered the two questions HR actually asks
 * next. A rate says how much attendance is missing; it does not say *when* it
 * goes missing or *who* is missing it, and both were computable from data
 * already on the wire.
 *
 * `by_weekday` and `watchlist` now arrive on the same `hr.attendance_summary`
 * payload the dials read. No new endpoint, no new permission, no second request:
 * `build_windows` was already producing per-employee, per-day detail and the
 * provider was discarding all of it after summing.
 *
 * ## Nothing here is full width
 *
 * Every frame is at most eight of twelve columns, and the three lower ones are a
 * third each. That is the whole layout rule on this page now: a chart wide
 * enough to need the reader's full attention had better be the only thing they
 * came for, and none of these is.
 *
 * ## The forecast tail
 *
 * The rate line continues past the last real bucket as a dashed projection,
 * fitted by least squares over the buckets on screen. It appears only when the
 * fit supports it (`forecast()` returns `null` below r2=0.3) and never when the
 * source has flagged low coverage -- a projection from a period that was barely
 * recorded forecasts the sync, not the workforce.
 *
 * The two series share one x-axis and are deliberately the same colour: it is
 * one quantity, measured then projected, and a second hue would imply it is a
 * second thing.
 *
 * ## The coverage gauge
 *
 * Beside the rate, and the more important of the two. `coverage` is the share of
 * owed days with any record at all, and every attendance figure on this page is
 * only as trustworthy as it. The backend computes it precisely so a rate cannot
 * be read without it.
 */

/**
 * The two dimensions `hr.attendance_breakdown` will group by.
 *
 * "Department", not "By department": the frame is titled "Weakest groups first"
 * and the control sits inside it, so the preposition is already implied -- and
 * it was the two characters that pushed the label past the selector's width once
 * this frame became a third of a 1366 laptop, leaving "By depart...".
 */
const BREAKDOWN_DIMENSIONS = [
  { id: 'department', name: 'Department' },
  { id: 'location', name: 'Location' },
]

/** Human label for a projected bucket, so the axis does not invent dates. */
const projectedLabel = (index) => `+${index + 1}`

const Frame = ({ icon, iconClass = 'text-primary', title, hint, right, children, className = '' }) => (
  <Card className={`h-100 mb-0 ${className}`}>
    <CardBody className="p-0 d-flex flex-column">
      <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom flex-wrap">
        <IconifyIcon icon={icon} className={`${iconClass} fs-18`} />
        <span className="fw-semibold text-truncate" style={{ fontSize: '0.85rem' }}>{title}</span>
        {hint && (
          <span className="text-muted d-none d-lg-inline" style={{ fontSize: '0.66rem' }}>
            {hint}
          </span>
        )}
        {right && <div className="ms-auto d-flex align-items-center gap-2">{right}</div>}
      </div>
      <div className="flex-grow-1 d-flex flex-column">{children}</div>
    </CardBody>
  </Card>
)

const AttendanceTrend = ({ widgets, queryParams, filters, widget, lowCoverage }) => {
  const query = useWidgetQuery(widgets, 'hr.attendance_series', queryParams)
  const { value: data } = useLastGood(query.data)
  const narrow = useIsNarrow()
  // Taller than the chart strictly needs, and deliberately: this card shares a
  // row with the two dials, the day-mix bar and the coverage caveat, and a
  // Bootstrap row stretches its columns to match. At 280 the trend finished a
  // couple of hundred pixels short of the card it sits in and left a band of
  // white the reader had to scroll past.
  const height = useChartHeight(360, { narrow: 240, floor: 220 })

  const { categories, series, note } = useMemo(() => {
    const points = data?.points || []
    if (!points.length) return { categories: [], series: [], note: '' }

    const labels = points.map((point) => point.bucket)
    const rates = points.map((point) => point.rate)

    // Three buckets ahead. Far enough to show a direction, near enough that the
    // fit is still describing the same conditions.
    const ahead = lowCoverage ? null : forecast(rates, 3, { floor: 0, ceiling: 100 })
    const padding = ahead ? ahead.projected.map(() => null) : []
    const forecastLabels = ahead ? ahead.projected.map((_, i) => projectedLabel(i)) : []

    const built = [
      { name: 'Present', type: 'column', data: [...points.map((p) => p.present), ...padding], color: STATUS_COLORS.present },
      { name: 'Late', type: 'column', data: [...points.map((p) => p.late), ...padding], color: STATUS_COLORS.late },
      { name: 'Absent', type: 'column', data: [...points.map((p) => p.absent), ...padding], color: STATUS_COLORS.absent },
      { name: 'Rate %', type: 'line', opposite: true, data: [...rates, ...padding], color: RATE_COLOR },
    ]

    if (ahead) {
      // Nulls across the historical region, then the last real value so the
      // dashed segment joins the solid one rather than floating away from it.
      const lastReal = rates[rates.length - 1]
      built.push({
        name: 'Rate — projected',
        type: 'line',
        opposite: true,
        dashed: true,
        color: RATE_COLOR,
        data: [...rates.slice(0, -1).map(() => null), lastReal, ...ahead.projected],
      })
    }

    return {
      categories: [...labels, ...forecastLabels],
      series: built,
      note: ahead
        ? `Dashed: projected ${ahead.projected.length} ${data.granularity || 'bucket'}s ahead. ${ahead.method}`
        : lowCoverage
          ? 'No projection drawn: too much of this period is unrecorded for a trend to mean anything.'
          : 'No projection drawn: the points do not fit a trend closely enough to extend.',
    }
  }, [data, lowCoverage])

  return (
    <WidgetBoundary
      bare
      minHeight={250}
      status={query.status === 'loading' && data ? 'ready' : query.status}
      error={query.error}
      isEmpty={query.status === 'ready' && !(data?.points || []).length}
      emptyMessage="No attendance in this period"
      emptyHint="Days appear here once attendance is recorded against them."
      onRetry={query.refetch}>
      <TrendChart
        bare
        title=""
        categories={categories}
        series={series}
        height={height}
        valueFormatter={fmtInt}
        axisFormatter={fmtInt}
        secondaryFormatter={(value) => `${Number(value).toFixed(0)}%`}
        secondaryTitle="Rate %"
        maxXLabels={narrow ? 5 : 10}
        headerRight={<WidgetExports widget={widget} filters={filters} />}
        footer={
          note && (
            <div className="text-muted px-1 pt-1" style={{ fontSize: '0.68rem' }}>
              {note}
            </div>
          )
        }
      />
    </WidgetBoundary>
  )
}

/**
 * Which day of the week the attendance goes missing on.
 *
 * The single most actionable attendance chart on the page and the one the
 * dashboard never had. A workforce that is fine Tuesday to Thursday and twenty
 * points down on Sunday has a roster or shift problem, not an attendance-culture
 * problem -- and no trend over dates can show it, because every bucket in that
 * chart mixes all seven days together.
 *
 * Rate as columns against absences as a line, sharing the weekday axis: the
 * columns say how bad, the line says how many people that actually is. Weekdays
 * nobody is ever rostered on still get a slot, with no bar, so the axis does not
 * silently reshape itself between one period and the next.
 */
const WeekdayPattern = ({ attendance }) => {
  const { value: data } = useLastGood(attendance.data)
  const height = useChartHeight(240, { narrow: 200, floor: 190 })

  const { categories, series, worst } = useMemo(() => {
    const rows = data?.by_weekday || []
    const owed = rows.filter((row) => row.working_days > 0)
    if (!owed.length) return { categories: [], series: [], worst: null }

    return {
      categories: rows.map((row) => row.weekday),
      series: [
        { name: 'Attendance %', type: 'column', data: rows.map((row) => row.rate), color: RATE_COLOR },
        {
          name: 'Absent days', type: 'line', opposite: true,
          data: rows.map((row) => row.absent), color: STATUS_COLORS.absent,
        },
      ],
      // Named in the footer rather than left for the reader to eyeball, and only
      // when there is something to compare it against: "the worst of one day" is
      // not a finding.
      worst: owed.length > 1
        ? owed.reduce((low, row) => (
          row.rate !== null && (low === null || low.rate === null || row.rate < low.rate) ? row : low
        ), null)
        : null,
    }
  }, [data])

  return (
    <WidgetBoundary
      bare
      minHeight={220}
      status={attendance.status === 'loading' && data ? 'ready' : attendance.status}
      error={attendance.error}
      isEmpty={attendance.status === 'ready' && !categories.length}
      emptyMessage="No owed days to profile"
      emptyHint="Once shifts are scheduled and recorded, the weekly pattern appears here."
      onRetry={attendance.refetch}>
      <div className="p-2">
        <TrendChart
          bare
          title=""
          categories={categories}
          series={series}
          height={height}
          valueFormatter={(value) => `${Number(value).toFixed(1)}`}
          axisFormatter={(value) => `${Math.round(value)}%`}
          secondaryFormatter={fmtInt}
          secondaryTitle="Absent"
          maxXLabels={7}
          footer={
            worst && (
              <div className="text-muted px-1 pt-1" style={{ fontSize: '0.68rem' }}>
                Weakest day: <span className="fw-semibold">{worst.weekday}</span>
                {' at '}{worst.rate_display}{' over '}{fmtInt(worst.working_days)} owed day(s).
              </div>
            )
          }
        />
      </div>
    </WidgetBoundary>
  )
}

const AttendanceByGroup = ({ widgets, queryParams, widget, filters }) => {
  const [by, setBy] = useState('department')
  const query = useWidgetQuery(widgets, 'hr.attendance_breakdown', { ...queryParams, by })
  const { value: data } = useLastGood(query.data)

  const rows = useMemo(
    () => (data?.rows || [])
      // A group with no owed days has no rate. Ranking it as zero would put it
      // at the bottom of a "worst first" list on the strength of having no data.
      .filter((row) => row.rate !== null && row.rate !== undefined)
      .slice(0, 8)
      .map((row) => ({ label: `${row.key} (${row.employees})`, value: Number(row.rate.toFixed(1)) })),
    [data],
  )

  return (
    <Frame
      icon="solar:ranking-broken"
      iconClass="text-warning"
      title="Weakest groups first"
      right={(
        <>
          {/* The dropdown renders `w-100`, so the width belongs on a wrapper
              rather than on its own control -- passing `style` reaches the inner
              box and leaves the outer one filling the header. Clamped rather
              than fixed: at 150px beside an Export button it pushed the frame
              title out of a third-width card on a 1366 laptop. */}
          <div style={{ width: 'clamp(112px, 40%, 150px)' }} className="flex-shrink-1">
            <UniversalSearchableDropdown
              size="sm"
              name="attendance-breakdown-by"
              options={BREAKDOWN_DIMENSIONS}
              value={by}
              valueKey="id"
              labelKey="name"
              searchable={false}
              isClearable={false}
              renderInPortal
              onChange={(event) => setBy(event.target.value)}
            />
          </div>
          <WidgetExports widget={widget} filters={filters} />
        </>
      )}>
      <WidgetBoundary
        bare
        minHeight={220}
        status={query.status === 'loading' && data ? 'ready' : query.status}
        error={query.error}
        isEmpty={query.status === 'ready' && !rows.length}
        emptyMessage="Nothing to compare"
        emptyHint="Groups appear here once they have days owed in this period."
        onRetry={query.refetch}>
        <div className="p-2 flex-grow-1">
          <RankedBarChart
            bare
            title=""
            data={rows}
            color="#f59e0b"
            height={Math.max(200, rows.length * 26 + 30)}
            valueFormatter={(value) => `${value}%`}
            labelFormatter={(value) => `${value}%`}
            emptyText="Nothing to compare."
          />
        </div>
      </WidgetBoundary>
    </Frame>
  )
}

/**
 * The people carrying the shortfall.
 *
 * A group ranking says which department is behind; it cannot say whether that is
 * forty people slightly down or three people who have not been in for a
 * fortnight, and those need completely different actions. This closes that gap,
 * and it is the frame that turns the whole band from a report into a to-do list.
 *
 * Ranked by days LOST rather than by rate, for the reason the provider states: a
 * rate puts a part-timer with two owed days and one absence above someone with
 * twenty owed days and eight absences, and the second person is the one to talk
 * to.
 */
const Watchlist = ({ attendance, filters }) => {
  const { value: data } = useLastGood(attendance.data)
  const rows = data?.watchlist || []

  return (
    <Frame
      icon="solar:user-speak-rounded-broken"
      iconClass="text-danger"
      title="People to talk to"
      hint="most days lost first"
      right={
        <Link href={attendanceLink({ filters })} className="text-decoration-none"
              style={{ fontSize: '0.72rem' }}>
          Records →
        </Link>
      }>
      <WidgetBoundary
        bare
        minHeight={220}
        status={attendance.status === 'loading' && data ? 'ready' : attendance.status}
        error={attendance.error}
        isEmpty={attendance.status === 'ready' && !rows.length}
        emptyMessage="Nobody is behind"
        emptyHint="People with absences or unrecorded owed days appear here, worst first."
        onRetry={attendance.refetch}>
        <div style={{ maxHeight: 268, overflowY: 'auto' }}>
          {rows.map((row) => (
            <div key={row.employee_id}
                 className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
              <div className="min-w-0 flex-grow-1">
                {/* Into the register, searched to this person and filtered to
                    absences -- which is the query somebody clicking a name on a
                    watchlist was about to type. */}
                <Link
                  href={attendanceLink({
                    filters, search: row.employee_id, status: row.absent ? 'absent' : undefined,
                  })}
                  className="fw-semibold text-truncate d-block text-body text-decoration-none"
                  style={{ fontSize: '0.78rem' }}
                  title={`${row.name} · ${row.employee_id}`}>
                  {row.name}
                </Link>
                <div className="text-muted text-truncate" style={{ fontSize: '0.66rem' }}>
                  {[row.department, row.location].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div className="d-flex align-items-center gap-1 flex-shrink-0">
                {row.absent > 0 && (
                  <Badge bg="danger-subtle" text="danger-emphasis"
                         title={`${row.absent} recorded absence(s)`}
                         style={{ fontSize: '0.62rem' }}>
                    {row.absent}A
                  </Badge>
                )}
                {row.late > 0 && (
                  <Badge bg="warning-subtle" text="warning-emphasis"
                         title={`${row.late} late arrival(s)`}
                         style={{ fontSize: '0.62rem' }}>
                    {row.late}L
                  </Badge>
                )}
                {row.unrecorded_days > 0 && (
                  <Badge bg="secondary-subtle" text="secondary-emphasis"
                         title={`${row.unrecorded_days} owed day(s) with no record at all`}
                         style={{ fontSize: '0.62rem' }}>
                    {row.unrecorded_days}?
                  </Badge>
                )}
                <Badge bg={`${rateVariant(row.rate)}-subtle`} text={`${rateVariant(row.rate)}-emphasis`}
                       title={`${row.present} of ${row.working_days} owed day(s) attended`}
                       style={{ fontSize: '0.64rem', minWidth: 46 }}>
                  {ratePercent(row.rate)}
                </Badge>
              </div>
            </div>
          ))}
          {rows.length > 0 && (
            <div className="px-3 py-2 text-muted" style={{ fontSize: '0.66rem' }}>
              A = absences · L = late · ? = owed days with no record at all.
            </div>
          )}
        </div>
      </WidgetBoundary>
    </Frame>
  )
}

const AttendanceBand = ({ widgets, queryParams, filters, attendance }) => {
  const { value: data } = useLastGood(attendance.data)
  const totals = data?.totals || {}
  const quality = data?.data_quality || {}
  const gaugeHeight = useChartHeight(150, { narrow: 130, floor: 120 })

  const segments = useMemo(() => ([
    { key: 'present', label: 'Present', value: totals.present || 0, color: STATUS_COLORS.present },
    { key: 'late', label: 'Late', value: totals.late || 0, color: STATUS_COLORS.late },
    { key: 'half_day', label: 'Half day', value: totals.half_day || 0, color: STATUS_COLORS.half_day },
    { key: 'on_leave', label: 'On leave', value: totals.on_leave || 0, color: STATUS_COLORS.on_leave },
    { key: 'exchanged_leave', label: 'Exchanged', value: totals.exchanged_leave || 0, color: STATUS_COLORS.exchanged_leave },
    { key: 'absent', label: 'Absent', value: totals.absent || 0, color: STATUS_COLORS.absent },
    // Named, never folded into the rate. A percentage that absorbs unrecorded
    // days reports a data-entry problem as a performance one.
    { key: 'unrecorded', label: 'Not recorded', value: totals.unrecorded_days || 0, color: STATUS_COLORS.unrecorded },
  ].filter((segment) => segment.value > 0)), [totals])

  const hasSummary = Boolean(widgets['hr.attendance_summary'])
  const hasSeries = Boolean(widgets['hr.attendance_series'])
  const hasBreakdown = Boolean(widgets['hr.attendance_breakdown'])
  if (!hasSummary && !hasSeries && !hasBreakdown) return null

  return (
    <>
      <Row className="g-3 mb-3">
        <Col xs={12} xl={8}>
          <Frame
            icon="solar:chart-2-broken"
            title="Attendance over the period"
            hint="columns are days · the line is the rate">
            <div className="p-2">
              {hasSeries ? (
                <AttendanceTrend
                  widgets={widgets}
                  queryParams={queryParams}
                  filters={filters}
                  widget={widgets['hr.attendance_series']}
                  lowCoverage={Boolean(quality.coverage_is_low)}
                />
              ) : (
                <div className="text-muted p-3" style={{ fontSize: '0.78rem' }}>
                  The attendance trend is not available to you.
                </div>
              )}
            </div>
          </Frame>
        </Col>

        <Col xs={12} xl={4}>
          <Card className="h-100 mb-0">
            <CardBody className="p-2 d-flex flex-column gap-2">
              <WidgetBoundary
                bare
                minHeight={200}
                status={attendance.status === 'loading' && data ? 'ready' : attendance.status}
                error={attendance.error}
                onRetry={attendance.refetch}>
                <>
                  <Row className="g-2">
                    <Col xs={6}>
                      <GaugeCard
                        bare
                        value={quality.coverage_is_low ? null : (totals.rate ?? null)}
                        label="Attendance"
                        caption={quality.coverage_is_low ? 'Not reliable' : 'of owed days'}
                        color={`var(--bs-${rateVariant(totals.rate)})`}
                        height={gaugeHeight}
                      />
                    </Col>
                    <Col xs={6}>
                      <GaugeCard
                        bare
                        value={quality.coverage ?? null}
                        label="Coverage"
                        caption="of days recorded"
                        color={`var(--bs-${quality.coverage_is_low ? 'danger' : 'info'})`}
                        height={gaugeHeight}
                      />
                    </Col>
                  </Row>

                  <RateBar
                    title="How the days went"
                    icon="solar:calendar-broken"
                    segments={segments}
                    totalLabel="Owed days"
                    valueFormatter={fmtInt}
                    emptyText="No days owed in this period."
                  />

                  {(quality.unrecorded_days > 0 || quality.employees_without_schedule > 0) && (
                    <div className="d-flex align-items-start gap-2 px-2 py-2 rounded-3 bg-warning-subtle text-warning-emphasis">
                      <IconifyIcon icon="solar:info-circle-bold" className="fs-16 mt-1 flex-shrink-0" />
                      <div style={{ fontSize: '0.72rem' }}>
                        <span className="fw-semibold">
                          {quality.coverage_is_low
                            ? 'Largely unrecorded. '
                            : 'Excluded from the rate: '}
                        </span>
                        {[
                          quality.unrecorded_days
                            ? `${quality.unrecorded_days} owed day(s) with no record`
                            : null,
                          quality.employees_without_schedule
                            ? `${quality.employees_without_schedule} employee(s) with no work schedule`
                            : null,
                        ].filter(Boolean).join(' · ')}.
                      </div>
                    </div>
                  )}
                </>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Three frames, a third each. Between them: which day, which group, which
          person -- the three ways an aggregate rate can be broken down into
          something somebody can act on this morning. */}
      <Row className="g-3 mb-3">
        {/* Three across from `xl` up, two from `lg`, one below.
            `xl` rather than `xxl` because at 1200-1399 the old split put the
            weekday chart and the group ranking side by side and then dropped the
            watchlist to full width underneath -- a third of the page of
            two-column list stretched across twelve, which is exactly the shape
            this band was rebuilt to avoid. At `lg` the watchlist still takes the
            full row, and that is fine: it is a list, not a chart, so width costs
            it nothing. */}
        {hasSummary && (
          <Col xs={12} lg={6} xl={4}>
            <Frame
              icon="solar:calendar-date-broken"
              iconClass="text-info"
              title="The weekly pattern"
              hint="rate by day of week">
              <WeekdayPattern attendance={attendance} />
            </Frame>
          </Col>
        )}
        {hasBreakdown && (
          <Col xs={12} lg={6} xl={4}>
            <AttendanceByGroup
              widgets={widgets}
              queryParams={queryParams}
              filters={filters}
              widget={widgets['hr.attendance_breakdown']}
            />
          </Col>
        )}
        {hasSummary && (
          <Col xs={12} xl={4}>
            <Watchlist attendance={attendance} filters={filters} />
          </Col>
        )}
      </Row>
    </>
  )
}

export default AttendanceBand
