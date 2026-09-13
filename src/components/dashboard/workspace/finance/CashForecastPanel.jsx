'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import TrendChart from '@/components/dashboard/TrendChart'
import StatTile from '@/components/dashboard/StatTile'
import { fmtAmount, fmtCompact, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import NotConfigured from './NotConfigured'
import { amount } from './financeAnalytics'
import { MONEY_COLORS } from './financeVisuals'
import { cashLink } from './financeLinks'

/**
 * Where the cash is projected to go — the third card in the cash-flow row.
 *
 * ## Why it sits beside the cash flow and not beside the cash position
 *
 * It used to be stacked under the position, and the pairing was tidy on paper
 * (both are "liquidity") and wrong on screen: position plus forecast came to
 * 1,147px against a 623px KPI rail, leaving half a screen of blank column. It
 * also grouped a BALANCE with a PROJECTION and left the two actual cash-flow
 * charts in a row of their own.
 *
 * Beside them it is the same kind of statement as its neighbours — cash over
 * time — and the row reads left to right as period, trend, and what happens
 * next.
 *
 * ## The forecast is read, never generated
 *
 * Generating one is a write. When none exists the card says so and links to the
 * place that makes one, rather than drawing a flat zero line that would read as
 * "no movement expected".
 */
const money = (value) => (value === null ? '—' : fmtCompact(value))

const CashForecastPanel = ({ query, height }) => {
  const { value } = useLastGood(query.data)
  const buckets = value?.buckets || []

  const series = useMemo(() => ([{
    name: 'Projected balance',
    data: buckets.map((row) => amount(row.running_balance)),
    // Dashed throughout: every point on this line is a projection, unlike the
    // profitability chart where only the tail is.
    dashed: true,
    color: MONEY_COLORS.result,
  }]), [buckets])

  const runway = value?.runway_days
  const noRunway = runway === null || runway === undefined

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div style={{ minWidth: 0 }}>
            <div className="fw-semibold text-truncate" style={{ fontSize: '0.9rem' }}>
              Cash forecast
            </div>
            <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
              {value?.available
                ? `Generated ${value.as_of}${value.stale_days ? ` · ${value.stale_days}d old` : ''}`
                : 'Projected balance ahead'}
            </div>
          </div>
          <Link href={cashLink()} className="text-decoration-none flex-shrink-0"
                style={{ fontSize: '0.72rem' }}>
            Generate →
          </Link>
        </div>

        <WidgetBoundary
          bare
          minHeight={height}
          status={query.status}
          error={query.error}
          onRetry={query.refetch}>
          {value?.available === false ? (
            <NotConfigured
              title="No forecast generated yet"
              reason={value.reason}
              href={cashLink()}
              action="Generate one →"
            />
          ) : (
            <>
              <Row className="g-2 mb-2">
                <Col xs={6}>
                  <StatTile
                    compact
                    label="Runs out in"
                    // `null` means the balance never goes negative WITHIN the
                    // horizon, which is not the same as never. The caption
                    // says which, rather than the tile implying safety.
                    value={noRunway ? '—' : `${runway}d`}
                    sub={noRunway
                      ? `Not within the ${value?.horizon || 'forecast'} horizon`
                      : `On ${value.first_negative_date}`}
                    icon="solar:hourglass-broken"
                    variant={noRunway ? 'success' : (runway <= 14 ? 'danger' : 'warning')}
                  />
                </Col>
                <Col xs={6}>
                  <StatTile
                    compact
                    label="Closing"
                    value={money(amount(value?.closing_balance))}
                    sub="End of horizon"
                    icon="solar:chart-square-broken"
                    variant={amount(value?.closing_balance) < 0 ? 'danger' : 'info'}
                  />
                </Col>
              </Row>

              <TrendChart
                title=""
                bare
                type="area"
                categories={buckets.map((row) => row.label)}
                series={series}
                height={height - 120}
                maxXLabels={5}
                valueFormatter={fmtAmount}
                axisFormatter={fmtCompact}
                emptyText="The forecast has no lines."
              />

              <div className="text-muted mt-1" style={{ fontSize: '0.66rem', lineHeight: 1.4 }}>
                A projection, not a measurement. {value?.sources_note}
              </div>
            </>
          )}
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default CashForecastPanel
