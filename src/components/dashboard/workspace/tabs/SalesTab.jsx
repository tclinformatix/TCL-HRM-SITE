'use client'

import { useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import StatTile from '@/components/dashboard/StatTile'
import TrendChart from '@/components/dashboard/TrendChart'
import BarList from '@/components/dashboard/BarList'
import { fmtAmount, fmtCompact, fmtInt, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery, { invalidateDashboard } from '@/hooks/useDashboardQuery'
import BlockingCard from '../BlockingCard'
import ModuleApprovalsBand from '../ModuleApprovalsBand'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import useErpScope from '../useErpScope'
import { useWidgetMap } from '../finance/useFinanceData'
import {
  ageingRows, amount, customerRows, overdueRows, overdueShare, plural, reportLink, revenueTrend,
} from '../sales/salesAnalytics'

/**
 * Sales, over ERP's order-to-cash chain.
 *
 *   1. KPI rail          -- net sales, backlog, delivered-not-invoiced, receivables, DSO
 *   2. Revenue trend     -- posted revenue per month (sales documents, construction billing, other)
 *   3. Top customers     -- who bought most in the period, and what each still owes
 *   4. Receivables age   -- what is owed today by days past due
 *
 * Every figure is the matching sales report's own (see `analytics/sales/service.py` in ERP);
 * each card's download is that report, through the manifest's exports.
 *
 * Every band mounts only if the manifest named its widget. The trend asks for the
 * twelve months ending where the period ends — a one-month period is one bar. The
 * ageing reads "today" and is never sent the period, so the range control does not
 * miss its cache for an answer that cannot change.
 */

const ENDPOINTS = {
  'sales.summary': '/api/analytics/sales/summary/',
  'sales.series': '/api/analytics/sales/series/',
  'sales.customers': '/api/analytics/sales/customers/',
  'sales.ageing': '/api/analytics/sales/ageing/',
}

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const useSalesQuery = (widgets, key, params) => {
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

const SalesTab = ({ tab, filters, queryParams, approvals }) => {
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

  const asAt = useMemo(() => ({ company_id: companyId }), [companyId])

  const exportFilters = useMemo(() => ({
    company: companyId, date_range: { from: queryParams?.date_from, to: queryParams?.date_to },
  }), [companyId, queryParams?.date_from, queryParams?.date_to])

  const summary = useSalesQuery(widgets, 'sales.summary', params)
  const series = useSalesQuery(widgets, 'sales.series', trendParams)
  const customers = useSalesQuery(widgets, 'sales.customers', params)
  const ageing = useSalesQuery(widgets, 'sales.ageing', asAt)

  const { value: s } = useLastGood(summary.data)
  const { value: trend } = useLastGood(series.data)
  const { value: top } = useLastGood(customers.data)
  const { value: aged } = useLastGood(ageing.data)

  const chart = useMemo(() => revenueTrend(trend?.buckets || []), [trend])
  const customerList = useMemo(() => customerRows(top?.customers || [], fmtCompact), [top])
  const ageingList = useMemo(() => ageingRows(aged?.buckets || []), [aged])
  const overdueList = useMemo(() => overdueRows(aged?.overdue_customers || []), [aged])

  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/analytics/sales/')
    ;[summary, series, customers, ageing].forEach((query) => query.refresh?.())
  }, [summary, series, customers, ageing])

  if (!erp.isReady) {
    return <WidgetBoundary status={erp.status === 'ready' ? 'loading' : erp.status} error={erp.error}
                           onRetry={erp.refetch} minHeight={220} />
  }
  if (unmapped.includes('company')) {
    return (
      <BlockingCard icon="solar:link-broken-broken" title="This company is not known to the ERP service">
        It exists in HR but has no ERP counterpart yet, so its sales cannot be resolved.
      </BlockingCard>
    )
  }
  if (!companyId) {
    return (
      <BlockingCard icon="solar:buildings-3-broken" title="Choose a company to see its sales">
        Sales and receivables are in each company&apos;s own currency and ledger; two cannot be added together.
      </BlockingCard>
    )
  }

  const share = overdueShare(s?.receivable_open, s?.receivable_overdue)

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={refreshAll}>
          Refresh
        </button>
      </div>

      {widgets['sales.summary'] && (
        <WidgetBoundary status={summary.status} error={summary.error} onRetry={summary.refetch} minHeight={110}>
          <Row className="g-3 mb-3">
            <Col xs={6} md={4} xl>
              <StatTile label="Net sales" icon="solar:bill-list-broken" variant="primary"
                        value={fmtCompact(amount(s?.net_sales) || 0)}
                        sub={`${plural(s?.invoices || 0, 'invoice')} · ${fmtCompact(amount(s?.credited) || 0)} credited`}
                        href={reportLink('sales-register', companyId)} />
            </Col>
            <Col xs={6} md={4} xl>
              <StatTile label="Order backlog" icon="solar:clipboard-list-broken" variant="info"
                        value={fmtCompact(amount(s?.backlog_value) || 0)}
                        sub={`${plural(s?.open_orders || 0, 'open order')} · ${plural(s?.late_lines || 0, 'late line')}`}
                        href={reportLink('open-orders', companyId)} />
            </Col>
            <Col xs={6} md={4} xl>
              <StatTile label="Delivered, not invoiced" icon="solar:box-minimalistic-broken" variant="warning"
                        value={fmtCompact(amount(s?.dni_value) || 0)} sub="Goods gone, bill not raised"
                        href={reportLink('delivered-not-invoiced', companyId)} />
            </Col>
            <Col xs={6} md={6} xl>
              <StatTile label="Receivables" icon="solar:wallet-money-broken" variant="danger"
                        value={fmtCompact(amount(s?.receivable_open) || 0)}
                        sub={share === null ? 'Nothing owed' : `${share}% overdue`}
                        href={reportLink('ar-ageing', companyId)} />
            </Col>
            <Col xs={12} md={6} xl>
              <StatTile label="DSO" icon="solar:calendar-broken" variant="secondary"
                        value={s?.dso_days != null ? `${s.dso_days} days` : '—'}
                        sub="Open receivables vs billing in the period"
                        href={reportLink('dso', companyId)} />
            </Col>
          </Row>
        </WidgetBoundary>
      )}

      <ModuleApprovalsBand approvals={approvals} filters={filters} module="Sales" title="Sales approvals" />

      <Row className="g-3 mb-3">
        {widgets['sales.series'] && (
          <Col xs={12} xl={widgets['sales.customers'] ? 8 : 12}>
            <Card className="h-100 mb-0">
              <CardBody>
                <BandHeader title="Revenue trend" sub="Posted revenue per month, last 12 months"
                            widget={widgets['sales.series']} exportFilters={exportFilters} />
                <WidgetBoundary bare minHeight={200} status={series.status} error={series.error}
                                onRetry={series.refetch}
                                isEmpty={series.status === 'ready' && !chart.series.length}
                                emptyMessage="No revenue posted in the last 12 months">
                  <TrendChart title="" bare type="column" stacked height={height}
                              categories={chart.categories} series={chart.series}
                              valueFormatter={fmtAmount} axisFormatter={fmtCompact} maxXLabels={12} />
                </WidgetBoundary>
              </CardBody>
            </Card>
          </Col>
        )}
        {widgets['sales.customers'] && (
          <Col xs={12} xl={widgets['sales.series'] ? 4 : 12}>
            <Card className="h-100 mb-0">
              <CardBody>
                <BandHeader title="Top customers"
                            sub={`Top ${customerList.length} of ${fmtInt(top?.customer_count || 0)} by net sales`}
                            widget={widgets['sales.customers']} exportFilters={exportFilters} />
                <WidgetBoundary bare minHeight={200} status={customers.status} error={customers.error}
                                onRetry={customers.refetch}
                                isEmpty={customers.status === 'ready' && !customerList.length}
                                emptyMessage="No sales in this period">
                  <BarList rows={customerList} valueFormatter={fmtCompact} />
                </WidgetBoundary>
              </CardBody>
            </Card>
          </Col>
        )}
      </Row>

      {widgets['sales.ageing'] && (
        <Row className="g-3 mb-3">
          <Col xs={12}>
            <Card className="mb-0">
              <CardBody>
                <BandHeader title="Receivables by age"
                            sub={aged ? `As at ${aged.as_of} · ${fmtCompact(amount(aged.total_open) || 0)} open, ${fmtCompact(amount(aged.credits) || 0)} unapplied credits` : ''}
                            widget={widgets['sales.ageing']} exportFilters={exportFilters} />
                <WidgetBoundary bare minHeight={160} status={ageing.status} error={ageing.error}
                                onRetry={ageing.refetch}
                                isEmpty={ageing.status === 'ready' && !amount(aged?.total_open)}
                                emptyMessage="Nothing is owed">
                  <Row className="g-3">
                    <Col xs={12} lg={7}><BarList rows={ageingList} valueFormatter={fmtCompact} /></Col>
                    <Col xs={12} lg={5}>
                      <div className="text-muted mb-1" style={{ fontSize: '0.72rem' }}>Most overdue</div>
                      <BarList rows={overdueList} valueFormatter={fmtCompact} emptyText="Nothing overdue." />
                    </Col>
                  </Row>
                </WidgetBoundary>
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}
    </>
  )
}

export default SalesTab
