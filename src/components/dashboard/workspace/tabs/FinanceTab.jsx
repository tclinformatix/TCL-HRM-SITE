'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatTile from '@/components/dashboard/StatTile'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtAmount, fmtCompact, fmtInt } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import useErpScope from '../useErpScope'

/**
 * Finance & Accounting, over ERP's general ledger.
 *
 * Two things here are deliberate and would look like omissions otherwise.
 *
 * **The balance check is shown, not hidden.** The identity is
 * `Assets = Liabilities + Equity + result to date`, and the backend reports
 * whether it holds. A dashboard that quietly rounds a discrepancy away is worse
 * than no dashboard for the one audience that would act on it. When it balances
 * the page says so in one calm line; when it does not, that is the headline.
 *
 * **Receivables may be unavailable rather than zero.** "0" says the company is
 * owed nothing; "not configured" says nobody has told the system which account
 * holds it. Only the second is true in this deployment, and the tile says which.
 * Debtor ageing is absent entirely and says why -- there is no customer and no
 * sales invoice anywhere in the system, so it cannot be derived from anything.
 * Payables ageing is offered as an export because vendor bills do carry due
 * dates. That asymmetry is real and is stated rather than smoothed over.
 */

const money = (value) => (value === null || value === undefined ? '—' : fmtAmount(Number(value)))
const compact = (value) => (value === null || value === undefined ? '—' : fmtCompact(Number(value)))

/** The last N calendar months, as a from/to pair. */
const monthsBack = (count) => {
  const end = new Date()
  const start = new Date(end.getFullYear(), end.getMonth() - (count - 1), 1)
  const iso = (date) => date.toISOString().slice(0, 10)
  return { date_from: iso(start), date_to: iso(end) }
}

const RANGES = [
  { key: '3', label: 'Last 3 months', months: 3 },
  { key: '6', label: 'Last 6 months', months: 6 },
  { key: '12', label: 'Last 12 months', months: 12 },
]

const PositionCards = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/finance/summary/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  const position = data?.position || {}
  const performance = data?.performance || {}
  const receivables = data?.receivables || {}

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-primary fs-20" />
            <div>
              <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>Financial position</div>
              {data?.as_of && (
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>As at {data.as_of}</div>
              )}
            </div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>

        <WidgetBoundary
          bare
          minHeight={120}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && data?.has_scope === false}
          emptyMessage="No company in scope"
          emptyHint="Financial figures belong to a company.">
          <>
            <Row className="g-2">
              <Col xs={6} lg={3}>
                <StatTile label="Assets" value={compact(position.assets)}
                          sub="Total, as at date" icon="solar:safe-square-broken" variant="primary" />
              </Col>
              <Col xs={6} lg={3}>
                {/* A negative here is a net DEBIT on the liability accounts,
                    which is unusual enough that a bare minus sign reads as a
                    bug. It is not: the identity below still holds. Saying what
                    it means turns a confusing number into a lead worth
                    following, without asserting a cause this page cannot know. */}
                <StatTile
                  label="Liabilities"
                  value={compact(position.liabilities)}
                  sub={Number(position.liabilities) < 0
                    ? 'Net debit balance — unusual for liability accounts'
                    : 'Excluding equity'}
                  icon="solar:card-transfer-broken"
                  variant={Number(position.liabilities) < 0 ? 'danger' : 'warning'}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile label="Equity" value={compact(position.equity)}
                          sub={`+ ${compact(position.retained_result)} unclosed result`}
                          icon="solar:crown-broken" variant="info" />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Result"
                  value={compact(performance.result)}
                  sub={`${compact(performance.income)} in · ${compact(performance.expenditure)} out`}
                  icon="solar:graph-up-broken"
                  variant={Number(performance.result) >= 0 ? 'success' : 'danger'}
                />
              </Col>
            </Row>

            {/* The balance check. Reassurance when it holds, headline when it does not. */}
            {status === 'ready' && position.balances !== undefined && (
              <div
                className={`d-flex gap-2 mt-3 p-2 rounded-3 border ${
                  position.balances
                    ? 'border-success-subtle bg-success-subtle'
                    : 'border-danger-subtle bg-danger-subtle'
                }`}
                style={{ fontSize: '0.74rem', lineHeight: 1.5 }}>
                <IconifyIcon
                  icon={position.balances ? 'solar:check-circle-broken' : 'solar:danger-triangle-broken'}
                  className={`text-${position.balances ? 'success' : 'danger'}-emphasis fs-18 flex-shrink-0`}
                />
                <div>
                  <span className="fw-semibold">
                    {position.balances
                      ? 'The ledger balances. '
                      : `The ledger is out by ${money(position.difference)}. `}
                  </span>
                  <span className="text-body-secondary">{position.identity}</span>
                </div>
              </div>
            )}

            {/* Receivables: a setup task and a business fact are different answers. */}
            {status === 'ready' && receivables.available === false && (
              <div className="d-flex gap-2 mt-2 p-2 rounded-3 border border-secondary-subtle bg-secondary-subtle"
                   style={{ fontSize: '0.72rem', lineHeight: 1.5 }}>
                <IconifyIcon icon="solar:info-circle-broken" className="text-secondary fs-16 flex-shrink-0" />
                <div>
                  <span className="fw-semibold">Receivables are not available. </span>
                  {receivables.reason}
                  <div className="mt-1">{receivables.ageing_reason}</div>
                </div>
              </div>
            )}
            {status === 'ready' && receivables.available && (
              <div className="d-flex justify-content-between align-items-center mt-2 p-2 rounded-3 border"
                   style={{ fontSize: '0.78rem' }}>
                <span className="fw-semibold">Receivables (AR control balance)</span>
                <span className="font-monospace">{money(receivables.balance)}</span>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const IncomeTrend = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/finance/series/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  const buckets = data?.buckets || []

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Income and expenditure</div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={260}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !buckets.length}
          emptyMessage="No postings in this period"
          emptyHint="Widen the period, or check the unposted vouchers below.">
          <TrendChart
            title=""
            categories={buckets.map((row) => row.month.slice(0, 7))}
            series={[
              { name: 'Income', data: buckets.map((row) => row.income), color: '#22c55e' },
              { name: 'Expenditure', data: buckets.map((row) => row.expenditure), color: '#ef4444' },
            ]}
            height={260}
            maxXLabels={6}
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const UnpostedWork = ({ widget, params, exportFilters }) => {
  const [selected, setSelected] = useState(null)
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/finance/attention/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const groups = data?.groups || []
  const active = groups.find((group) => group.key === selected) || groups[0]

  const chips = groups.map((group) => ({
    key: group.key,
    icon: 'solar:document-add-broken',
    label: group.label,
    value: fmtInt(group.count),
    variant: group.severity || 'warning',
    title: group.why,
    active: active?.key === group.key,
    onClick: () => setSelected(group.key),
  }))

  const rows = (active?.rows || []).map((row, index) => ({
    key: `${active.key}-${row.id ?? index}`,
    title: row.title,
    subtitle: row.subtitle,
    note: row.note,
    noteVariant: 'warning',
  }))

  return (
    <div className="h-100 d-flex flex-column">
      <div className="d-flex justify-content-end mb-1">
        <WidgetExports widget={widget} filters={exportFilters} />
      </div>
      <WidgetBoundary status={status} error={error} minHeight={240} onRetry={refetch}>
        <AlertsPanel
          title="Unposted work"
          icon="solar:document-text-broken"
          iconVariant="warning"
          chips={chips}
          rows={rows}
          rowsLabel={active ? active.label : 'Waiting'}
          note={active?.why || null}
          emptyText="Every voucher is posted. Nothing is sitting in draft."
        />
      </WidgetBoundary>
    </div>
  )
}

const FinanceTab = ({ tab, filters }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  const erp = useErpScope()
  // The financial period is this tab's own control. No other tab has one, and
  // the shell has no date filter, so putting it here keeps both simple.
  const [range, setRange] = useState('12')

  const { filters: erpFilters, unmapped } = useMemo(
    () => erp.translate(filters), [erp, filters],
  )

  const window = useMemo(
    () => monthsBack(RANGES.find((row) => row.key === range)?.months || 12),
    [range],
  )

  const params = useMemo(
    () => ({ company_id: erpFilters.company || '', ...window }),
    [erpFilters.company, window],
  )

  // The exports speak the dashboard's filter vocabulary, not the wire's: the
  // period is one control here and becomes `date_from`/`date_to` on the report
  // through the manifest's `param_map`. Passing the wire names directly would
  // put them outside the map, which is how they used to get dropped.
  const exportFilters = useMemo(
    () => ({
      company: erpFilters.company || '',
      date_range: { from: window.date_from, to: window.date_to },
    }),
    [erpFilters.company, window],
  )

  if (!erp.isReady) {
    return (
      <WidgetBoundary
        status={erp.status === 'ready' ? 'loading' : erp.status}
        error={erp.error}
        onRetry={erp.refetch}
        minHeight={220}
      />
    )
  }

  if (unmapped.includes('company')) {
    return (
      <Card className="border-warning-subtle bg-warning-subtle">
        <CardBody className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:link-broken-broken" className="text-warning-emphasis fs-20 flex-shrink-0" />
          <div style={{ fontSize: '0.8rem' }}>
            <div className="fw-semibold text-warning-emphasis">
              This company is not known to the ERP service
            </div>
            <div className="text-body-secondary mt-1">
              It exists in HR but has no ERP counterpart yet, so its ledger cannot be
              resolved. This usually means the company snapshot has not synced.
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  if (!params.company_id) {
    return (
      <Card className="border-warning-subtle bg-warning-subtle">
        <CardBody className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" className="text-warning-emphasis fs-20 flex-shrink-0" />
          <div style={{ fontSize: '0.8rem' }}>
            <div className="fw-semibold text-warning-emphasis">Choose a company to see its ledger</div>
            <div className="text-body-secondary mt-1">
              A chart of accounts belongs to one company; two cannot be added together.
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
        <Form.Group className="d-flex align-items-center gap-2">
          <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>Period</Form.Label>
          <Form.Select size="sm" style={{ width: 200 }} value={range}
                       onChange={(event) => setRange(event.target.value)}>
            {RANGES.map((row) => (
              <option key={row.key} value={row.key}>{row.label}</option>
            ))}
          </Form.Select>
        </Form.Group>
        <span className="text-muted" style={{ fontSize: '0.72rem' }}>
          Position is as at today; income and expenditure cover the period.
        </span>
      </div>

      {widgets['finance.summary'] && (
        <PositionCards widget={widgets['finance.summary']} params={params}
                       exportFilters={exportFilters} />
      )}

      <Row className="g-3">
        {widgets['finance.series'] && (
          <Col lg={7}>
            <IncomeTrend widget={widgets['finance.series']} params={params}
                         exportFilters={exportFilters} />
          </Col>
        )}
        {widgets['finance.attention'] && (
          <Col lg={5}>
            <UnpostedWork widget={widgets['finance.attention']} params={params}
                          exportFilters={exportFilters} />
          </Col>
        )}
      </Row>
    </div>
  )
}

export default FinanceTab
