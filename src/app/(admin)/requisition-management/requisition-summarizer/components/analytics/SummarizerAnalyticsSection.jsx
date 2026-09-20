'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import StatTile from '@/components/dashboard/StatTile'
import TrendChart from '@/components/dashboard/TrendChart'
import StatusDonut from '@/components/dashboard/StatusDonut'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import RateBar from '@/components/dashboard/RateBar'
import WidgetBoundary from '@/components/dashboard/workspace/WidgetBoundary'
import { fmtAmount, fmtCompact, useLastGood } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { SUMMARIZER_ANALYTICS_ENDPOINT } from '../../utils/summarizerApi'
import { formatTaka } from '../../utils/formatters'

const SERIES_COLORS = { amount: '#604ae3', paid: '#16a34a', due: '#dc2626' }
const CATEGORY_COLORS = {
  FUEL: '#f59e0b',
  SUB_CONTRACTOR_FOODING: '#0ea5e9',
  BOQ_ITEM: '#604ae3',
  STAFF_MESS_FOODING: '#14b8a6',
  OVERHEAD: '#94a3b8',
}

const shortDate = (iso) => {
  const [, month, day] = iso.split('-')
  return `${Number(day)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(month) - 1]}`
}

/**
 * Summarizer analytics for the selected company and date: the day's money, how
 * much of it is summarized, what staging held back, and the last 30 days.
 * One cached request (useDashboardQuery), so switching tabs or dates back and
 * forth repaints from cache instead of re-querying.
 */
const SummarizerAnalyticsSection = ({ companyId, date }) => {
  const query = useDashboardQuery({
    endpoint: SUMMARIZER_ANALYTICS_ENDPOINT,
    service: 'erp',
    params: { company_id: companyId, date },
    enabled: Boolean(companyId && date),
  })
  const { value: data, isStale } = useLastGood(query.data)

  const view = useMemo(() => {
    if (!data) return null
    const { kpi, coverage, staging } = data
    const amount = Number(kpi.amount)
    const avg = Number(kpi.avg_daily_amount_30d)
    const vsAverage = avg > 0 && amount > 0 ? ((amount - avg) / avg) * 100 : null
    const ready = coverage.summarized + coverage.fallback
    return {
      tiles: [
        {
          label: 'Requisitioned today',
          value: formatTaka(kpi.amount),
          sub: `${kpi.projects} project${kpi.projects === 1 ? '' : 's'} · ${kpi.lines} line${kpi.lines === 1 ? '' : 's'}`,
          icon: 'solar:wallet-money-bold-duotone',
          variant: 'primary',
        },
        {
          label: 'Already paid',
          value: formatTaka(kpi.paid),
          sub: `${kpi.settled_pct}% settled`,
          icon: 'solar:check-circle-bold-duotone',
          variant: 'success',
        },
        {
          label: 'Still due',
          value: formatTaka(kpi.due),
          sub: vsAverage === null ? '30-day average unavailable' : `${vsAverage >= 0 ? '▲' : '▼'} ${Math.abs(vsAverage).toFixed(0)}% vs 30-day daily avg`,
          icon: 'solar:hourglass-line-bold-duotone',
          variant: 'danger',
        },
        {
          label: 'Summaries ready',
          value: `${ready}/${coverage.total}`,
          sub: [
            coverage.stale ? `${coverage.stale} out of date` : null,
            coverage.fallback ? `${coverage.fallback} exact-figure fallback` : null,
            coverage.failed ? `${coverage.failed} failed` : null,
          ].filter(Boolean).join(' · ') || (coverage.total ? 'All up to date' : 'Nothing staged yet'),
          icon: 'solar:magic-stick-3-bold-duotone',
          variant: coverage.stale || coverage.failed ? 'warning' : 'info',
        },
      ],
      trend: {
        categories: data.trend.map((t) => shortDate(t.date)),
        series: [
          { name: 'Requisitioned', data: data.trend.map((t) => Number(t.amount)), color: SERIES_COLORS.amount },
          { name: 'Paid', data: data.trend.map((t) => Number(t.paid)), color: SERIES_COLORS.paid },
          { name: 'Due', data: data.trend.map((t) => Number(t.due)), color: SERIES_COLORS.due },
        ],
      },
      categories: data.categories.map((c) => ({ label: c.label, value: Number(c.amount), color: CATEGORY_COLORS[c.key] || '#64748b' })),
      projects: data.top_projects.map((p) => ({ label: p.label, value: Number(p.amount) })),
      staging: [
        { key: 'staged', label: 'Staged on sheet', value: Number(staging.staged_value), color: SERIES_COLORS.amount },
        { key: 'held', label: 'Held back', value: Number(staging.held_back_value), color: '#f59e0b' },
      ],
      partialLines: staging.partial_lines,
      lines: staging.lines,
    }
  }, [data])

  if (!companyId) return null

  return (
    <CollapsibleDashboardSection
      title="Summarizer Insights"
      subtitle="Today's sheet at a glance, with the last 30 days behind it"
      icon="solar:chart-square-bold-duotone"
      iconVariant="primary"
      storageKey="requisition-summarizer-insights"
      defaultOpen
      className="mb-3"
      headerExtra={
        (query.isRefreshing || isStale) && (
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle d-inline-flex align-items-center gap-1">
            <span className="spinner-grow spinner-grow-sm" style={{ width: 8, height: 8 }} />
            Updating
          </span>
        )
      }
    >
      <WidgetBoundary
        status={view ? 'ready' : query.status}
        error={query.error}
        onRetry={query.refetch}
        minHeight={220}
      >
        {view && (
          <div className={isStale ? 'rs-insights rs-insights--stale' : 'rs-insights'}>
            <Row className="g-3 mb-3">
              {view.tiles.map((tile) => (
                <Col key={tile.label} xs={12} sm={6} xl={3}>
                  <StatTile {...tile} />
                </Col>
              ))}
            </Row>
            <Row className="g-3 mb-3">
              <Col lg={8}>
                <TrendChart
                  title="Last 30 days"
                  icon="solar:graph-new-up-bold-duotone"
                  categories={view.trend.categories}
                  series={view.trend.series}
                  valueFormatter={fmtAmount}
                  axisFormatter={fmtCompact}
                  height={260}
                />
              </Col>
              <Col lg={4}>
                <StatusDonut
                  title="Where today's money goes"
                  icon="solar:pie-chart-2-bold-duotone"
                  data={view.categories}
                  totalLabel="Total"
                  totalFormatter={fmtCompact}
                  valueFormatter={fmtAmount}
                  height={260}
                  emptyText="No lines staged for this date."
                />
              </Col>
            </Row>
            <Row className="g-3">
              <Col lg={7}>
                <RankedBarChart
                  title="Top projects today"
                  icon="solar:buildings-2-bold-duotone"
                  data={view.projects}
                  color={SERIES_COLORS.amount}
                  height={240}
                  emptyText="No projects on this date."
                />
              </Col>
              <Col lg={5}>
                <RateBar
                  title="Staged vs held back"
                  icon="solar:layers-minimalistic-bold-duotone"
                  segments={view.staging}
                  totalLabel="Requested value"
                  valueFormatter={fmtAmount}
                  emptyText="Nothing staged for this date."
                  footer={
                    <div className="d-flex align-items-center gap-2 small text-muted mt-2">
                      <IconifyIcon icon="solar:scissors-square-bold-duotone" className="text-warning fs-16" />
                      <span>
                        <strong className="text-body">{view.partialLines}</strong> of {view.lines} line{view.lines === 1 ? '' : 's'} staged
                        below the requisitioned quantity
                      </span>
                    </div>
                  }
                />
              </Col>
            </Row>
          </div>
        )}
      </WidgetBoundary>
    </CollapsibleDashboardSection>
  )
}

export default SummarizerAnalyticsSection
