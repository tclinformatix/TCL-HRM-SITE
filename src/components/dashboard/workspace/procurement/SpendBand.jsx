'use client'

import { useMemo } from 'react'
import { ButtonGroup, Card, CardBody, Col, Row } from 'react-bootstrap'
import TrendChart from '@/components/dashboard/TrendChart'
import BarList from '@/components/dashboard/BarList'
import {
  fmtAmount, fmtCompact, fmtInt, useChartHeight, useLastGood,
} from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './procurementAnalytics'
import { FLOW_COLORS } from './procurementVisuals'
import { purchaseOrdersLink, vendorLink } from './procurementLinks'

export const TREND_MONTHS = ['6', '12', '24']

const MONTH_LABEL = new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit' })

/**
 * Spend over time on the left, who it went to on the right.
 *
 * The trend has its OWN trailing window (6/12/24 months ending where the
 * period ends) because the shell's default period is one month, and one month
 * is one bar. The supplier list follows the shell's period, like every other
 * figure on the page, and each row opens that supplier's orders in that period.
 */
const SpendBand = ({
  series, summary, seriesWidget, summaryWidget, exportFilters, companyId, period,
  trendMonths, onTrendMonths,
}) => {
  const height = useChartHeight(290, { narrow: 250, floor: 230 })
  const { value: trend } = useLastGood(series.data)
  const { value: totals } = useLastGood(summary.data)
  const buckets = trend?.buckets || []
  const suppliers = totals?.suppliers || {}

  const chart = useMemo(() => ({
    categories: buckets.map((row) => MONTH_LABEL.format(new Date(`${row.month}T00:00:00`))),
    series: [
      { name: 'Committed', type: 'column', data: buckets.map((row) => amount(row.committed)), color: FLOW_COLORS.committed },
      { name: 'Received', type: 'line', data: buckets.map((row) => amount(row.received)), color: FLOW_COLORS.received },
      { name: 'Invoiced', type: 'line', dashed: true, data: buckets.map((row) => amount(row.billed)), color: FLOW_COLORS.billed },
    ],
  }), [buckets])

  const rows = useMemo(() => (suppliers.top || []).map((row) => ({
    key: row.id || row.label,
    label: row.label,
    value: amount(row.value) ?? 0,
    sub: `${row.share_pct ?? '—'}% · ${fmtInt(row.po_count)} orders`,
    href: row.id
      ? purchaseOrdersLink(companyId, { supplier: row.id, from: period?.from, to: period?.to })
      : undefined,
  })), [suppliers.top, companyId, period?.from, period?.to])

  const top = suppliers.top?.[0]

  return (
    <Row className="g-3 mb-3">
      {seriesWidget && (
        <Col xs={12} xl={summaryWidget ? 8 : 12}>
          <Card className="h-100 mb-0">
            <CardBody>
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
                <div>
                  <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Spend trend</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                    Committed, received and invoiced, by the month each order was raised
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <ButtonGroup size="sm">
                    {TREND_MONTHS.map((months) => (
                      <button key={months} type="button"
                              className={`btn btn-sm ${trendMonths === months ? 'btn-primary' : 'btn-outline-secondary'}`}
                              style={{ fontSize: '0.7rem' }}
                              onClick={() => onTrendMonths(months)}>
                        {months}M
                      </button>
                    ))}
                  </ButtonGroup>
                  <WidgetExports widget={seriesWidget} filters={exportFilters} />
                </div>
              </div>
              <WidgetBoundary bare minHeight={200} status={series.status} error={series.error}
                              onRetry={series.refetch}
                              isEmpty={series.status === 'ready' && !buckets.length}
                              emptyMessage="No committed orders in this window"
                              emptyHint="Try a longer trend window.">
                <TrendChart title="" bare type="line" height={height}
                            categories={chart.categories} series={chart.series}
                            valueFormatter={fmtAmount} axisFormatter={fmtCompact} maxXLabels={12} />
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}

      {summaryWidget && (
        <Col xs={12} xl={seriesWidget ? 4 : 12}>
          <Card className="h-100 mb-0">
            <CardBody>
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <div>
                  <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Spend by supplier</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                    Top {rows.length} of {fmtInt(suppliers.supplier_count || 0)} · {fmtCompact(amount(suppliers.total_value) || 0)} committed
                  </div>
                </div>
              </div>
              <WidgetBoundary bare minHeight={200} status={summary.status} error={summary.error}
                              onRetry={summary.refetch}
                              isEmpty={summary.status === 'ready' && !rows.length}
                              emptyMessage="No committed spend in this period">
                <>
                  <BarList rows={rows} valueFormatter={fmtCompact} color={FLOW_COLORS.committed} />
                  {top?.id && amount(top.share_pct) >= 50 && (
                    <div className="mt-2 p-2 rounded-3 border border-warning-subtle bg-warning-subtle"
                         style={{ fontSize: '0.68rem' }}>
                      <a href={vendorLink(top.id)} className="fw-semibold text-warning-emphasis text-decoration-none">
                        {top.label}
                      </a>
                      <span className="text-body-secondary"> carries over half the spend — a single-source risk.</span>
                    </div>
                  )}
                </>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}
    </Row>
  )
}

export default SpendBand
