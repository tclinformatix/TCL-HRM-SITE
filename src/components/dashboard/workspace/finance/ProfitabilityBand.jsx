'use client'

import { useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TrendChart from '@/components/dashboard/TrendChart'
import GaugeCard from '@/components/dashboard/GaugeCard'
import { fmtAmount, fmtCompact, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount, marginPct, seriesOf, withForecast } from './financeAnalytics'
import { MONEY_COLORS } from './financeVisuals'

/**
 * Income against expenditure over the period, where it is heading, and the
 * margin it leaves.
 *
 * ## The chart carries three series, not two
 *
 * Income and expenditure are the measurement. The third is the CUMULATIVE
 * result on its own right-hand axis -- the line that answers "are we ahead or
 * behind for the period so far", which neither of the other two can. Without
 * the second axis it flattens both of them against a scale several times too
 * tall; `TrendChart` supports `opposite` for exactly this.
 *
 * ## The forecast tail is dashed, and often absent
 *
 * `withForecast` returns no projection when the least-squares fit is too poor
 * (r² below 0.3) or there are fewer than four buckets, and this band draws
 * nothing extra in that case rather than a flat line to the right edge. When it
 * does draw one it is dashed, in grey, labelled "projected", and the method is
 * in the footer. A projection that looks like a measurement is the one mistake
 * this whole layer exists to avoid.
 *
 * ## The gauge shows gross when a gross margin exists, and says when it does not
 *
 * A gross margin needs a cost-of-sales subtotal, and `Account.account_type` is
 * `EXPENDITURE` for both a bag of cement and the auditor's fee. `finance.margins`
 * looks for an expense root NAMED as cost of sales, reports which one it used,
 * and returns `gross_available: false` with a reason when there is none. The
 * dial follows: gross when it exists (with net in the footer), net when it does
 * not (with the reason in the footer). What it never does is show a "gross"
 * margin equal to the net one, which would invent a distinction the chart of
 * accounts does not draw.
 */
const ProfitabilityBand = ({ finance, widget, exportFilters }) => {
  const { data, status, error, refetch } = finance.series
  const { value: series } = useLastGood(data)
  const { value: summary } = useLastGood(finance.summary.data)
  const { value: margins } = useLastGood(finance.margins.data)

  const height = useChartHeight(300, { narrow: 240, floor: 220 })
  const buckets = series?.buckets || []

  const chart = useMemo(() => {
    if (!buckets.length) return null

    const labels = buckets.map((row) => row.label || row.bucket)
    const income = seriesOf(buckets, 'income')
    const expenditure = seriesOf(buckets, 'expenditure')
    const cumulative = seriesOf(buckets, 'cumulative_result')

    // Projected from the RESULT, not from income alone: a period where both
    // sides grow together is not improving, and a forecast of the top line
    // would say it was. Floor omitted deliberately -- a result can be negative,
    // unlike a headcount.
    const projection = withForecast(seriesOf(buckets, 'result'), labels, 2)

    return {
      categories: projection.projection ? projection.categories : labels,
      projection: projection.projection,
      series: [
        {
          name: 'Income',
          type: 'column',
          data: [...income, ...(projection.projection ? [null, null] : [])],
          color: MONEY_COLORS.income,
        },
        {
          name: 'Expenditure',
          type: 'column',
          data: [...expenditure, ...(projection.projection ? [null, null] : [])],
          color: MONEY_COLORS.expenditure,
        },
        {
          name: 'Cumulative result',
          type: 'line',
          opposite: true,
          data: [...cumulative, ...(projection.projection ? [null, null] : [])],
          color: MONEY_COLORS.cumulative,
        },
        ...(projection.projection ? [{
          name: 'Projected result',
          type: 'line',
          opposite: true,
          dashed: true,
          data: projection.projected,
          color: MONEY_COLORS.forecast,
        }] : []),
      ],
    }
  }, [buckets])

  // `finance.margins` when the caller has it, `finance.summary` otherwise. Both
  // compute the same net margin from the same posted lines over the same
  // window; the difference is that only the first can also say whether a gross
  // margin exists, and a caller whose manifest omits it must still get a dial
  // rather than an empty frame.
  const hasMargins = Boolean(margins)
  const netMargin = hasMargins
    ? (typeof margins.net_margin === 'number' ? margins.net_margin : null)
    : marginPct(
      amount(summary?.performance?.result), amount(summary?.performance?.income),
    )
  const grossAvailable = Boolean(margins?.gross_available)
  const grossMargin = typeof margins?.gross_margin === 'number'
    ? margins.gross_margin
    : null
  const marginStatus = hasMargins ? finance.margins : finance.summary

  return (
    <Row className="g-3 mb-3">
      <Col xs={12} xl={8}>
        <Card className="h-100">
          <CardBody>
            <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
              <div>
                <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
                  Income and expenditure
                </div>
                <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                  {series?.window?.label
                    ? `${series.window.label}, by ${series.granularity || 'period'}`
                    : 'Bars are the period; the line is the running result.'}
                </div>
              </div>
              <WidgetExports widget={widget} filters={exportFilters} />
            </div>

            <WidgetBoundary
              bare
              minHeight={height}
              status={status}
              error={error}
              onRetry={refetch}
              isEmpty={status === 'ready' && !buckets.length}
              emptyMessage="No postings in this period"
              emptyHint="Widen the period, or check the unposted vouchers below.">
              {chart && (
                <TrendChart
                  title=""
                  categories={chart.categories}
                  series={chart.series}
                  height={height}
                  maxXLabels={8}
                  valueFormatter={fmtAmount}
                  axisFormatter={fmtCompact}
                  secondaryFormatter={fmtCompact}
                  secondaryTitle="Cumulative"
                  footer={chart.projection && (
                    <div className="d-flex align-items-start gap-2 text-muted"
                         style={{ fontSize: '0.68rem', lineHeight: 1.4 }}>
                      <IconifyIcon icon="solar:info-circle-broken"
                                   className="flex-shrink-0 mt-1"
                                   style={{ width: 12, height: 12 }} />
                      <span>
                        The dashed tail is a projection, not a measurement.{' '}
                        {chart.projection.method}
                      </span>
                    </div>
                  )}
                />
              )}
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>

      <Col xs={12} xl={4}>
        <WidgetBoundary
          status={marginStatus.status}
          error={marginStatus.error}
          onRetry={marginStatus.refetch}
          minHeight={height}>
          <GaugeCard
            label={grossAvailable ? 'Gross margin' : 'Net margin'}
            // `null`, not 0, when there is no income to measure against -- a
            // dial pinned at zero says the company kept none of what it earned,
            // which is a different and untrue claim.
            //
            // The DIAL shows gross when the chart of accounts can support one,
            // because that is the margin a reader can act on -- net is the same
            // number the KPI rail already carries, and two dials showing figures
            // three points apart teaches nothing. Net stays in the footer.
            value={grossAvailable ? grossMargin : netMargin}
            display={(grossAvailable ? grossMargin : netMargin) === null
              ? '—'
              : `${(grossAvailable ? grossMargin : netMargin).toFixed(1)}%`}
            caption={netMargin === null
              ? 'No income posted in this period, so there is no margin to measure.'
              : (grossAvailable
                ? 'Income less direct cost, as a share of income.'
                : 'Result as a share of income, over the selected period.')}
            height={height}
            thresholds={[
              { min: -100, color: MONEY_COLORS.expenditure },
              { min: 0, color: '#f59e0b' },
              { min: 10, color: MONEY_COLORS.income },
            ]}
            footer={
              <div className="text-muted text-center" style={{ fontSize: '0.68rem' }}>
                {grossAvailable
                  ? (
                    <>
                      Net {netMargin === null ? '—' : `${netMargin.toFixed(1)}%`} after
                      overheads. {margins?.gross_basis}
                    </>
                  )
                  : (margins?.gross_reason
                    || 'Gross margin needs a cost-of-sales subtotal, which this chart '
                       + 'of accounts does not yet identify.')}
              </div>
            }
          />
        </WidgetBoundary>
      </Col>
    </Row>
  )
}

export default ProfitabilityBand
