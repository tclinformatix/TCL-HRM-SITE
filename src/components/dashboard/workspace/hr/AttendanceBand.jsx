'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import GaugeCard from '@/components/dashboard/GaugeCard'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import RateBar from '@/components/dashboard/RateBar'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtInt, useChartHeight, useIsNarrow, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { useWidgetQuery } from './useHRData'
import { forecast } from './hrAnalytics'

/**
 * Attendance: the trend, where it is heading, what it is made of, and who is
 * dragging it.
 *
 * `hr.attendance_series` has been permitted in the manifest and backed by a
 * working provider since the workspace was built, and nothing rendered it — so
 * the HR page has never had a trend line. It is the centrepiece here.
 *
 * ## The forecast tail
 *
 * The rate line continues past the last real bucket as a dashed projection,
 * drawn from a least-squares fit over the buckets on screen. It appears only
 * when the fit supports it (`forecast()` returns `null` below r²=0.3) and never
 * when the source has flagged low coverage — a projection from a period that was
 * barely recorded forecasts the sync, not the workforce.
 *
 * The two series share one x-axis and are deliberately the same colour: it is
 * one quantity, measured then projected, and drawing the projection in a second
 * hue would imply it is a second thing.
 *
 * ## The coverage gauge
 *
 * Beside the rate, and it is the more important of the two. `coverage` is the
 * share of owed days that have any record at all, and every attendance figure on
 * this page is only as trustworthy as it. The backend computes it precisely so
 * that a rate cannot be read without it.
 */

const RATE_COLOR = '#6366f1'
const STATUS_COLORS = {
  present: '#22c55e',
  late: '#f59e0b',
  half_day: '#eab308',
  on_leave: '#0ea5e9',
  exchanged_leave: '#8b5cf6',
  absent: '#ef4444',
  unrecorded: '#94a3b8',
}

const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 95) return 'success'
  if (rate >= 85) return 'warning'
  return 'danger'
}

/** Human label for a projected bucket, so the axis does not invent dates. */
const projectedLabel = (index) => `+${index + 1}`

const AttendanceTrend = ({ widgets, queryParams, filters, widget, lowCoverage }) => {
  const query = useWidgetQuery(widgets, 'hr.attendance_series', queryParams)
  const { value: data } = useLastGood(query.data)
  const narrow = useIsNarrow()
  const height = useChartHeight(300, { narrow: 240, floor: 220 })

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
      minHeight={260}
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

const AttendanceByGroup = ({ widgets, queryParams, widget, filters }) => {
  const [by, setBy] = useState('department')
  const query = useWidgetQuery(widgets, 'hr.attendance_breakdown', { ...queryParams, by })
  const { value: data } = useLastGood(query.data)

  const rows = useMemo(
    () => (data?.rows || [])
      // A group with no owed days has no rate. Ranking it as zero would put it
      // at the bottom of a "worst first" list on the strength of having no data.
      .filter((row) => row.rate !== null && row.rate !== undefined)
      .slice(0, 12)
      .map((row) => ({ label: `${row.key} (${row.employees})`, value: Number(row.rate.toFixed(1)) })),
    [data],
  )

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:ranking-broken" className="text-warning fs-18" />
            <span className="fw-semibold text-truncate" style={{ fontSize: '0.85rem' }}>
              Weakest groups first
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <Form.Select size="sm" style={{ width: 140, fontSize: '0.76rem' }} value={by}
                         onChange={(event) => setBy(event.target.value)}>
              <option value="department">By department</option>
              <option value="location">By location</option>
            </Form.Select>
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>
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
              height={Math.max(200, rows.length * 26 + 40)}
              valueFormatter={(value) => `${value}%`}
              labelFormatter={(value) => `${value}%`}
              emptyText="Nothing to compare."
            />
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const AttendanceBand = ({ widgets, queryParams, filters, attendance }) => {
  const { value: data } = useLastGood(attendance.data)
  const totals = data?.totals || {}
  const quality = data?.data_quality || {}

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

  const hasSeries = Boolean(widgets['hr.attendance_series'])
  const hasBreakdown = Boolean(widgets['hr.attendance_breakdown'])
  if (!widgets['hr.attendance_summary'] && !hasSeries && !hasBreakdown) return null

  return (
    <>
      <Row className="g-3 mb-3">
        <Col xs={12} xl={8}>
          <Card className="h-100 mb-0">
            <CardBody className="p-0">
              <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
                <IconifyIcon icon="solar:chart-2-broken" className="text-primary fs-18" />
                <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>
                  Attendance over the period
                </span>
                <span className="text-muted d-none d-md-inline ms-auto" style={{ fontSize: '0.68rem' }}>
                  columns are days · the line is the rate
                </span>
              </div>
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
            </CardBody>
          </Card>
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
                        caption={quality.coverage_is_low ? 'Not reliable yet' : 'of owed days met'}
                        color={`var(--bs-${rateVariant(totals.rate)})`}
                        height={150}
                      />
                    </Col>
                    <Col xs={6}>
                      <GaugeCard
                        bare
                        value={quality.coverage ?? null}
                        label="Coverage"
                        caption="of owed days recorded"
                        color={`var(--bs-${quality.coverage_is_low ? 'danger' : 'info'})`}
                        height={150}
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

      {hasBreakdown && (
        <Row className="g-3 mb-3">
          <Col xs={12}>
            <AttendanceByGroup
              widgets={widgets}
              queryParams={queryParams}
              filters={filters}
              widget={widgets['hr.attendance_breakdown']}
            />
          </Col>
        </Row>
      )}
    </>
  )
}

export default AttendanceBand
