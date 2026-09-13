'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import { fmtAmount, fmtCompact, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { amount } from './financeAnalytics'
import { POSITION_COLORS } from './financeVisuals'
import { chartOfAccountsLink } from './financeLinks'

/**
 * Where the money actually sits: the largest asset and liability balances.
 *
 * `finance.summary` already returns `top_assets` and `top_liabilities` -- eight
 * accounts each, ranked, with codes -- and the old tab fetched them and threw
 * them away. This band is most of its value for no extra request.
 *
 * ## A toggle, not two charts
 *
 * Assets and liabilities are the same question asked twice and answered on the
 * same scale, so putting them side by side would halve the width of both to say
 * nothing extra. One chart with a two-way switch keeps the bars readable in a
 * five-of-twelve column, and the switch itself tells the reader the two are
 * comparable.
 *
 * ## `allowNegative`
 *
 * A liability account carrying a net debit is unusual and worth seeing, not
 * worth hiding. The default `RankedBarChart` behaviour drops negatives, which
 * on precisely the account somebody needs to investigate would render an empty
 * chart.
 */

const SIDES = [
  {
    key: 'assets',
    label: 'Assets',
    source: 'top_assets',
    color: POSITION_COLORS.assets,
    type: 'ASSET',
  },
  {
    key: 'liabilities',
    label: 'Liabilities',
    source: 'top_liabilities',
    color: POSITION_COLORS.liabilities,
    type: 'LIABILITY',
  },
]

const LedgerBand = ({ finance, companyId }) => {
  const [side, setSide] = useState('assets')
  const { data, status, error, refetch } = finance.summary
  const { value: summary } = useLastGood(data)

  const height = useChartHeight(280, { narrow: 240, floor: 220 })
  const active = SIDES.find((entry) => entry.key === side) || SIDES[0]

  const rows = useMemo(() => {
    const source = summary?.position?.[active.source] || []
    // No per-bar link: `RankedBarChart` has no click handler, and attaching an
    // `href` the component ignores would leave a chart that looks clickable and
    // is not. The footer link below goes to the same accounts in the explorer,
    // which is the honest version of the same affordance until
    // `finance.drilldown` lands.
    return source.map((row) => ({
      label: row.code ? `${row.code} · ${row.label}` : row.label,
      value: amount(row.value) ?? 0,
    }))
  }, [summary, active.source])

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
              Largest balances
            </div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              Top {rows.length || 8} by balance, as at {summary?.as_of || 'today'}
            </div>
          </div>
          {/* A two-way switch, in the kit's own button-group idiom. */}
          <div className="btn-group btn-group-sm" role="group" aria-label="Balance side">
            {SIDES.map((entry) => (
              <button
                key={entry.key}
                type="button"
                className={`btn btn-sm ${
                  side === entry.key ? 'btn-secondary' : 'btn-outline-secondary'
                }`}
                style={{ fontSize: '0.72rem' }}
                onClick={() => setSide(entry.key)}>
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={height}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage={`No ${active.label.toLowerCase()} with a balance`}
          emptyHint="Nothing has been posted to these accounts, or the chart of accounts is empty.">
          <RankedBarChart
            title=""
            bare
            data={rows}
            color={active.color}
            height={height}
            allowNegative
            valueFormatter={fmtAmount}
            labelFormatter={fmtCompact}
            footer={
              <Link
                href={chartOfAccountsLink(companyId, { accountType: active.type })}
                className="text-decoration-none"
                style={{ fontSize: '0.7rem' }}>
                Open these accounts in the chart of accounts →
              </Link>
            }
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default LedgerBand
