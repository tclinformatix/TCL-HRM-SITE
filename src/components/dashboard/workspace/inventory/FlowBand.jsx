'use client'

import { useMemo } from 'react'
import { Badge, ButtonGroup, Card, CardBody, Col, Row } from 'react-bootstrap'
import BarList from '@/components/dashboard/BarList'
import TrendChart from '@/components/dashboard/TrendChart'
import {
  fmtAmount, fmtCompact, fmtInt, useChartHeight, useLastGood,
} from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './inventoryAnalytics'
import { ledgerLink, materialIssuesLink } from './inventoryLinks'
import { FLOW_COLORS, coverTone } from './inventoryVisuals'

export const TREND_MONTHS = ['6', '12', '24']

const MONTH_LABEL = new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit' })

/**
 * What came in and what went out, month by month -- and what goes out most.
 *
 * The trend has its OWN trailing window (6/12/24 months ending where the period
 * ends), exactly as on the Procurement tab, because a one-month period is one
 * bar. The most-issued list follows the page's period, and each row opens that
 * item's ledger over it.
 */
const FlowBand = ({
  series, flow, seriesWidget, flowWidget, exportFilters, companyId, warehouse, period,
  trendMonths, onTrendMonths,
}) => {
  const height = useChartHeight(280, { narrow: 240, floor: 220 })
  const { value: trend } = useLastGood(series.data)
  const { value: movement } = useLastGood(flow.data)
  const buckets = trend?.buckets || []
  const turnover = movement?.turnover || {}

  const chart = useMemo(() => ({
    categories: buckets.map((row) => MONTH_LABEL.format(new Date(`${row.month}T00:00:00`))),
    series: [
      { name: 'Consumed', type: 'column', data: buckets.map((row) => amount(row.consumed)), color: FLOW_COLORS.consumed },
      { name: 'Received', type: 'line', data: buckets.map((row) => amount(row.received)), color: FLOW_COLORS.received },
      { name: 'Transferred in', type: 'line', dashed: true, data: buckets.map((row) => amount(row.transfers_in)), color: FLOW_COLORS.transferIn },
    ],
  }), [buckets])

  const issued = useMemo(() => (movement?.top_issued || []).map((row) => ({
    key: row.item_id,
    label: row.name,
    value: amount(row.value) ?? 0,
    sub: `${row.sku} · ${row.quantity} ${row.uom}`.trim(),
    href: ledgerLink(companyId, {
      item: row.item_id, warehouse, movementType: 'MATERIAL_ISSUE_OUT', from: period?.from, to: period?.to,
    }),
  })), [movement, companyId, warehouse, period?.from, period?.to])

  return (
    <Row className="g-3 mb-3" id="inventory-flow">
      {seriesWidget && (
        <Col xs={12} xl={flowWidget ? 8 : 12}>
          <Card className="h-100 mb-0">
            <CardBody>
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
                <div className="min-w-0">
                  <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Received vs consumed</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                    Stock value in and out, by month
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <ButtonGroup size="sm" aria-label="Trend window">
                    {TREND_MONTHS.map((months) => (
                      <button key={months} type="button"
                              className={`btn btn-sm ${trendMonths === months ? 'btn-primary' : 'btn-outline-secondary'}`}
                              style={{ fontSize: '0.7rem' }}
                              aria-pressed={trendMonths === months}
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
                              isEmpty={series.status === 'ready' && !buckets.some((row) => amount(row.received) || amount(row.consumed))}
                              emptyMessage="No stock moved in this window"
                              emptyHint="Try a longer trend window.">
                <TrendChart title="" bare type="line" height={height}
                            categories={chart.categories} series={chart.series}
                            valueFormatter={fmtAmount} axisFormatter={fmtCompact} maxXLabels={12} />
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}

      {flowWidget && (
        <Col xs={12} xl={seriesWidget ? 4 : 12}>
          <Card className="h-100 mb-0">
            <CardBody>
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <div className="min-w-0">
                  <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Most issued</div>
                  <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
                    Top {issued.length} of {fmtInt(movement?.consumed_items || 0)} items consumed this period
                  </div>
                </div>
                <WidgetExports widget={flowWidget} filters={exportFilters} />
              </div>
              <WidgetBoundary bare minHeight={200} status={flow.status} error={flow.error}
                              onRetry={flow.refetch}
                              isEmpty={flow.status === 'ready' && !issued.length}
                              emptyMessage="Nothing was consumed in this period"
                              emptyHint="Consumption is issues and write-offs, as the Turnover report counts it.">
                <>
                  <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
                    {typeof turnover.days_on_hand === 'number' && (
                      <Badge bg={`${coverTone(turnover.days_on_hand)}-subtle`}
                             text={`${coverTone(turnover.days_on_hand)}-emphasis`}
                             style={{ fontSize: '0.64rem' }}>
                        {fmtInt(turnover.days_on_hand)} days on hand
                      </Badge>
                    )}
                    {turnover.annualised && (
                      <Badge bg="primary-subtle" text="primary-emphasis" style={{ fontSize: '0.64rem' }}>
                        turns {turnover.annualised}× a year
                      </Badge>
                    )}
                  </div>
                  <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                    <BarList rows={issued} valueFormatter={fmtCompact} color={FLOW_COLORS.consumed} />
                  </div>
                  <a href={materialIssuesLink(companyId, { status: 'APPROVED', warehouse, from: period?.from, to: period?.to })}
                     className="d-inline-block mt-2 text-decoration-none" style={{ fontSize: '0.7rem' }}>
                    Open the issues behind these →
                  </a>
                </>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}
    </Row>
  )
}

export default FlowBand
