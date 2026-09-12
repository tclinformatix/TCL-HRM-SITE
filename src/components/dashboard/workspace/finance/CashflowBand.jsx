'use client'

import { useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtAmount, fmtCompact, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import CashForecastPanel from './CashForecastPanel'
import { amount } from './financeAnalytics'
import { ACTIVITY_COLORS, MONEY_COLORS, moneyTone } from './financeVisuals'

/**
 * Where the cash came from and where it went.
 *
 * ## A signed ranked bar, not a waterfall
 *
 * The kit has no waterfall component, and the three sections plus a net is a
 * small enough shape that inventing one would be more code than it is worth.
 * `RankedBarChart` with `allowNegative` draws each section on a shared zero
 * axis -- which is the comparison a reader actually makes -- and the net,
 * opening and closing figures sit in the footer where a waterfall would have
 * put its final bar. `allowNegative` matters here more than anywhere else on
 * the page: investing is normally negative, and the default behaviour of
 * dropping negatives would render the section that explains where the money
 * went as an empty chart.
 *
 * ## The reconciliation line is shown even when it is fine
 *
 * Double entry guarantees the three sections sum to the movement on the cash
 * accounts, so `variance` is zero on any sound ledger. It is stated anyway, in
 * one calm line when it holds and as the headline when it does not -- the same
 * treatment the balance-sheet identity gets on the KPI rail, for the same
 * reason. A non-zero variance is a defect in the classification, and it is the
 * one number that proves the rest are trustworthy.
 */

const money = (value) => (value === null ? '—' : fmtCompact(value))

const Sections = ({ query, widget, exportFilters, height }) => {
  const { value } = useLastGood(query.data)
  const sections = value?.sections || []

  const bars = useMemo(
    () => sections.map((section) => ({
      label: section.label,
      value: amount(section.amount) ?? 0,
    })),
    [sections],
  )

  const netChange = amount(value?.net_change)

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Cash flow</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              {value?.window?.label || 'Operating, investing and financing'} · indirect method
            </div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>

        <WidgetBoundary
          bare
          minHeight={height}
          status={query.status}
          error={query.error}
          onRetry={query.refetch}
          isEmpty={query.status === 'ready' && !sections.length}
          emptyMessage="No cash movement in this period"
          emptyHint="Nothing was posted to an account this period, or none is classified as cash.">
          <>
            <RankedBarChart
              title=""
              bare
              data={bars}
              height={height - 96}
              allowNegative
              color={MONEY_COLORS.result}
              valueFormatter={fmtAmount}
              labelFormatter={fmtCompact}
            />

            {/* Where a waterfall would put its closing bar. */}
            <Row className="g-2 text-center mt-1">
              {[
                { label: 'Opening cash', value: amount(value?.opening_cash), tone: 'secondary' },
                { label: 'Net change', value: netChange, tone: moneyTone(netChange) },
                { label: 'Closing cash', value: amount(value?.closing_cash), tone: 'primary' },
              ].map((cell) => (
                <Col xs={4} key={cell.label}>
                  <div className="p-2 rounded-3 border">
                    <div className="text-muted text-uppercase fw-semibold"
                         style={{ fontSize: '0.6rem', letterSpacing: '0.05em' }}>
                      {cell.label}
                    </div>
                    <div className={`fw-bold text-${cell.tone}-emphasis`}
                         style={{ fontSize: '0.86rem' }}>
                      {money(cell.value)}
                    </div>
                  </div>
                </Col>
              ))}
            </Row>

            {/* Reassurance when it holds, headline when it does not. */}
            {value?.reconciles !== undefined && (
              <div
                className={`d-flex gap-2 mt-2 p-2 rounded-3 border ${
                  value.reconciles
                    ? 'border-success-subtle bg-success-subtle'
                    : 'border-danger-subtle bg-danger-subtle'
                }`}
                style={{ fontSize: '0.7rem', lineHeight: 1.45 }}>
                <IconifyIcon
                  icon={value.reconciles
                    ? 'solar:check-circle-broken'
                    : 'solar:danger-triangle-broken'}
                  className={`text-${value.reconciles ? 'success' : 'danger'}-emphasis flex-shrink-0 mt-1`}
                  style={{ width: 14, height: 14 }}
                />
                <div>
                  <span className="fw-semibold">
                    {value.reconciles
                      ? 'The sections reconcile to the movement in cash. '
                      : `The sections differ from the cash movement by ${money(amount(value.variance))}. `}
                  </span>
                  <span className="text-body-secondary">
                    {value.reconciles ? value.reconciliation_note : value.classification_note}
                  </span>
                </div>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const Trend = ({ query, height }) => {
  const { value } = useLastGood(query.data)
  const buckets = value?.buckets || []

  const chart = useMemo(() => ({
    categories: buckets.map((row) => row.label || row.bucket),
    series: [
      {
        name: 'Operating',
        type: 'column',
        data: buckets.map((row) => amount(row.operating)),
        color: ACTIVITY_COLORS.OPERATING,
      },
      {
        name: 'Investing',
        type: 'column',
        data: buckets.map((row) => amount(row.investing)),
        color: ACTIVITY_COLORS.INVESTING,
      },
      {
        name: 'Financing',
        type: 'column',
        data: buckets.map((row) => amount(row.financing)),
        color: ACTIVITY_COLORS.FINANCING,
      },
      {
        // On its own axis: a running BALANCE and a per-bucket FLOW are
        // different quantities, and sharing a scale flattens whichever is
        // smaller into the baseline.
        name: 'Closing cash',
        type: 'line',
        opposite: true,
        data: buckets.map((row) => amount(row.closing_cash)),
        color: MONEY_COLORS.cumulative,
      },
    ],
  }), [buckets])

  return (
    <Card className="h-100">
      <CardBody>
        <div className="mb-2">
          <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Cash flow trend</div>
          <div className="text-muted" style={{ fontSize: '0.7rem' }}>
            Bars are each bucket&apos;s flow; the line is the balance carried forward.
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={height}
          status={query.status}
          error={query.error}
          onRetry={query.refetch}
          isEmpty={query.status === 'ready' && !buckets.length}
          emptyMessage="No cash movement in this period"
          emptyHint="Widen the period, or choose a coarser granularity.">
          <TrendChart
            title=""
            bare
            categories={chart.categories}
            series={chart.series}
            height={height}
            maxXLabels={8}
            valueFormatter={fmtAmount}
            axisFormatter={fmtCompact}
            secondaryFormatter={fmtCompact}
            secondaryTitle="Cash"
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

/**
 * Cash over time: the period, the trend, and what happens next.
 *
 * The forecast is the third card here rather than stacked under the cash
 * position, where it used to be. Two reasons, and the second is the real one:
 * it is the same KIND of statement as its neighbours (cash across time, not a
 * balance at a moment), and stacking it beside the position left 524px of blank
 * column next to a KPI rail half its height.
 *
 * ## Widths
 *
 * The trend is the widest because it is the only one with a time axis to fit;
 * the sections and the forecast are both small-multiple cards. When a caller
 * lacks one of the three the rest widen to fill, so no arrangement leaves a
 * hole.
 */
const CashflowBand = ({ finance, widgets, exportFilters }) => {
  const height = useChartHeight(320, { narrow: 270, floor: 250 })

  const hasSections = Boolean(widgets['finance.cashflow'])
  const hasTrend = Boolean(widgets['finance.cashflow_series'])
  const hasForecast = Boolean(widgets['finance.cash_forecast'])
  if (!hasSections && !hasTrend && !hasForecast) return null

  // 12 columns shared out by how many of the three arrived. Spelled as a table
  // rather than computed, because the interesting cases are the ones where a
  // permission is missing and those are the ones a formula gets wrong.
  const shown = [hasSections, hasTrend, hasForecast].filter(Boolean).length
  const width = (card) => {
    if (shown === 1) return 12
    if (shown === 2) return card === 'trend' ? 7 : 5
    return { sections: 4, trend: 5, forecast: 3 }[card]
  }

  return (
    <Row className="g-3 mb-3">
      {hasSections && (
        <Col xs={12} lg={6} xl={width('sections')}>
          <Sections
            query={finance.cashflow}
            widget={widgets['finance.cashflow']}
            exportFilters={exportFilters}
            height={height}
          />
        </Col>
      )}
      {hasTrend && (
        <Col xs={12} lg={6} xl={width('trend')}>
          <Trend query={finance.cashflowSeries} height={height} />
        </Col>
      )}
      {hasForecast && (
        <Col xs={12} lg={6} xl={width('forecast')}>
          <CashForecastPanel query={finance.cashForecast} height={height} />
        </Col>
      )}
    </Row>
  )
}

export default CashflowBand
