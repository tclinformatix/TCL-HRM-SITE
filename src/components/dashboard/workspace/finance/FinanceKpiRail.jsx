'use client'

import { useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatTile from '@/components/dashboard/StatTile'
import DeltaBadge from '@/components/dashboard/DeltaBadge'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import { delta } from '@/components/dashboard/comparison'
import { amount, marginPct } from './financeAnalytics'
import { moneyTone } from './financeVisuals'
import {
  chartOfAccountsLink, configLink, paymentsLink, reportsLink, vouchersLink,
} from './financeLinks'

/**
 * The page in fourteen numbers, each of them a link.
 *
 * ## Grouped, not listed
 *
 * Four groups in the order a finance reader asks them: **position** (what the
 * company is worth, as at today), **performance** (what it did over the
 * period), **working capital** (what is owed, in both directions), **work**
 * (what is not in the figures yet). Fourteen tiles in a flat row is a wall;
 * labelled groups of four are a structure somebody can scan. The HR rail does
 * the same with twelve.
 *
 * Working capital renders only when its payloads exist -- a caller whose
 * manifest omits `finance.ap_ageing` gets three groups rather than a row of em
 * dashes, which is what teaches a reader to stop looking at a rail.
 *
 * ## Deltas only where a comparison is honest
 *
 * Position tiles get NO delta. They are as-at figures, and "assets up 4% on the
 * previous period" compares today's balance against a balance on a date the
 * reader never chose -- `finance.summary` for the previous window returns the
 * position as at THAT window's end, which is a different question from the one
 * the tile is answering. Performance tiles get deltas, because a period figure
 * against the preceding period of equal length is exactly what `previous_range`
 * was built for.
 *
 * ## Margins can be `null`
 *
 * `marginPct` refuses a zero or negative denominator, and the tile renders an
 * em dash with a caption saying why. A company that booked no income has no
 * margin; showing "0%" asserts it has a bad one.
 */

const money = (value) => (value === null ? '—' : fmtCompact(value))
const percent = (value) => (value === null ? '—' : `${value.toFixed(1)}%`)

const Group = ({ label, hint, children }) => (
  <div className="mb-2">
    <div className="d-flex align-items-baseline gap-2 mb-1 px-1" style={{ minWidth: 0 }}>
      <span className="text-muted text-uppercase fw-semibold flex-shrink-0"
            style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
        {label}
      </span>
      {/* The hint is the first thing to go when the column narrows: it explains
          the group, and a group of four labelled tiles is legible without it. */}
      <span className="text-muted d-none d-xxl-inline text-truncate"
            style={{ fontSize: '0.64rem' }}>
        {hint}
      </span>
    </div>
    <Row className="g-2">{children}</Row>
  </div>
)

/**
 * A tile whose delta rides inside its caption.
 *
 * The same arrangement `hr/KpiRail` uses, and for a reason worth stating: a
 * badge rendered as a SIBLING below the tile escapes the tile's own `h-100`
 * box and overlaps the row beneath it, which is exactly what the first version
 * of this rail did. Putting it in `sub` keeps it inside the card, and the
 * caption truncates rather than the badge wrapping.
 */
const Tile = ({ change, sub, ...tile }) => (
  // The rail sits in seven of twelve columns from `xl` up, so the tile grid has
  // to fold twice, not once: four across while the rail is full width (up to
  // `lg`), two across once it is squeezed beside the liquidity column at `xl`,
  // and four again at `xxl` where seven columns is 850px of real estate.
  <Col xs={6} sm={4} lg={3} xl={6} xxl={3}>
    <StatTile
      compact
      {...tile}
      sub={change ? (
        <span className="d-flex align-items-center gap-1" style={{ minWidth: 0 }}>
          <DeltaBadge delta={change} className="flex-shrink-0" />
          <span className="text-truncate">{sub}</span>
        </span>
      ) : sub}
    />
  </Col>
)

const FinanceKpiRail = ({ finance, comparison, companyId }) => {
  const { value: summary } = useLastGood(finance.summary.data)
  const { value: alerts } = useLastGood(finance.alerts.data)
  const { value: margins } = useLastGood(finance.margins.data)
  const { value: apAgeing } = useLastGood(finance.apAgeing.data)

  const position = summary?.position || {}
  const performance = summary?.performance || {}
  const receivables = summary?.receivables || {}
  const previous = comparison?.summary?.performance || {}

  const figures = useMemo(() => {
    const income = amount(performance.income)
    const expenditure = amount(performance.expenditure)
    const result = amount(performance.result)
    return {
      assets: amount(position.assets),
      liabilities: amount(position.liabilities),
      equity: amount(position.equity),
      retained: amount(position.retained_result),
      income,
      expenditure,
      result,
      // Net margin only. A GROSS margin needs a cost-of-sales subtotal, and
      // this chart of accounts has no reliable COGS root -- `finance.margins`
      // in a later phase identifies one and says when it cannot. Showing a
      // gross margin equal to the net one would invent a distinction.
      netMargin: marginPct(result, income),
      receivables: receivables.available ? amount(receivables.balance) : null,
    }
  }, [position, performance, receivables])

  const deltas = useMemo(() => ({
    income: delta(figures.income, amount(previous.income),
                  { unit: 'money', format: fmtCompact }),
    expenditure: delta(figures.expenditure, amount(previous.expenditure),
                       { unit: 'money', format: fmtCompact, higherIsBetter: false }),
    result: delta(figures.result, amount(previous.result),
                  { unit: 'money', format: fmtCompact }),
    netMargin: delta(figures.netMargin, marginPct(previous.result, previous.income),
                     { unit: 'point' }),
  }), [figures, previous])

  // The backlog is one of eleven alert groups now, not a widget of its own.
  // Read from the group rather than from `alerts.total`, which counts every
  // finding on the page and would put "146" under a label saying "vouchers".
  const unposted = (alerts?.groups || [])
    .find((group) => group.key === 'voucher_backlog')?.count

  // `group_count`, not `total`. `total` sums the ITEMS behind every finding --
  // 146 unposted vouchers plus 19 numbering gaps plus seven reversals -- and
  // rendering 192 under a label saying "findings" reads as 192 separate things
  // to go and fix. The item count belongs in the caption.
  const findings = alerts?.group_count
  const findingItems = alerts?.total
  const payables = amount(apAgeing?.ap?.total)
  const overdue = amount(apAgeing?.ap?.overdue_90)

  return (
    // `h-100` with `justify-content-between` on the body, so the rail fills the
    // row's height by spreading its four groups rather than by growing a slab
    // of empty card underneath them. It matters because the cash column beside
    // it is a hundred-odd pixels taller and the two card bottoms would
    // otherwise not line up.
    <Card className="h-100 mb-0">
      <CardBody className="p-2 p-sm-3 d-flex flex-column justify-content-between">
        <Group label="Position" hint="as at today, from posted entries">
          <Tile
            label="Assets"
            value={money(figures.assets)}
            sub="Total, as at date"
            icon="solar:safe-square-broken"
            variant="primary"
            href={chartOfAccountsLink(companyId, { accountType: 'ASSET' })}
          />
          <Tile
            label="Liabilities"
            value={money(figures.liabilities)}
            // A negative here is a net DEBIT on the liability accounts, which
            // is unusual enough that a bare minus sign reads as a bug. It is
            // not: the identity still holds. Saying what it means turns a
            // confusing number into a lead worth following, without asserting
            // a cause this tile cannot know.
            sub={figures.liabilities !== null && figures.liabilities < 0
              ? 'Net debit balance — unusual'
              : 'Excluding equity'}
            icon="solar:card-transfer-broken"
            variant={figures.liabilities !== null && figures.liabilities < 0 ? 'danger' : 'warning'}
            href={chartOfAccountsLink(companyId, { accountType: 'LIABILITY' })}
          />
          <Tile
            label="Equity"
            value={money(figures.equity)}
            sub="Contributed capital"
            icon="solar:crown-broken"
            variant="info"
            href={chartOfAccountsLink(companyId, { accountType: 'EQUITY' })}
          />
          {/* Its own tile rather than a subtitle on Equity. On a live ledger
              this is the term that makes the balance sheet balance, and it was
              the term whose absence reported a two-billion discrepancy -- too
              load-bearing to render as small print. */}
          {/* Labels on this rail are kept short on purpose: at two tiles across
              on a phone a tile has about 150px, and `StatTile` truncates rather
              than wraps, so "Unposted vouchers" became "UNPOSTED …". Every
              shortened label here is still the accurate name for the figure —
              the caption underneath carries the qualification. */}
          <Tile
            label="Retained"
            value={money(figures.retained)}
            sub="Result not closed to equity"
            icon="solar:archive-up-broken"
            variant={moneyTone(figures.retained)}
            href={reportsLink(companyId)}
          />
        </Group>

        <Group label="Performance" hint="over the selected period, against the period before">
          <Tile
            label="Income"
            value={money(figures.income)}
            sub="Posted to income accounts"
            icon="solar:download-minimalistic-broken"
            variant="success"
            href={reportsLink(companyId)}
            change={deltas.income}
          />
          <Tile
            label="Expenditure"
            value={money(figures.expenditure)}
            sub="Posted to expenditure accounts"
            icon="solar:upload-minimalistic-broken"
            variant="danger"
            href={reportsLink(companyId)}
            change={deltas.expenditure}
          />
          <Tile
            label="Result"
            value={money(figures.result)}
            sub="Income less expenditure"
            icon="solar:graph-up-broken"
            variant={moneyTone(figures.result)}
            href={reportsLink(companyId)}
            change={deltas.result}
          />
          <Tile
            label="Net margin"
            value={percent(figures.netMargin)}
            // The gross margin rides here rather than taking a tile of its own,
            // because it exists only on a chart of accounts that names a
            // cost-of-sales root -- a tile that is an em dash on most companies
            // is a tile that teaches readers to ignore it.
            sub={figures.netMargin === null
              ? 'No income to measure against'
              : (margins?.gross_available && typeof margins.gross_margin === 'number'
                ? `${margins.gross_margin.toFixed(1)}% gross`
                : 'Result as a share of income')}
            icon="solar:pie-chart-2-broken"
            variant={figures.netMargin === null ? 'secondary' : moneyTone(figures.netMargin)}
            href={reportsLink(companyId)}
            change={deltas.netMargin}
          />
        </Group>

        {(receivables.available !== undefined || apAgeing) && (
          <Group label="Working capital" hint="what is owed, in both directions">
            <Tile
              label="Receivables"
              value={money(figures.receivables)}
              sub={receivables.available === false
                ? 'No control account configured'
                : 'AR control balance'}
              icon="solar:hand-money-broken"
              variant={receivables.available === false ? 'secondary' : 'success'}
              href={receivables.available === false
                ? configLink(companyId)
                : reportsLink(companyId)}
            />
            <Tile
              label="Payables"
              value={money(payables)}
              sub="Invoiced and unpaid"
              icon="solar:bill-list-broken"
              variant={payables > 0 ? 'warning' : 'success'}
              href={paymentsLink()}
            />
            <Tile
              label="90+ days"
              value={money(overdue)}
              // The caveat travels with the number everywhere it appears: this
              // is aged from the invoice date, so it is not the same thing as
              // "overdue", and calling it that would be the easy lie.
              sub="By invoice date, not due date"
              icon="solar:clock-circle-broken"
              variant={overdue > 0 ? 'danger' : 'success'}
              href={paymentsLink()}
            />
            <Tile
              label="GR-IR"
              value={money(amount(apAgeing?.gr_ir?.total))}
              sub="Received, not yet billed"
              icon="solar:box-broken"
              variant={amount(apAgeing?.gr_ir?.total) > 0 ? 'warning' : 'success'}
              href={reportsLink(companyId)}
            />
          </Group>
        )}

        <Group label="Work" hint="not in any figure above">
          <Tile
            label="Unposted"
            value={typeof unposted === 'number' ? fmtInt(unposted) : '—'}
            sub="Vouchers moving no balance"
            icon="solar:document-add-broken"
            variant={unposted > 0 ? 'warning' : 'success'}
            href={vouchersLink()}
          />
          <Tile
            label="Findings"
            value={typeof findings === 'number' ? fmtInt(findings) : '—'}
            sub={typeof findingItems === 'number' && findingItems > 0
              ? `${fmtInt(findingItems)} items, 11 checks`
              : '11 checks, nothing found'}
            icon="solar:shield-warning-broken"
            variant={findings > 0 ? 'warning' : 'success'}
            href={reportsLink(companyId)}
          />
        </Group>

        {/* The identity check. Reassurance when it holds, headline when it does
            not -- moved here from the old position card so the rail carries the
            one caveat that qualifies every tile above it. */}
        {position.balances !== undefined && (
          <div
            className={`d-flex gap-2 mt-1 p-2 rounded-3 border ${
              position.balances
                ? 'border-success-subtle bg-success-subtle'
                : 'border-danger-subtle bg-danger-subtle'
            }`}
            style={{ fontSize: '0.74rem', lineHeight: 1.5 }}>
            <IconifyIcon
              icon={position.balances
                ? 'solar:check-circle-broken'
                : 'solar:danger-triangle-broken'}
              className={`text-${position.balances ? 'success' : 'danger'}-emphasis fs-18 flex-shrink-0`}
            />
            <div>
              <span className="fw-semibold">
                {position.balances
                  ? 'The ledger balances. '
                  : `The ledger is out by ${money(amount(position.difference))}. `}
              </span>
              <span className="text-body-secondary">{position.identity}</span>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default FinanceKpiRail
