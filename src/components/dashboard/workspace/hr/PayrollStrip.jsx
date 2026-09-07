'use client'

import { useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RateBar from '@/components/dashboard/RateBar'
import StatTile from '@/components/dashboard/StatTile'
import { moneyFormatter, useLastGood } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'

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
 * `payroll.summary` accepts company, location, department and a pay period. It
 * resolves the period itself when none is given, which is what we want here:
 * this strip is a pointer into payroll, not a payroll screen, and the HR scope
 * bar has no pay-period control to offer it.
 */

const money = moneyFormatter(0)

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

  const query = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/payroll/summary/',
    // Company, location and department only. The period on the HR scope bar is
    // an attendance window and means nothing to a payroll run, which resolves
    // its own pay period — sending it would filter on a parameter the endpoint
    // does not read and imply the two agree.
    params: {
      company: queryParams?.company,
      location: queryParams?.location,
      department: queryParams?.department,
    },
    enabled: Boolean(widget),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const { value: data } = useLastGood(query.data)

  const segments = useMemo(() => {
    const disbursement = data?.disbursement || {}
    return [
      { key: 'paid', label: 'Paid', value: disbursement.paid_amount || 0, color: '#22c55e' },
      { key: 'unpaid', label: 'Not yet paid', value: disbursement.unpaid_amount || 0, color: '#f59e0b' },
    ].filter((segment) => segment.value > 0)
  }, [data])

  if (!widget) return null

  const totals = data?.totals || {}
  const coverage = data?.coverage || {}
  const status = query.status === 'loading' && data ? 'ready' : query.status

  // A caller who holds the payroll grant but whose scope has no payroll set up
  // gets nothing rather than a row of zeroes claiming the workforce is free.
  if (status === 'ready' && data && data.periods_exist === false) return null

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom flex-wrap">
          <IconifyIcon icon="solar:wallet-money-broken" className="text-success fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>What the workforce costs</span>
          <span className="text-muted d-none d-md-inline" style={{ fontSize: '0.68rem' }}>
            {data?.period?.label ? `${data.period.label} · ` : ''}
            from payroll, which you also have access to
          </span>
          <div className="ms-auto">
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>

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
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Gross"
                  value={money(totals.gross)}
                  sub={`${totals.employees ?? 0} employees in the run`}
                  icon="solar:banknote-2-broken"
                  variant="success"
                  href="/payroll/payroll-runs"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Deductions"
                  value={money(totals.deductions)}
                  sub="Taxes, loans and recoveries"
                  icon="solar:minus-circle-broken"
                  variant="warning"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Net"
                  value={money(totals.net)}
                  sub="What actually leaves the account"
                  icon="solar:card-transfer-broken"
                  variant="primary"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Not in the run"
                  value={coverage.missing ?? '—'}
                  // The figure HR cares about most on this strip: somebody
                  // employed with no payroll record is somebody who will not be
                  // paid, and it is an HR data problem before it is a payroll one.
                  sub={`of ${coverage.expected ?? 0} expected`}
                  icon="solar:user-cross-broken"
                  variant={coverage.missing ? 'danger' : 'secondary'}
                  href="/payroll/payroll-runs"
                />
              </Col>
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
