'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import KpiDetailModal from '@/components/dashboard/KpiDetailModal'
import StatTile from '@/components/dashboard/StatTile'
import DeltaBadge from '@/components/dashboard/DeltaBadge'
import { fmtInt, useBreakpoint, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { RUN_PAGE, recordLink } from './payrollLinks'
import {
  amount, compact, money, moneyDelta, percent, rateVariant,
} from './payrollAnalytics'

/**
 * Twelve numbers in three groups, and every one of them goes somewhere.
 *
 * The same rail as `hr/KpiRail`, applied to money. Three named groups — **what
 * this period cost**, **where it went**, **what has actually been paid** — say in
 * a caption what the reader would otherwise have to infer from twelve labels, and
 * that is what lets the tiles be small enough to fit twelve figures in the height
 * the old four took.
 *
 * ## Every tile is a control
 *
 * A tile with a page behind it navigates there. A tile whose figure is DERIVED has
 * no page of its own — "cost per head" and "deductions" are arithmetic, not
 * records — and those open `KpiDetailModal` with the parts the figure is made of,
 * the arithmetic behind it, and links into the pages that can change it. Inert
 * tiles teach a reader that the rail as a whole is decoration.
 *
 * Nothing here fetches. Every modal is built from payloads the page already holds,
 * which is why opening one is instant and costs no request.
 *
 * ## The deltas
 *
 * Against the COMPARISON period, not against a fixed previous month — whichever
 * period the reader chose in the band below. That is deliberate: the comparison is
 * an explicit choice on this page rather than an implicit "last period", and the
 * rail must not disagree with the band the reader set it in.
 *
 * Polarity is set per figure. Gross rising and net pay rising are increases and
 * neither is automatically good; deductions rising is an increase and is not good
 * news for the people being paid. `moneyDelta` takes `higherIsBetter` for exactly
 * this, and a rail that coloured by sign alone would paint half of them wrong.
 *
 * ## Three boundaries, not one
 *
 * The three groups are three queries with three failure modes. A single boundary
 * round the strip meant a slow comparison blanked cost tiles that had already
 * arrived.
 */

/**
 * A tile whose caption leads with the change against the comparison period.
 *
 * The column steps are the readability fix and they are not arbitrary — the same
 * reasoning `hr/KpiRail` documents. A group is a third of the page from `xxl` up,
 * so four tiles in one row inside it are about 115px wide, narrow enough that
 * "DEDUCTIONS" truncates and every caption loses its second word. Two per row
 * inside a narrow group doubles that. Below `xxl` the group is full width and four
 * across is the right density — but only from `lg`: at `md` a full-width group
 * split four ways is as cramped as a third-width group split four ways was.
 */
const Tile = ({ change, sub, icon, ...props }) => {
  // The icon is dropped on the narrowest phones and nowhere else. `StatTile` lays
  // the label and icon out as one flex row, so at two tiles across a 360px screen
  // the label is left about 61px — enough for "NET PAY" and not for "DEDUCTIONS"
  // or "COST PER HEAD", both of which arrived truncated. The label is the half
  // that says what the number IS; the icon duplicates the tile's accent border.
  const bare = useBreakpoint() === 'xs'

  return (
    <Col xs={6} lg={3} xxl={6}>
      <StatTile
        compact
        icon={bare ? undefined : icon}
        {...props}
        sub={change ? (
          <span className="d-flex align-items-center gap-1" style={{ minWidth: 0 }}>
            <DeltaBadge delta={change} against="comparison period" className="flex-shrink-0" />
            <span className="text-truncate">{sub}</span>
          </span>
        ) : sub}
      />
    </Col>
  )
}

const Group = ({ icon, title, hint, children, boundary }) => (
  <Col xs={12} xxl={4}>
    <Card className="h-100 mb-0">
      <CardBody className="p-2">
        <div className="d-flex align-items-center gap-2 px-1 pb-2">
          <IconifyIcon icon={icon} className="text-primary" style={{ width: 15, height: 15 }} />
          <span className="fw-semibold text-uppercase text-body-secondary"
                style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}>
            {title}
          </span>
          {hint && (
            <span className="text-muted text-truncate ms-auto d-none d-sm-inline"
                  style={{ fontSize: '0.64rem' }}>
              {hint}
            </span>
          )}
        </div>
        {boundary ? boundary(<Row className="g-2">{children}</Row>) : <Row className="g-2">{children}</Row>}
      </CardBody>
    </Card>
  </Col>
)

/** A query still holding its last good answer is ready, not loading. */
const settled = (query, held) =>
  query.status === 'loading' && held ? 'ready' : query.status

const CostRail = ({ summary, deductions, comparison, disbursement, filters, payPeriod }) => {
  const { value: summaryData } = useLastGood(summary.data)
  const { value: deductionData } = useLastGood(deductions.data)
  const { value: comparisonData } = useLastGood(comparison.data)
  const { value: disbursementData } = useLastGood(disbursement.data)

  const [detail, setDetail] = useState(null)

  const totals = summaryData?.totals || {}
  const paid = summaryData?.disbursement || {}
  const coverage = summaryData?.coverage || {}
  const period = summaryData?.period
  const families = deductionData?.families || []
  const earnings = deductionData?.earnings || []

  const employees = totals.employees || 0
  const perHead = employees ? amount(totals.gross) / employees : 0

  // Against whichever period the comparison band is set to. `null` throughout when
  // there is no comparison — a dash where a delta belongs invites the reader to
  // conclude nothing changed, when the truth is that nothing was compared.
  const against = comparisonData?.comparison
  const againstTotals = against?.totals
  const changes = useMemo(() => {
    if (!againstTotals) return {}
    const againstPerHead = againstTotals.employees
      ? amount(againstTotals.gross) / againstTotals.employees
      : 0
    return {
      gross: moneyDelta(totals.gross, againstTotals.gross),
      net: moneyDelta(totals.net, againstTotals.net),
      // Deductions rising is not good news for the people being paid, and the
      // badge says so rather than colouring every increase green.
      deductions: moneyDelta(totals.deductions, againstTotals.deductions,
                             { higherIsBetter: false }),
      allowances: moneyDelta(totals.allowances, againstTotals.allowances),
      perHead: moneyDelta(perHead, againstPerHead),
    }
  }, [againstTotals, totals, perHead])

  const periodLabel = period?.name || 'this period'
  const againstLabel = against?.name

  /** The earnings mix, shared by the gross and per-head modals. */
  const earningSegments = useMemo(() => {
    const palette = {
      'Base salary': '#6366f1',
      Allowances: '#22c55e',
      Overtime: '#f59e0b',
      Bonuses: '#a855f7',
    }
    return earnings
      .map((row) => ({
        key: row.label,
        label: row.label,
        value: amount(row.value),
        color: palette[row.label] || '#94a3b8',
      }))
      .filter((segment) => segment.value > 0)
  }, [earnings])

  /** The deduction families, in the order payroll applies them. */
  const familySegments = useMemo(() => {
    const palette = ['#ef4444', '#f97316', '#f59e0b', '#8b5cf6', '#06b6d4', '#64748b']
    return families
      .map((family, index) => ({
        key: family.family,
        label: family.label,
        value: amount(family.total),
        color: palette[index % palette.length],
      }))
      .filter((segment) => segment.value > 0)
  }, [families])

  const familyTotal = (name) =>
    families.find((family) => family.family === name)?.total

  const recovery =
    amount(familyTotal('loan_deductions')) + amount(familyTotal('advance_deductions'))

  return (
    <>
      <Row className="g-2 mb-3">
        <Group
          icon="solar:banknote-2-broken"
          title="What this period cost"
          hint={periodLabel}
          boundary={(children) => (
            <WidgetBoundary
              bare
              minHeight={92}
              status={settled(summary, summaryData)}
              error={summary.error}
              onRetry={summary.refetch}>
              {children}
            </WidgetBoundary>
          )}>
          <Tile
            label="Gross cost"
            value={totals.gross === undefined ? '—' : compact(totals.gross)}
            sub={`${fmtInt(employees)} on payroll`}
            icon="solar:banknote-2-broken"
            variant="primary"
            change={changes.gross}
            onClick={() => setDetail({
              label: 'Gross payroll cost', icon: 'solar:banknote-2-broken', variant: 'primary',
              caption: periodLabel,
              value: money(totals.gross),
              delta: changes.gross,
              stats: [
                { label: 'Base salary', value: money(
                  earnings.find((row) => row.label === 'Base salary')?.value) },
                { label: 'Allowances', value: money(totals.allowances) },
                { label: 'Overtime', value: money(totals.overtime) },
                { label: 'Bonuses', value: money(totals.bonuses) },
              ],
              segments: earningSegments,
              segmentsTitle: 'What makes up the gross',
              segmentsTotalLabel: 'Gross',
              segmentsFormatter: money,
              method: 'Summed from the payroll records you may see, not from the run\'s '
                + 'cached totals — so a location or department filter narrows this '
                + 'figure. Cancelled runs are excluded.',
              actions: [
                { label: 'Payroll records', href: recordLink({ payPeriod, company: filters?.company }), icon: 'solar:clipboard-list-broken' },
                { label: 'Payroll runs', href: RUN_PAGE, icon: 'solar:play-circle-broken' },
              ],
            })}
          />
          <Tile
            label="Net pay"
            value={totals.net === undefined ? '—' : compact(totals.net)}
            sub="What leaves the account"
            icon="solar:hand-money-broken"
            variant="success"
            change={changes.net}
            onClick={() => setDetail({
              label: 'Net pay', icon: 'solar:hand-money-broken', variant: 'success',
              caption: periodLabel,
              value: money(totals.net),
              delta: changes.net,
              stats: [
                { label: 'Gross', value: money(totals.gross) },
                { label: 'Deductions', value: money(totals.deductions) },
                { label: 'Net', value: money(totals.net) },
                { label: 'People', value: fmtInt(employees) },
              ],
              segments: [
                { key: 'net', label: 'Net pay', value: amount(totals.net), color: '#22c55e' },
                { key: 'deducted', label: 'Deducted', value: amount(totals.deductions), color: '#ef4444' },
              ],
              segmentsTitle: 'Gross, split',
              segmentsTotalLabel: 'Gross',
              segmentsFormatter: money,
              method: 'Gross less total deductions, per record, summed. The record\'s own '
                + 'cached total is used, which — unlike the per-family figures — '
                + 'includes attendance deductions.',
              actions: [
                { label: 'Payroll records', href: recordLink({ payPeriod, company: filters?.company }), icon: 'solar:clipboard-list-broken' },
              ],
            })}
          />
          <Tile
            label="Cost per head"
            value={employees ? compact(perHead) : '—'}
            sub="Average gross"
            icon="solar:user-hand-up-broken"
            variant="info"
            change={changes.perHead}
            onClick={() => setDetail({
              label: 'Cost per head', icon: 'solar:user-hand-up-broken', variant: 'info',
              caption: periodLabel,
              value: employees ? money(perHead) : '—',
              delta: changes.perHead,
              stats: [
                { label: 'Gross', value: money(totals.gross) },
                { label: 'People paid', value: fmtInt(employees) },
                { label: 'Net per head', value: employees ? money(amount(totals.net) / employees) : '—' },
                { label: 'Deducted per head', value: employees ? money(amount(totals.deductions) / employees) : '—' },
              ],
              segments: earningSegments,
              segmentsTitle: 'What makes up the gross',
              segmentsTotalLabel: 'Gross',
              segmentsFormatter: money,
              method: 'Total gross over the number of records in the period — not the mean '
                + 'of everybody\'s salary, which would let a part-month joiner weigh as '
                + 'much as somebody paid for all of it. A period with joiners or '
                + 'leavers in it will read lower than the salaries actually on file.',
              actions: [
                { label: 'Salary structures', href: '/salary/salary-structures', icon: 'solar:document-text-broken' },
              ],
            })}
          />
          <Tile
            label="Not on payroll"
            value={coverage.missing ?? '—'}
            sub={coverage.expected ? `of ${fmtInt(coverage.expected)} employed` : 'No record this period'}
            icon="solar:user-cross-broken"
            variant={coverage.missing ? 'danger' : 'secondary'}
            onClick={() => setDetail({
              label: 'Employees with no payroll record',
              icon: 'solar:user-cross-broken',
              variant: coverage.missing ? 'danger' : 'secondary',
              caption: coverage.as_of ? `As at ${coverage.as_of}` : periodLabel,
              value: fmtInt(coverage.missing || 0),
              stats: [
                { label: 'Expected', value: fmtInt(coverage.expected || 0),
                  hint: 'In scope and employed by the end of this period' },
                { label: 'With a record', value: fmtInt(coverage.with_record || 0) },
                { label: 'Missing', value: fmtInt(coverage.missing || 0) },
              ],
              people: (coverage.sample || []).map((row) => ({
                employee_id: row.employee_id, name: row.name, department: row.department,
              })),
              peopleLabel: 'Nobody has paid',
              capped: Math.max((coverage.missing || 0) - (coverage.sample || []).length, 0),
              warning: coverage.missing
                ? 'A payroll that ran for everybody else looks finished from every '
                  + 'other angle on this page. This is the only figure that shows it '
                  + 'did not.'
                : null,
              method: coverage.basis,
              actions: [
                { label: 'Payroll runs', href: RUN_PAGE, icon: 'solar:play-circle-broken' },
                { label: 'Employee list', href: '/employees/employee-list', icon: 'solar:users-group-rounded-broken' },
              ],
            })}
          />
        </Group>

        <Group
          icon="solar:sort-vertical-broken"
          title="Where it went"
          hint={totals.gross
            ? `${((amount(totals.deductions) / amount(totals.gross)) * 100).toFixed(0)}% deducted`
            : ''}
          boundary={(children) => (
            <WidgetBoundary
              bare
              minHeight={92}
              status={settled(deductions, deductionData)}
              error={deductions.error}
              onRetry={deductions.refetch}>
              {children}
            </WidgetBoundary>
          )}>
          <Tile
            label="Deductions"
            value={totals.deductions === undefined ? '—' : compact(totals.deductions)}
            sub={totals.gross
              ? `${((amount(totals.deductions) / amount(totals.gross)) * 100).toFixed(1)}% of gross`
              : 'Off the gross'}
            icon="solar:minus-circle-broken"
            variant="warning"
            change={changes.deductions}
            onClick={() => setDetail({
              label: 'Total deductions', icon: 'solar:minus-circle-broken', variant: 'warning',
              caption: periodLabel,
              value: money(totals.deductions),
              delta: changes.deductions,
              stats: families.slice(0, 4).map((family) => ({
                label: family.label, value: money(family.total),
              })),
              segments: familySegments,
              segmentsTitle: 'By family, in the order payroll applies them',
              segmentsTotalLabel: 'Deducted',
              segmentsFormatter: money,
              method: deductionData?.ordering_note
                || 'Families are listed in the order payroll applies them.',
              actions: [
                { label: 'Payroll records', href: recordLink({ payPeriod, company: filters?.company }), icon: 'solar:clipboard-list-broken' },
              ],
            })}
          />
          <Tile
            label="Tax"
            value={familyTotal('tax_deductions') === undefined
              ? '—' : compact(familyTotal('tax_deductions'))}
            sub={totals.gross && familyTotal('tax_deductions')
              ? `${((amount(familyTotal('tax_deductions')) / amount(totals.gross)) * 100).toFixed(1)}% effective`
              : 'Withheld'}
            icon="solar:bill-list-broken"
            variant="danger"
            href="/payroll/tax-management"
          />
          <Tile
            label="Recovery"
            value={families.length ? compact(recovery) : '—'}
            sub="Loans and advances"
            icon="solar:card-recive-broken"
            variant="purple"
            onClick={() => setDetail({
              label: 'Loan and advance recovery', icon: 'solar:card-recive-broken',
              variant: 'purple',
              caption: periodLabel,
              value: money(recovery),
              stats: [
                { label: 'Loan recovery', value: money(familyTotal('loan_deductions')) },
                { label: 'Advance recovery', value: money(familyTotal('advance_deductions')) },
                { label: 'Arrears recovered', value: money(familyTotal('outstanding_deductions')) },
                { label: 'Share of deductions', value: amount(totals.deductions)
                  ? `${((recovery / amount(totals.deductions)) * 100).toFixed(1)}%` : '—' },
              ],
              method: 'Money the company took back out of net pay rather than a cost it '
                + 'incurred. It reduces what each person takes home without reducing '
                + 'what the period cost, which is why it is reported separately from '
                + 'tax and attendance.',
              actions: [
                { label: 'Payroll records', href: recordLink({ payPeriod, company: filters?.company }), icon: 'solar:clipboard-list-broken' },
              ],
            })}
          />
          <Tile
            label="Allowances"
            value={totals.allowances === undefined ? '—' : compact(totals.allowances)}
            sub={`${compact(totals.overtime)} overtime`}
            icon="solar:add-circle-broken"
            variant="success"
            change={changes.allowances}
            onClick={() => setDetail({
              label: 'Allowances, overtime and bonuses', icon: 'solar:add-circle-broken',
              variant: 'success',
              caption: periodLabel,
              value: money(totals.allowances),
              delta: changes.allowances,
              stats: [
                { label: 'Allowances', value: money(totals.allowances) },
                { label: 'Overtime', value: money(totals.overtime) },
                { label: 'Bonuses', value: money(totals.bonuses) },
                { label: 'Base salary', value: money(
                  earnings.find((row) => row.label === 'Base salary')?.value) },
              ],
              segments: earningSegments,
              segmentsTitle: 'What makes up the gross',
              segmentsTotalLabel: 'Gross',
              segmentsFormatter: money,
              method: 'Every earning component is a `{description: amount}` blob on the '
                + 'record, summed per description. These are additions to the gross, '
                + 'so they raise the cost rather than reducing the take-home.',
            })}
          />
        </Group>

        <Group
          icon="solar:check-circle-broken"
          title="What has been paid"
          hint={period?.payment_date ? `due ${period.payment_date}` : ''}
          boundary={(children) => (
            <WidgetBoundary
              bare
              minHeight={92}
              status={settled(summary, summaryData)}
              error={summary.error}
              onRetry={summary.refetch}>
              {children}
            </WidgetBoundary>
          )}>
          <Tile
            label="Disbursed"
            value={percent(paid.rate)}
            sub={`${fmtInt(paid.paid_count || 0)} of ${fmtInt(employees)} paid`}
            icon="solar:check-circle-broken"
            variant={rateVariant(paid.rate)}
            onClick={() => setDetail({
              label: 'Disbursement', icon: 'solar:check-circle-broken',
              variant: rateVariant(paid.rate),
              caption: periodLabel,
              value: percent(paid.rate),
              stats: [
                { label: 'Paid', value: money(paid.paid_amount) },
                { label: 'Outstanding', value: money(paid.unpaid_amount) },
                { label: 'People paid', value: fmtInt(paid.paid_count || 0) },
                { label: 'Still owed', value: fmtInt(paid.unpaid_count || 0) },
              ],
              segments: [
                { key: 'paid', label: 'Paid', value: amount(paid.paid_amount), color: '#22c55e' },
                { key: 'unpaid', label: 'Not paid', value: amount(paid.unpaid_amount), color: '#ef4444' },
              ],
              segmentsTitle: 'Net pay, moved and not moved',
              segmentsTotalLabel: 'Net pay',
              segmentsFormatter: money,
              method: 'By AMOUNT, not by headcount: paid net over total net. Ten small '
                + 'salaries outstanding and one large one are different problems, and '
                + 'a rate counted by people would report them as the same one.',
              // The run-by-run queue and the disburse link are in the band below,
              // and only for a reader who holds `mark-as-pay`. This modal names
              // it rather than linking, because the link would 404 into an
              // Access Denied for everybody else.
              actions: disbursementData ? [
                { label: 'Payroll runs', href: RUN_PAGE, icon: 'solar:play-circle-broken' },
              ] : [],
            })}
          />
          <Tile
            label="Outstanding"
            value={paid.unpaid_amount === undefined ? '—' : compact(paid.unpaid_amount)}
            sub={`${fmtInt(paid.unpaid_count || 0)} unpaid`}
            icon="solar:hourglass-broken"
            variant={paid.unpaid_count ? 'warning' : 'secondary'}
            onClick={() => setDetail({
              label: 'Not yet disbursed', icon: 'solar:hourglass-broken',
              variant: paid.unpaid_count ? 'warning' : 'secondary',
              caption: period?.payment_date
                ? `Payment date ${period.payment_date}` : periodLabel,
              value: money(paid.unpaid_amount),
              stats: [
                { label: 'Salaries owed', value: fmtInt(paid.unpaid_count || 0) },
                { label: 'Amount', value: money(paid.unpaid_amount) },
                { label: 'Already paid', value: money(paid.paid_amount) },
              ],
              people: (disbursementData?.unpaid_people?.rows || []).map((row) => ({
                employee_id: row.employee_id,
                name: row.name,
                department: row.department,
              })),
              peopleLabel: 'Still to be paid',
              capped: disbursementData?.unpaid_people?.truncated || 0,
              method: 'A record is outstanding until it is marked paid. Whether it is '
                + 'LATE depends on the period\'s payment date, which the exceptions '
                + 'panel checks separately.',
            })}
          />
          <Tile
            label="Runs"
            value={summaryData?.runs?.total ?? '—'}
            sub={(summaryData?.runs?.by_status || [])
              .slice(0, 2)
              .map((row) => `${row.count} ${row.label.toLowerCase()}`)
              .join(', ') || 'In this period'}
            icon="solar:play-circle-broken"
            variant="info"
            href={RUN_PAGE}
          />
          <Tile
            label={disbursementData ? 'Awaiting you' : 'Payment date'}
            value={disbursementData
              ? (disbursementData.totals?.runs_awaiting ?? '—')
              : (period?.payment_date || '—')}
            sub={disbursementData
              ? 'Runs with money still to move'
              : 'When this period is due'}
            icon={disbursementData ? 'solar:hand-stars-broken' : 'solar:calendar-mark-broken'}
            variant={disbursementData?.totals?.runs_awaiting ? 'primary' : 'secondary'}
            // Only a reader holding `mark-as-pay` has the disbursement payload, and
            // only they get a link to the page that disburses. For everybody else
            // this tile reports the payment date instead of offering a control
            // they would hit an Access Denied screen on.
            href={disbursementData ? RUN_PAGE : undefined}
          />
        </Group>
      </Row>

      <KpiDetailModal spec={detail} onHide={() => setDetail(null)} />
    </>
  )
}

export default CostRail
