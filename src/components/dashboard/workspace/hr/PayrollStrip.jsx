'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import RateBar from '@/components/dashboard/RateBar'
import StatTile from '@/components/dashboard/StatTile'
import { moneyFormatter, useBreakpoint, useLastGood } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { PAYROLL_RUNS_PAGE } from './hrLinks'

/**
 * What the workforce costs — shown only to somebody who may already see payroll.
 *
 * ## How the permission is decided, and why not with a permission call
 *
 * The manifest returns a `payroll` tab exactly when the caller holds
 * `payroll-reports:view` OR `payroll-run-management:view`. So the presence of
 * that tab in the tabs array IS the answer, already computed by the server from
 * the same rule the endpoint enforces. Asking `usePermissions` here would be a
 * second check against the same grant that could drift from the first, and a
 * strip that renders on a grant the endpoint then refuses is a 403 in a card.
 *
 * The exports keep their own gate, unchanged: each one is a `report_engine`
 * report enforcing its own `payroll-reports × export` permission, and the
 * manifest omits any the caller may not run — so the menu item never appears for
 * somebody who would be refused.
 *
 * ## The pay period is chosen here, and that fixes a broken download
 *
 * `payroll.summary` resolves a period itself when none is given, which is what
 * this strip relied on. But the payroll REPORTS behind the Export menu require an
 * explicit `pay_period_id`, and the HR scope bar has no pay-period control to
 * supply one — so every download from this strip answered
 * `{"error": "'pay_period_id' is required for this report."}`. The filter map was
 * correct; the value simply was not there to map.
 *
 * Two changes together fix it and are why this strip now owns a selector:
 *
 *   1. HR can choose which period they are looking at, instead of being pinned
 *      to whichever one the provider picked. The list comes from
 *      `/api/dashboard/payroll/periods/`, the same endpoint the Payroll page's
 *      own selector reads, so the two cannot disagree about which periods exist.
 *   2. The export is handed the period the CARD ACTUALLY DESCRIBES — the chosen
 *      one, or the one the response came back with. A download that silently
 *      covered a different period than the figures above it would be worse than
 *      the error it replaces.
 *
 * The period list is fetched WITHOUT `pay_period`, so choosing one does not
 * refetch the list that populates the selector.
 */

const money = moneyFormatter(0)
const PERIODS = '/api/dashboard/payroll/periods/'

/** The pay period the shell is not able to choose for us. */
const CURRENT = 'current'

/**
 * A cost tile, with its icon dropped on the narrowest phones.
 *
 * Same reason as the KPI rail: `StatTile` gives the label and the icon one flex
 * row, so two tiles across a 360px screen leave the label about 61px and
 * "DEDUCTIONS" and "NOT IN THE RUN" arrive as "DEDUCTI..." and "NOT IN T...".
 * The accent border already carries the colour the icon was repeating.
 */
const CostTile = ({ icon, ...props }) => {
  const bare = useBreakpoint() === 'xs'
  return (
    // Two across until `xxl`. This strip is seven of twelve columns, so on a
    // 1366 laptop four tiles share about 617px -- 154px each, which is where
    // "DEDUCTIONS" and "NOT IN THE RUN" started arriving as "DEDUCTI..." and
    // "NOT IN T...". Money values are long enough that two per row reads better
    // there anyway.
    <Col xs={6} xxl={3}>
      <StatTile compact icon={bare ? undefined : icon} {...props} />
    </Col>
  )
}

const PayrollStrip = ({ tabs, queryParams, filters }) => {
  // The payroll tab, if the caller was granted it. Its widget carries the
  // endpoint and refresh interval, so neither is restated here.
  const payrollTab = useMemo(
    () => (tabs || []).find((tab) => tab.key === 'payroll'),
    [tabs],
  )
  const widget = useMemo(
    () => (payrollTab?.widgets || []).find((entry) => entry.key === 'payroll.summary'),
    [payrollTab],
  )

  const [payPeriod, setPayPeriod] = useState('')

  // Company, location and department only. The period on the HR scope bar is an
  // attendance window and means nothing to a payroll run, which resolves its own
  // pay period — sending it would filter on a parameter the endpoint does not
  // read and imply the two agree.
  const scope = useMemo(() => ({
    company: queryParams?.company,
    location: queryParams?.location,
    department: queryParams?.department,
  }), [queryParams?.company, queryParams?.location, queryParams?.department])

  const periodList = useDashboardQuery({
    endpoint: PERIODS,
    params: scope,
    enabled: Boolean(widget),
    refreshSeconds: 600,
  })

  const query = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/payroll/summary/',
    params: useMemo(() => ({ ...scope, pay_period: payPeriod }), [scope, payPeriod]),
    enabled: Boolean(widget),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const { value: data } = useLastGood(query.data)

  const periodOptions = useMemo(() => ([
    { id: CURRENT, name: 'Current period' },
    // Newest first: the period somebody wants is almost always the last one.
    ...[...(periodList.data?.periods || [])].reverse().map((row) => ({
      id: String(row.id),
      name: row.name,
      subtitle: `${row.start_date} → ${row.end_date}`,
    })),
  ]), [periodList.data])

  const segments = useMemo(() => {
    const disbursement = data?.disbursement || {}
    return [
      { key: 'paid', label: 'Paid', value: disbursement.paid_amount || 0, color: '#22c55e' },
      { key: 'unpaid', label: 'Not yet paid', value: disbursement.unpaid_amount || 0, color: '#f59e0b' },
    ].filter((segment) => segment.value > 0)
  }, [data])

  // The period the figures above the button actually describe. Blank means the
  // provider chose, and it says which one it chose on the response — so the
  // export is given that rather than nothing, which is the whole fix.
  const exportFilters = useMemo(
    () => ({ ...filters, pay_period: payPeriod || data?.period?.id || '' }),
    [filters, payPeriod, data?.period?.id],
  )

  if (!widget) return null

  const totals = data?.totals || {}
  const coverage = data?.coverage || {}
  const period = data?.period
  const status = query.status === 'loading' && data ? 'ready' : query.status

  // A caller who holds the payroll grant but whose scope has no payroll set up
  // gets nothing rather than a row of zeroes claiming the workforce is free.
  if (status === 'ready' && data && data.periods_exist === false) return null

  return (
    // `h-100 mb-0`: the strip shares a row with the data-quality panel, so the
    // row owns the spacing and the two cards match heights.
    <Card className="h-100 mb-0">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom flex-wrap">
          <IconifyIcon icon="solar:wallet-money-broken" className="text-success fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>What the workforce costs</span>
          {period?.status && (
            <Badge bg={`${period.status_variant}-subtle`} text={`${period.status_variant}-emphasis`}
                   title={period.payment_date ? `Paid ${period.payment_date}` : undefined}
                   style={{ fontSize: '0.64rem' }}>
              {period.status}
            </Badge>
          )}
          <div className="ms-auto d-flex align-items-center gap-2">
            {periodOptions.length > 1 && (
              // Width on a wrapper: the dropdown renders `w-100`, so its own
              // `style` reaches the inner control and leaves the outer box
              // filling the header.
              <div style={{ width: 190 }}>
                <UniversalSearchableDropdown
                  size="sm"
                  name="pay-period"
                  options={periodOptions}
                  value={payPeriod || CURRENT}
                  valueKey="id"
                  labelKey="name"
                  isClearable={false}
                  renderInPortal
                  placeholder="Current period"
                  emptyPlaceholder="No pay periods"
                  onChange={(event) =>
                    setPayPeriod(event.target.value === CURRENT ? '' : event.target.value)}
                />
              </div>
            )}
            <WidgetExports widget={widget} filters={exportFilters} />
          </div>
        </div>

        {period && (
          <div className="px-3 py-1 text-muted border-bottom" style={{ fontSize: '0.68rem' }}>
            {period.name}
            {period.start_date ? ` · ${period.start_date} to ${period.end_date}` : ''}
            {period.payment_date ? ` · paid ${period.payment_date}` : ''}
          </div>
        )}

        <WidgetBoundary
          bare
          minHeight={110}
          status={status}
          error={query.error}
          isEmpty={status === 'ready' && !totals.employees}
          emptyMessage="No payroll in this scope"
          emptyHint="Cost appears here once a payroll run covers these employees."
          onRetry={query.refetch}>
          <div className="p-2">
            <Row className="g-2">
              <CostTile
                label="Gross"
                value={money(totals.gross)}
                sub={`${totals.employees ?? 0} in the run`}
                icon="solar:banknote-2-broken"
                variant="success"
                href={PAYROLL_RUNS_PAGE}
              />
              <CostTile
                label="Deductions"
                value={money(totals.deductions)}
                sub="Tax, loans, recoveries"
                icon="solar:minus-circle-broken"
                variant="warning"
              />
              <CostTile
                label="Net"
                value={money(totals.net)}
                sub="Leaves the account"
                icon="solar:card-transfer-broken"
                variant="primary"
              />
              <CostTile
                label="Not in the run"
                value={coverage.missing ?? '—'}
                // The figure HR cares about most on this strip: somebody
                // employed with no payroll record is somebody who will not be
                // paid, and it is an HR data problem before it is a payroll one.
                sub={`of ${coverage.expected ?? 0} expected`}
                icon="solar:user-cross-broken"
                variant={coverage.missing ? 'danger' : 'secondary'}
                href={PAYROLL_RUNS_PAGE}
              />
            </Row>

            {segments.length > 0 && (
              <div className="mt-2">
                <RateBar
                  title="Disbursement"
                  icon="solar:card-send-broken"
                  segments={segments}
                  totalLabel="Payable"
                  valueFormatter={money}
                  emptyText="Nothing disbursed yet."
                />
              </div>
            )}
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default PayrollStrip
