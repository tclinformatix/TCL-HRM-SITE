'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import GlobalDropdown from '@/components/form/GlobalDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatusDonut from '@/components/dashboard/StatusDonut'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtInt, useChartHeight, useIsNarrow, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { useWidgetQuery } from './useHRData'
import { attritionRunRate, forecast } from './hrAnalytics'

/**
 * The workforce: how big it is, how it got there, where it is going, and who is
 * in it.
 *
 * ## Headcount is a reconstruction, and the chart says so
 *
 * `hr.headcount_series` rebuilds the headcount at each bucket from joining and
 * departure dates, because `employee_status` is a current-state column with no
 * history behind it. Its `basis` block names everybody it could not place, and
 * that count is printed under the chart rather than left on the wire — a line
 * that does not tie back to the headcount tile has to say why on the same
 * screen as the tile.
 *
 * ## Attrition, which the summary endpoint refuses to compute
 *
 * `WorkforceSummaryProvider` publishes joiners and leavers as counts and
 * explicitly declines to turn them into a turnover rate, because a rate needs an
 * average headcount over the period and the employee table keeps no history to
 * average. The series supplies exactly that history, so the run-rate is
 * computable here — and it is labelled a run-rate, annualised from this period,
 * rather than a measured annual figure.
 */

const HEADCOUNT_COLOR = '#6366f1'
const JOINER_COLOR = '#22c55e'
const LEAVER_COLOR = '#ef4444'

const STATUS_COLORS = {
  Active: '#22c55e',
  'On Leave': '#0ea5e9',
  Inactive: '#94a3b8',
  Resigned: '#f59e0b',
  Terminated: '#ef4444',
  Retired: '#8b5cf6',
  Unknown: '#cbd5e1',
}

/** Dimensions offered by `WorkforceBreakdownProvider`, in the order HR reads them. */
const DIMENSIONS = [
  { key: 'department', label: 'By department' },
  { key: 'location', label: 'By location' },
  { key: 'designation', label: 'By designation' },
  { key: 'gender', label: 'By gender' },
  { key: 'age_band', label: 'By age' },
  { key: 'tenure_band', label: 'By tenure' },
  { key: 'status', label: 'By status' },
]

const HeadcountTrend = ({ widgets, queryParams, filters, widget }) => {
  const query = useWidgetQuery(widgets, 'hr.headcount_series', queryParams)
  const { value: data } = useLastGood(query.data)
  const narrow = useIsNarrow()
  const height = useChartHeight(290, { narrow: 235, floor: 210 })

  const { categories, series, note } = useMemo(() => {
    const points = data?.points || []
    if (!points.length) return { categories: [], series: [], note: '' }

    const heads = points.map((point) => point.headcount)
    const ahead = forecast(heads, 3, { floor: 0 })
    const padding = ahead ? ahead.projected.map(() => null) : []
    const forecastLabels = ahead ? ahead.projected.map((_, index) => `+${index + 1}`) : []

    const built = [
      { name: 'Joiners', type: 'column', data: [...points.map((p) => p.joiners), ...padding], color: JOINER_COLOR },
      { name: 'Leavers', type: 'column', data: [...points.map((p) => p.leavers), ...padding], color: LEAVER_COLOR },
      { name: 'Headcount', type: 'line', opposite: true, data: [...heads, ...padding], color: HEADCOUNT_COLOR },
    ]

    if (ahead) {
      built.push({
        name: 'Headcount — projected',
        type: 'line',
        opposite: true,
        dashed: true,
        color: HEADCOUNT_COLOR,
        data: [
          ...heads.slice(0, -1).map(() => null),
          heads[heads.length - 1],
          ...ahead.projected.map((value) => Math.round(value)),
        ],
      })
    }

    const basis = data.basis || {}
    const attrition = attritionRunRate(points)

    const parts = []
    if (ahead) {
      parts.push(`Dashed: projected three ${data.granularity || 'bucket'}s ahead. ${ahead.method}`)
    }
    if (attrition) {
      parts.push(`Attrition run-rate ≈ ${attrition.annualised.toFixed(1)}%/yr (${attrition.method})`)
    }
    if (basis.unplaceable) {
      parts.push(
        `${basis.unplaceable} employee(s) are not on the line: `
        + `${basis.gone_without_a_date || 0} are no longer employed but carry no departure date, `
        + `${basis.joined_without_a_date || 0} have no joining date. `
        + 'The columns still count them, which is why the line and the tiles can differ.',
      )
    }

    return { categories: [...points.map((p) => p.bucket), ...forecastLabels], series: built, note: parts.join(' · ') }
  }, [data])

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:graph-new-broken" className="text-primary fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Headcount over time</span>
          <span className="text-muted d-none d-md-inline" style={{ fontSize: '0.68rem' }}>
            columns are movement · the line is the total
          </span>
          <div className="ms-auto">
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>
        <div className="p-2">
          <WidgetBoundary
            bare
            minHeight={250}
            status={query.status === 'loading' && data ? 'ready' : query.status}
            error={query.error}
            isEmpty={query.status === 'ready' && !(data?.points || []).length}
            emptyMessage="No movement in this period"
            emptyHint="Joining and departure dates inside the period appear here."
            onRetry={query.refetch}>
            <TrendChart
              bare
              title=""
              categories={categories}
              series={series}
              height={height}
              valueFormatter={fmtInt}
              axisFormatter={fmtInt}
              secondaryFormatter={fmtInt}
              secondaryTitle="Headcount"
              maxXLabels={narrow ? 5 : 10}
              footer={
                note && (
                  <div className="text-muted px-1 pt-1" style={{ fontSize: '0.68rem', lineHeight: 1.45 }}>
                    {note}
                  </div>
                )
              }
            />
          </WidgetBoundary>
        </div>
      </CardBody>
    </Card>
  )
}

const Composition = ({ widgets, queryParams, filters, widget }) => {
  const [by, setBy] = useState('department')
  const query = useWidgetQuery(widgets, 'hr.workforce_breakdown', { ...queryParams, by })
  const { value: data } = useLastGood(query.data)
  const narrow = useIsNarrow()
  const height = useChartHeight(280, { narrow: 230, floor: 200 })

  const rows = useMemo(() => (data?.rows || []), [data])

  // A donut for the dimensions with few, named buckets; a ranked bar for the
  // ones with a long tail. Twelve departments in a pie is a colour-matching
  // exercise, and four genders in a bar chart wastes the shape that actually
  // says "these are parts of one whole".
  const asDonut = ['gender', 'status', 'age_band', 'tenure_band'].includes(by) && rows.length <= 8

  const donutData = useMemo(
    () => rows.map((row, index) => ({
      label: row.key,
      value: row.value,
      color: STATUS_COLORS[row.key]
        || ['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6', '#94a3b8'][index % 8],
    })),
    [rows],
  )

  const barData = useMemo(
    () => rows.slice(0, 12).map((row) => ({ label: row.key, value: row.value })),
    [rows],
  )

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary fs-18" />
            <span className="fw-semibold text-truncate" style={{ fontSize: '0.85rem' }}>
              Who they are
            </span>
            {data && <Badge bg="primary-subtle" text="primary-emphasis">{data.total}</Badge>}
          </div>
          <div className="d-flex align-items-center gap-2">
            <div style={{ width: 155 }}>
              <GlobalDropdown
                options={DIMENSIONS.map((entry) => ({ value: entry.key, label: entry.label }))}
                value={by}
                onChange={(val) => val && setBy(val)}
                showLabel={false}
                isClearable={false}
                searchable={false}
                size="sm"
              />
            </div>
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>
        <WidgetBoundary
          bare
          minHeight={240}
          status={query.status === 'loading' && data ? 'ready' : query.status}
          error={query.error}
          isEmpty={query.status === 'ready' && !rows.length}
          emptyMessage="Nobody to group"
          emptyHint="Employees appear here once they are in your scope."
          onRetry={query.refetch}>
          <div className="p-2 flex-grow-1">
            {asDonut ? (
              <StatusDonut
                bare
                title=""
                data={donutData}
                totalLabel="People"
                height={height}
                valueFormatter={fmtInt}
                legendShowsValues
                emptyText="Nobody to group."
              />
            ) : (
              <RankedBarChart
                bare
                title=""
                data={barData}
                color="#6366f1"
                height={height}
                valueFormatter={fmtInt}
                labelFormatter={fmtInt}
                emptyText="Nobody to group."
              />
            )}
            {/* "Unassigned" and "Unknown" are real groups, not missing rows, and
                the provider labels them rather than dropping the people. Saying
                so here stops a reader treating the bar as a data error. */}
            {rows.some((row) => row.key === 'Unassigned' || row.key === 'Unknown') && (
              <div className="text-muted px-1 pt-1" style={{ fontSize: '0.68rem' }}>
                Employees with nothing recorded for this are grouped rather than dropped,
                so the parts add up to headcount.
              </div>
            )}
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const WorkforceBand = ({ widgets, queryParams, filters }) => {
  const hasSeries = Boolean(widgets['hr.headcount_series'])
  const hasBreakdown = Boolean(widgets['hr.workforce_breakdown'])
  if (!hasSeries && !hasBreakdown) return null

  return (
    <Row className="g-3 mb-3">
      {hasSeries && (
        <Col xs={12} xl={hasBreakdown ? 7 : 12}>
          <HeadcountTrend
            widgets={widgets}
            queryParams={queryParams}
            filters={filters}
            widget={widgets['hr.headcount_series']}
          />
        </Col>
      )}
      {hasBreakdown && (
        <Col xs={12} xl={hasSeries ? 5 : 12}>
          <Composition
            widgets={widgets}
            queryParams={queryParams}
            filters={filters}
            widget={widgets['hr.workforce_breakdown']}
          />
        </Col>
      )}
    </Row>
  )
}

export default WorkforceBand
