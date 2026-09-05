'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, ProgressBar, Row } from 'react-bootstrap'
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
 * Procurement, over ERP's purchase-to-pay chain.
 *
 * Two things here are deliberate and would look like omissions otherwise.
 *
 * **"Received but not invoiced" is shown twice, from two sources.** The
 * operational figure comes from purchase-order lines (`received - billed`); the
 * accounting figure comes from payable records, which are what the GR-IR
 * clearing account is built from. In a healthy pipeline they agree. Here they
 * do not, by the entire order book, because thousands of approved receipts
 * carry no payable record -- so showing only the accounting one would say the
 * company owes nothing for goods it has taken delivery of, and showing only the
 * operational one would hide that the ledger has no record of any of it.
 *
 * **There is no on-time-delivery rate and no approval lead time.** A purchase
 * order carries one expected delivery date for every line on it and no actual
 * delivery date at all, and `approved_at` is null on every order in this
 * deployment. Both metrics are computable-looking and would be quietly wrong.
 * The vendor-performance report is offered from the export menu instead, which
 * is where that reasoning already lives.
 */

const money = (value) => (value === null || value === undefined ? '—' : fmtAmount(Number(value)))
const compact = (value) => (value === null || value === undefined ? '—' : fmtCompact(Number(value)))
const pct = (value) => (value === null || value === undefined ? '—' : `${value}%`)

/** The last N calendar months, as a from/to pair. */
const monthsBack = (count) => {
  const end = new Date()
  const start = new Date(end.getFullYear(), end.getMonth() - (count - 1), 1)
  const iso = (date) => date.toISOString().slice(0, 10)
  return { date_from: iso(start), date_to: iso(end) }
}

const RANGES = [
  { key: '6', label: 'Last 6 months', months: 6 },
  { key: '12', label: 'Last 12 months', months: 12 },
  { key: '24', label: 'Last 24 months', months: 24 },
]

const ICONS = {
  deliveries_overdue: 'solar:truck-broken',
  orders_stalled: 'solar:hourglass-broken',
  raises_stalled: 'solar:clipboard-list-broken',
  receipts_draft: 'solar:box-broken',
  receipts_without_payable: 'solar:danger-triangle-broken',
}

const GROUP_VARIANT = {
  committed: 'success',
  in_flight: 'warning',
  closed: 'secondary',
  other: 'secondary',
}

/**
 * The ordered -> received -> billed bar.
 *
 * Stacked proportions rather than three separate numbers, because the useful
 * fact is how far along the chain the money has travelled, and three tiles side
 * by side make the reader do that subtraction themselves.
 */
const FlowBar = ({ flow }) => {
  const committed = Number(flow?.committed || 0)
  if (!committed) return null
  const received = Number(flow?.received || 0)
  const billed = Number(flow?.billed || 0)
  const share = (value) => Math.max(0, Math.min(100, (value / committed) * 100))

  return (
    <div className="mt-3">
      <ProgressBar style={{ height: 10 }} className="rounded-pill">
        <ProgressBar variant="success" now={share(billed)} key="billed" />
        <ProgressBar variant="info" now={share(received - billed)} key="received" />
        <ProgressBar variant="light" now={share(committed - received)} key="awaiting" />
      </ProgressBar>
      <div className="d-flex flex-wrap gap-3 mt-2 text-muted" style={{ fontSize: '0.72rem' }}>
        <span><span className="text-success">&#9632;</span> Invoiced {money(flow.billed)}</span>
        <span><span className="text-info">&#9632;</span> Received, not invoiced {money(flow.received_not_billed)}</span>
        <span><span className="text-body-secondary">&#9632;</span> Ordered, not yet delivered {
          money(Number(flow.committed) - Number(flow.received))
        }</span>
      </div>
    </div>
  )
}

const PipelineCards = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/procurement/summary/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  const pipeline = data?.pipeline || {}
  const orders = data?.orders || {}
  const flow = data?.flow || {}
  const payables = data?.payables || {}
  const suppliers = data?.suppliers || {}

  return (
    <>
      <Card className="mb-3">
        <CardBody>
          <div className="d-flex align-items-start justify-content-between gap-2 mb-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:cart-large-broken" className="text-primary fs-20" />
              <div>
                <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>Purchase pipeline</div>
                {data?.period?.basis && (
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>{data.period.basis}</div>
                )}
              </div>
            </div>
            <WidgetExports widget={widget} filters={exportFilters} />
          </div>

          <WidgetBoundary
            bare
            minHeight={140}
            status={status}
            error={error}
            onRetry={refetch}
            isEmpty={status === 'ready' && data?.has_scope === false}
            emptyMessage="No company in scope"
            emptyHint="Purchase orders belong to a company.">
            <>
              <Row className="g-2">
                <Col xs={6} lg={3}>
                  <StatTile
                    label="Awaiting an order"
                    value={fmtInt(pipeline.awaiting_po || 0)}
                    sub="Requisitions raised, not yet ordered"
                    icon="solar:clipboard-list-broken"
                    variant="warning"
                  />
                </Col>
                <Col xs={6} lg={3}>
                  <StatTile
                    label="Committed"
                    value={compact(orders.committed_value)}
                    sub={`${fmtInt(orders.committed_count || 0)} orders, approved or beyond`}
                    icon="solar:file-check-broken"
                    variant="primary"
                  />
                </Col>
                <Col xs={6} lg={3}>
                  <StatTile
                    label="Unapproved"
                    value={compact(orders.in_flight_value)}
                    sub={`${fmtInt(orders.in_flight_count || 0)} draft or awaiting approval`}
                    icon="solar:hourglass-broken"
                    variant="secondary"
                  />
                </Col>
                <Col xs={6} lg={3}>
                  <StatTile
                    label="Delivered"
                    value={pct(flow.received_pct)}
                    sub={`${compact(flow.received)} of ${compact(flow.committed)}`}
                    icon="solar:box-broken"
                    variant="info"
                  />
                </Col>
              </Row>

              <FlowBar flow={flow} />

              {/* The two GR-IR figures, adjacent, with the gap named. A zero on
                  its own here would read as "nothing outstanding", which is the
                  opposite of what a missing payable record means. */}
              {payables.reconciles === false && (
                <div className="d-flex align-items-start gap-2 mt-3 p-2 rounded-3 border border-danger-subtle bg-danger-subtle">
                  <IconifyIcon icon="solar:danger-triangle-broken"
                               className="text-danger-emphasis fs-18 flex-shrink-0 mt-1" />
                  <div style={{ fontSize: '0.76rem' }}>
                    <div className="fw-semibold text-danger-emphasis">
                      {fmtInt(payables.receipts_without_payable)} of {fmtInt(payables.approved_receipts)} approved
                      receipts have no payable record
                    </div>
                    <div className="text-body-secondary mt-1">
                      Operationally {money(flow.received_not_billed)} of goods have been received and not
                      invoiced. The accounting side records {money(payables.gr_ir_open)} against it, because
                      a receipt only reaches the ledger through a payable record. Until that gap closes,
                      no payables figure covers these goods.
                    </div>
                  </div>
                </div>
              )}

              {payables.reconciles === true && (
                <div className="d-flex align-items-center gap-2 mt-3 text-body-secondary" style={{ fontSize: '0.76rem' }}>
                  <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-16" />
                  <span>
                    Every approved receipt has a payable record. Open supplier invoices{' '}
                    {money(payables.invoiced_open)}; received not invoiced {money(payables.gr_ir_open)}.
                  </span>
                </div>
              )}

              {orders.without_lines > 0 && (
                <div className="text-muted mt-2" style={{ fontSize: '0.72rem' }}>
                  {fmtInt(orders.without_lines)} order(s) carry no line items, so they are counted but
                  contribute no value.
                </div>
              )}
            </>
          </WidgetBoundary>
        </CardBody>
      </Card>

      <Row className="g-3 mb-3">
        <Col lg={6}>
          <Card className="h-100">
            <CardBody>
              <div className="fw-semibold mb-2" style={{ fontSize: '0.85rem' }}>Orders by status</div>
              <WidgetBoundary
                bare
                minHeight={180}
                status={status}
                error={error}
                onRetry={refetch}
                isEmpty={status === 'ready' && !(orders.statuses || []).length}
                emptyMessage="No purchase orders in this period">
                <div className="d-flex flex-column gap-2">
                  {(orders.statuses || []).map((row) => (
                    <div key={row.key} className="d-flex align-items-center justify-content-between gap-2">
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <Badge bg={`${GROUP_VARIANT[row.group]}-subtle`}
                               text={`${GROUP_VARIANT[row.group]}-emphasis`}>
                          {fmtInt(row.count)}
                        </Badge>
                        <span className="text-truncate" style={{ fontSize: '0.8rem' }}>{row.label}</span>
                      </div>
                      <span className="text-muted flex-shrink-0" style={{ fontSize: '0.76rem' }}>
                        {compact(row.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </WidgetBoundary>
              {orders.basis && (
                <div className="text-muted mt-3" style={{ fontSize: '0.7rem' }}>{orders.basis}</div>
              )}
            </CardBody>
          </Card>
        </Col>
        <Col lg={6}>
          <Card className="h-100">
            <CardBody>
              <WidgetBoundary
                bare
                minHeight={180}
                status={status}
                error={error}
                onRetry={refetch}
                isEmpty={status === 'ready' && !(suppliers.top || []).length}
                emptyMessage="No committed spend in this period">
                <>
                  <RankedBarChart
                    title="Committed spend by supplier"
                    data={(suppliers.top || []).map((row) => ({
                      label: row.label,
                      value: Number(row.value),
                    }))}
                    height={220}
                  />
                  <div className="text-muted mt-2" style={{ fontSize: '0.7rem' }}>
                    Top {(suppliers.top || []).length} of {fmtInt(suppliers.supplier_count || 0)} suppliers
                    {suppliers.top?.[0]?.share_pct
                      ? ` — the largest holds ${suppliers.top[0].share_pct}% of committed value.`
                      : '.'}
                  </div>
                </>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {(pipeline.stages || []).length > 0 && (
        <Card className="mb-3">
          <CardBody>
            <div className="fw-semibold mb-2" style={{ fontSize: '0.85rem' }}>
              Requisitions raised for purchase
            </div>
            <div className="d-flex flex-wrap gap-2">
              {(pipeline.stages || []).map((stage) => (
                <div key={stage.key}
                     className={`px-3 py-2 rounded-3 border bg-${stage.pre_po ? 'warning' : 'light'}-subtle`}>
                  <div className="fw-bold" style={{ fontSize: '1rem' }}>{fmtInt(stage.count)}</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>{stage.label}</div>
                  {stage.oldest_days !== null && stage.oldest_days !== undefined && (
                    <div className="text-muted" style={{ fontSize: '0.68rem' }}>
                      oldest {fmtInt(stage.oldest_days)}d
                    </div>
                  )}
                </div>
              ))}
            </div>
            {pipeline.coverage?.note && (
              <div className="text-muted mt-3" style={{ fontSize: '0.7rem' }}>
                {pipeline.coverage.scoped} of {pipeline.coverage.total} raises reach a company.{' '}
                {pipeline.coverage.note}
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </>
  )
}

const OrderTrend = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/procurement/series/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  const buckets = data?.buckets || []

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.85rem' }}>Ordered and received</div>
            {data?.basis && (
              <div className="text-muted" style={{ fontSize: '0.7rem' }}>{data.basis}</div>
            )}
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={260}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !buckets.length}
          emptyMessage="No orders raised in this period"
          emptyHint="Widen the period above.">
          <TrendChart
            title=""
            categories={buckets.map((row) => row.month.slice(0, 7))}
            series={[
              { name: 'Ordered', data: buckets.map((row) => row.committed), color: '#6366f1' },
              { name: 'Received', data: buckets.map((row) => row.received), color: '#22c55e' },
            ]}
            height={260}
            maxXLabels={6}
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const WaitingOnSomebody = ({ widget, params, exportFilters }) => {
  const [selected, setSelected] = useState(null)
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/procurement/attention/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const groups = data?.groups || []
  const active = groups.find((group) => group.key === selected) || groups[0]

  const chips = groups.map((group) => ({
    key: group.key,
    icon: ICONS[group.key] || 'solar:bell-bing-broken',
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
    noteVariant: active.severity === 'danger' ? 'danger' : 'warning',
  }))

  return (
    <div className="h-100 d-flex flex-column">
      <div className="d-flex justify-content-end mb-1">
        <WidgetExports widget={widget} filters={exportFilters} />
      </div>
      <WidgetBoundary status={status} error={error} minHeight={240} onRetry={refetch}>
        <AlertsPanel
          title="Waiting on somebody"
          icon="solar:clock-circle-broken"
          iconVariant="danger"
          chips={chips}
          rows={rows}
          rowsLabel={active ? active.label : 'Waiting'}
          note={active?.why || null}
          emptyText="Nothing overdue, nothing unapproved, every receipt recorded."
        />
      </WidgetBoundary>
    </div>
  )
}

const ProcurementTab = ({ tab, filters }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  const erp = useErpScope()
  // This tab's own period control, for the same reason Finance has one: the
  // shell carries no date filter, and both tabs want a window over the past.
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
              It exists in HR but has no ERP counterpart yet, so its purchase orders cannot be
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
            <div className="fw-semibold text-warning-emphasis">Choose a company to see its purchasing</div>
            <div className="text-body-secondary mt-1">
              Orders, receipts and payables belong to one company; two cannot be added together.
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
          Orders are counted by the month they were raised. Payables and the attention list are as at today.
        </span>
      </div>

      {widgets['procurement.summary'] && (
        <PipelineCards widget={widgets['procurement.summary']} params={params}
                       exportFilters={exportFilters} />
      )}

      <Row className="g-3">
        {widgets['procurement.series'] && (
          <Col lg={7}>
            <OrderTrend widget={widgets['procurement.series']} params={params}
                        exportFilters={exportFilters} />
          </Col>
        )}
        {widgets['procurement.attention'] && (
          <Col lg={5}>
            <WaitingOnSomebody widget={widgets['procurement.attention']} params={params}
                               exportFilters={exportFilters} />
          </Col>
        )}
      </Row>
    </div>
  )
}

export default ProcurementTab
