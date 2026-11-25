'use client'

import { useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import StatTile from '@/components/dashboard/StatTile'
import TrendChart from '@/components/dashboard/TrendChart'
import BarList from '@/components/dashboard/BarList'
import { fmtAmount, fmtCompact, fmtInt, fmtPercent, fmtQty, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery, { invalidateDashboard } from '@/hooks/useDashboardQuery'
import BlockingCard from '../BlockingCard'
import ModuleApprovalsBand from '../ModuleApprovalsBand'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import useErpScope from '../useErpScope'
import { useWidgetMap } from '../finance/useFinanceData'
import {
  amount, itemRows, plural, productionTrend, reportLink, varianceTone, workCenterRows,
} from '../production/productionAnalytics'

/**
 * Production, over ERP's plant chain.
 *
 *   1. KPI rail          -- output at standard, value yield, variance, WIP, utilisation
 *   2. Trend             -- output per month (columns) against variance on closed orders (line, own axis)
 *   3. Products          -- what was made, actual against standard unit cost, yield
 *   4. Work centers      -- hours used against hours available
 *
 * Every figure is the matching production report's own (see `analytics/production/service.py`
 * in ERP); each card's download is that report, through the manifest's exports.
 * The trend asks for the twelve months ending where the period ends.
 */

const ENDPOINTS = {
  'production.summary': '/api/analytics/production/summary/',
  'production.series': '/api/analytics/production/series/',
  'production.items': '/api/analytics/production/items/',
  'production.work_centers': '/api/analytics/production/work-centers/',
}

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const useProductionQuery = (widgets, key, params) => {
  const widget = widgets[key]
  return useDashboardQuery({
    endpoint: widget?.endpoint || ENDPOINTS[key],
    service: 'erp',
    params,
    enabled: Boolean(widget) && Boolean(params?.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
    refreshOnFocus: true,
  })
}

const BandHeader = ({ title, sub, widget, exportFilters }) => (
  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
    <div>
      <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>{title}</div>
      {sub && <div className="text-muted" style={{ fontSize: '0.7rem' }}>{sub}</div>}
    </div>
    {widget && <WidgetExports widget={widget} filters={exportFilters} />}
  </div>
)

const ProductionTab = ({ tab, filters, queryParams, approvals }) => {
  const widgets = useWidgetMap(tab)
  const erp = useErpScope()
  const { filters: erpFilters, unmapped } = useMemo(() => erp.translate(filters), [erp, filters])
  const companyId = erpFilters.company || ''
  const height = useChartHeight(280, { narrow: 240, floor: 220 })

  const params = useMemo(() => ({
    company_id: companyId, date_from: queryParams?.date_from, date_to: queryParams?.date_to,
  }), [companyId, queryParams?.date_from, queryParams?.date_to])

  const trendParams = useMemo(() => {
    const end = queryParams?.date_to ? new Date(`${queryParams.date_to}T00:00:00`) : new Date()
    const start = new Date(end.getFullYear(), end.getMonth() - 11, 1)
    return { company_id: companyId, date_from: iso(start), date_to: iso(end) }
  }, [companyId, queryParams?.date_to])

  const exportFilters = useMemo(() => ({
    company: companyId, date_range: { from: queryParams?.date_from, to: queryParams?.date_to },
  }), [companyId, queryParams?.date_from, queryParams?.date_to])

  const summary = useProductionQuery(widgets, 'production.summary', params)
  const series = useProductionQuery(widgets, 'production.series', trendParams)
  const items = useProductionQuery(widgets, 'production.items', params)
  const centers = useProductionQuery(widgets, 'production.work_centers', params)

  const { value: s } = useLastGood(summary.data)
  const { value: trend } = useLastGood(series.data)
  const { value: made } = useLastGood(items.data)
  const { value: wc } = useLastGood(centers.data)

  const chart = useMemo(() => productionTrend(trend?.buckets || []), [trend])
  const itemList = useMemo(() => itemRows(made?.items || [], fmtCompact), [made])
  const centerList = useMemo(() => workCenterRows(wc?.work_centers || []), [wc])
  const centerMax = useMemo(() => Math.max(100, ...centerList.map((r) => r.value)), [centerList])

  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/analytics/production/')
    ;[summary, series, items, centers].forEach((query) => query.refresh?.())
  }, [summary, series, items, centers])

  if (!erp.isReady) {
    return <WidgetBoundary status={erp.status === 'ready' ? 'loading' : erp.status} error={erp.error}
                           onRetry={erp.refetch} minHeight={220} />
  }
  if (unmapped.includes('company')) {
    return (
      <BlockingCard icon="solar:link-broken-broken" title="This company is not known to the ERP service">
        It exists in HR but has no ERP counterpart yet, so its production cannot be resolved.
      </BlockingCard>
    )
  }
  if (!companyId) {
    return (
      <BlockingCard icon="solar:buildings-3-broken" title="Choose a company to see its production">
        Production costs are in each company&apos;s own currency and ledger; two cannot be added together.
      </BlockingCard>
    )
  }

  const variance = amount(s?.total_variance)

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={refreshAll}>
          Refresh
        </button>
      </div>

      {widgets['production.summary'] && (
        <WidgetBoundary status={summary.status} error={summary.error} onRetry={summary.refetch} minHeight={110}>
          <Row className="g-3 mb-3">
            <Col xs={6} md={4} xl>
              <StatTile label="Output at standard" icon="solar:box-broken" variant="primary"
                        value={fmtCompact(amount(s?.output_value) || 0)}
                        sub={plural(s?.receipts || 0, 'posted receipt')}
                        href={reportLink('production-output', companyId)} />
            </Col>
            <Col xs={6} md={4} xl>
              <StatTile label="Value yield" icon="solar:graph-up-broken" variant="info"
                        value={fmtPercent(amount(s?.value_yield_percent))}
                        sub={s?.orders_completed
                          ? `${plural(s.orders_completed, 'order')} completed · ${fmtInt(s.below_plan || 0)} below plan`
                          : 'No order completed'}
                        href={reportLink('production-yield', companyId)} />
            </Col>
            <Col xs={6} md={4} xl>
              <StatTile label="Variance" icon="solar:scale-broken" variant={varianceTone(s?.total_variance)}
                        value={fmtCompact(variance || 0)}
                        sub={s?.orders_closed
                          ? `${plural(s.orders_closed, 'order')} closed · ${fmtPercent(amount(s.variance_percent))} of standard${variance > 0 ? ' (adverse)' : variance < 0 ? ' (favourable)' : ''}`
                          : 'No order closed'}
                        href={reportLink('cost-per-unit', companyId)} />
            </Col>
            <Col xs={6} md={6} xl>
              <StatTile label="Work in progress" icon="solar:hourglass-broken" variant="warning"
                        value={fmtCompact(amount(s?.wip_value) || 0)}
                        sub={`${plural(s?.wip_orders || 0, 'open order')} at the period end`}
                        href={reportLink('wip-balance', companyId)} />
            </Col>
            <Col xs={12} md={6} xl>
              <StatTile label="Utilisation" icon="solar:stopwatch-broken" variant="secondary"
                        value={fmtPercent(amount(s?.utilisation_percent))}
                        sub={`${fmtQty(amount(s?.used_hours) || 0)} of ${fmtQty(amount(s?.available_hours) || 0)} hours`}
                        href={reportLink('work-center-utilisation', companyId)} />
            </Col>
          </Row>
        </WidgetBoundary>
      )}

      <ModuleApprovalsBand approvals={approvals} filters={filters} module="Production" title="Production approvals" />

      <Row className="g-3 mb-3">
        {widgets['production.series'] && (
          <Col xs={12} xl={widgets['production.items'] ? 8 : 12}>
            <Card className="h-100 mb-0">
              <CardBody>
                <BandHeader title="Output & variance" sub="Output at standard per month, and the variance on orders closed, last 12 months"
                            widget={widgets['production.series']} exportFilters={exportFilters} />
                <WidgetBoundary bare minHeight={200} status={series.status} error={series.error}
                                onRetry={series.refetch}
                                isEmpty={series.status === 'ready' && !chart.series.length}
                                emptyMessage="No production output in the last 12 months">
                  <TrendChart title="" bare type="column" height={height}
                              categories={chart.categories} series={chart.series}
                              valueFormatter={fmtAmount} axisFormatter={fmtCompact}
                              secondaryFormatter={fmtCompact} secondaryTitle="Variance" maxXLabels={12} />
                </WidgetBoundary>
              </CardBody>
            </Card>
          </Col>
        )}
        {widgets['production.items'] && (
          <Col xs={12} xl={widgets['production.series'] ? 4 : 12}>
            <Card className="h-100 mb-0">
              <CardBody>
                <BandHeader title="Products"
                            sub={`Top ${itemList.length} of ${fmtInt(made?.item_count || 0)} by output at standard`}
                            widget={widgets['production.items']} exportFilters={exportFilters} />
                <WidgetBoundary bare minHeight={200} status={items.status} error={items.error}
                                onRetry={items.refetch}
                                isEmpty={items.status === 'ready' && !itemList.length}
                                emptyMessage="Nothing produced in this period">
                  <BarList rows={itemList} valueFormatter={fmtCompact} />
                </WidgetBoundary>
              </CardBody>
            </Card>
          </Col>
        )}
      </Row>

      {widgets['production.work_centers'] && (
        <Row className="g-3 mb-3">
          <Col xs={12}>
            <Card className="mb-0">
              <CardBody>
                <BandHeader title="Work-center utilisation"
                            sub={wc ? `${fmtQty(amount(wc.used_hours) || 0)} of ${fmtQty(amount(wc.available_hours) || 0)} hours used across ${plural(wc.work_center_count || 0, 'work center')}` : ''}
                            widget={widgets['production.work_centers']} exportFilters={exportFilters} />
                <WidgetBoundary bare minHeight={160} status={centers.status} error={centers.error}
                                onRetry={centers.refetch}
                                isEmpty={centers.status === 'ready' && !centerList.length}
                                emptyMessage="No work centers set up">
                  <BarList rows={centerList} max={centerMax} valueFormatter={fmtPercent} />
                </WidgetBoundary>
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}
    </>
  )
}

export default ProductionTab
