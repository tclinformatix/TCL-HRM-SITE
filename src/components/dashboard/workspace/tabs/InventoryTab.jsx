'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatTile from '@/components/dashboard/StatTile'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { fmtAmount, fmtCompact, fmtInt } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import useErpScope from '../useErpScope'

/**
 * Inventory, over ERP's stock ledger.
 *
 * Position, valuation and ageing are not computed here or on the analytics app.
 * They are served by `inventory-dashboard/*` and `stock/analytics/*`, which
 * already exist and are already gated, and the manifest points the widgets
 * straight at them -- a second copy of the valuation rule is precisely what
 * this rebuild is meant to remove, and there is only one worth having: the one
 * `costing_service.effective_method(item)` picks per item.
 *
 * ## Checks that could not run are shown, not hidden
 *
 * The attention panel returns two lists. `groups` is work. `unavailable` is
 * checks that could not run at all, each naming the input it lacks -- and on
 * this deployment two of the four are in that state: no item has a minimum
 * stock level, so "below minimum" has no threshold, and no stock is
 * batch-tracked, so nothing has an expiry date.
 *
 * Rendering those as a confident zero would be worse than rendering nothing.
 * "0 items below minimum" reads as "well stocked"; the truth is that nobody has
 * said what stocked means. They appear under the queue, greyed, with the reason
 * and the setting that would switch them on.
 */

const money = (value) => (value === null || value === undefined ? '—' : fmtAmount(Number(value)))
const compact = (value) => (value === null || value === undefined ? '—' : fmtCompact(Number(value)))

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
  stock_idle_dead: 'solar:box-broken',
  stock_idle_non_moving: 'solar:hourglass-broken',
  stock_below_minimum: 'solar:cart-cross-broken',
  stock_expiring: 'solar:calendar-broken',
  stock_batch_undated: 'solar:question-circle-broken',
  stock_held: 'solar:lock-broken',
}

const AGE_LABELS = {
  '0-30': '0–30 days',
  '31-60': '31–60 days',
  '61-90': '61–90 days',
  '90+': 'Over 90 days',
}

const StockOverview = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/inventory-management/inventory-dashboard/company-summary/',
    service: 'erp',
    params: { company_id: params.company_id },
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const kpis = data?.kpis || {}
  const held = Number(kpis.quarantine_value || 0) + Number(kpis.rejected_value || 0)

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:box-broken" className="text-primary fs-20" />
            <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>Stock overview</div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={120}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !data}
          emptyMessage="No stock recorded">
          <Row className="g-2">
            <Col xs={6} lg={3}>
              <StatTile label="Stock value" value={compact(kpis.total_value)}
                        sub="At the implemented costing method"
                        icon="solar:wallet-money-broken" variant="primary" />
            </Col>
            <Col xs={6} lg={3}>
              <StatTile label="Distinct items" value={fmtInt(kpis.distinct_items || 0)}
                        sub={`${fmtInt(kpis.total_quantity || 0)} units on hand`}
                        icon="solar:widget-broken" variant="info" />
            </Col>
            <Col xs={6} lg={3}>
              <StatTile label="Warehouses" value={fmtInt(kpis.warehouse_active || 0)}
                        sub={`${fmtInt(kpis.warehouse_inactive || 0)} inactive`}
                        icon="solar:garage-broken" variant="secondary" />
            </Col>
            <Col xs={6} lg={3}>
              <StatTile
                label="Held stock"
                value={compact(held)}
                sub={`${fmtInt((kpis.quarantine_lines || 0) + (kpis.rejected_lines || 0))} lines quarantined or rejected`}
                icon="solar:lock-broken"
                variant={held > 0 ? 'warning' : 'success'}
              />
            </Col>
          </Row>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

/**
 * The attention queue, plus the checks that could not run.
 *
 * The second list is the reason this component is not just another
 * `AlertsPanel` call: a check with no input is neither a warning nor an
 * all-clear, and collapsing it into either one is a lie about the business.
 */
const WhatNeedsDoing = ({ widget, params, exportFilters }) => {
  const [selected, setSelected] = useState(null)
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/analytics/inventory/attention/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const groups = data?.groups || []
  const unavailable = data?.unavailable || []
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
        <>
          <AlertsPanel
            title="What needs doing"
            icon="solar:clipboard-check-broken"
            iconVariant="danger"
            chips={chips}
            rows={rows}
            rowsLabel={active ? active.label : 'Waiting'}
            note={active?.why || (active ? null : 'Nothing on hand is idle, held or short.')}
            emptyText="Nothing idle, nothing held, nothing short."
          />

          {unavailable.length > 0 && (
            <Card className="mt-2 border-0 bg-body-tertiary">
              <CardBody className="py-2 px-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <IconifyIcon icon="solar:eye-closed-broken" className="text-secondary fs-16" />
                  <span className="fw-semibold text-body-secondary" style={{ fontSize: '0.76rem' }}>
                    Checks that could not run
                  </span>
                </div>
                {unavailable.map((entry) => (
                  <div key={entry.key} className="mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <Badge bg="secondary-subtle" text="secondary-emphasis">not assessed</Badge>
                      <span style={{ fontSize: '0.78rem' }}>{entry.label}</span>
                    </div>
                    <div className="text-body-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                      {entry.reason}
                      {entry.fix && <span className="d-block fst-italic mt-1">{entry.fix}</span>}
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </>
      </WidgetBoundary>
    </div>
  )
}

const Valuation = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/inventory-management/stock/analytics/valuation/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  const categories = data?.by_category || []

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.85rem' }}>Value by category</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              Total {money(data?.total_value)} · weighted average, or FIFO where the
              category opts in
            </div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={240}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !categories.length}
          emptyMessage="No stock held"
          emptyHint="Nothing on hand in this scope.">
          <RankedBarChart
            title=""
            data={categories.map((row) => ({
              label: row.category || 'Uncategorised',
              value: Number(row.value),
            }))}
            height={240}
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const Ageing = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/inventory-management/stock/analytics/aging/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 600,
  })

  const buckets = data?.buckets || {}
  const slices = Object.entries(buckets)
    .filter(([, value]) => Number(value) > 0)
    .map(([key, value]) => ({ label: AGE_LABELS[key] || key, value: Number(value) }))

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.85rem' }}>Days on hand</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>Available stock only</div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={240}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !slices.length}
          emptyMessage="No available stock to age">
          <StatusDonut title="" data={slices} height={240} />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const AbcAnalysis = ({ widget, params }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/inventory-management/stock/analytics/abc/',
    service: 'erp',
    params,
    enabled: Boolean(params.company_id),
    refreshSeconds: widget?.refresh_seconds || 900,
  })

  const items = data?.items || []
  const byClass = items.reduce((out, row) => {
    const key = row.abc_class || '—'
    out[key] = (out[key] || 0) + Number(row.consumption_value || 0)
    return out
  }, {})

  return (
    <Card className="h-100">
      <CardBody>
        <div className="fw-semibold" style={{ fontSize: '0.85rem' }}>Consumption (ABC)</div>
        <div className="text-muted mb-2" style={{ fontSize: '0.7rem' }}>
          {data?.period ? `${data.period.from} to ${data.period.to}` : 'Over the period'}
          {' · '}
          {money(data?.total_consumption_value)} consumed
        </div>
        <WidgetBoundary
          bare
          minHeight={220}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !items.length}
          emptyMessage="Nothing was consumed in this period"
          emptyHint="ABC ranks items by what left the warehouse, not by what is in it.">
          <>
            <div className="d-flex gap-2 mb-3 flex-wrap">
              {['A', 'B', 'C'].filter((key) => byClass[key]).map((key) => (
                <div key={key} className="px-3 py-2 rounded-3 border bg-light-subtle">
                  <div className="fw-bold" style={{ fontSize: '0.95rem' }}>{compact(byClass[key])}</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>Class {key}</div>
                </div>
              ))}
            </div>
            <RankedBarChart
              title=""
              data={items.slice(0, 8).map((row) => ({
                label: row.item_name,
                value: Number(row.consumption_value),
              }))}
              height={200}
            />
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const WarehousePanel = ({ widget, params, exportFilters }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/inventory-management/inventory-dashboard/warehouse-summary/',
    service: 'erp',
    params,
    // The endpoint requires a warehouse; without one there is no call to make.
    enabled: Boolean(params.company_id && params.warehouse_id),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  if (!params.warehouse_id) return null

  const kpis = data?.kpis || {}
  const topItems = data?.top_items || []

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div className="fw-semibold" style={{ fontSize: '0.85rem' }}>This warehouse</div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>
        <WidgetBoundary
          bare
          minHeight={140}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !data}
          emptyMessage="Nothing recorded for this warehouse">
          <>
            <Row className="g-2 mb-3">
              <Col xs={6} lg={3}>
                <StatTile label="Value here" value={compact(kpis.total_value)}
                          sub="Stock held in this warehouse"
                          icon="solar:wallet-money-broken" variant="primary" />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile label="Items" value={fmtInt(kpis.distinct_items || 0)}
                          sub={`${fmtInt(kpis.total_quantity || 0)} units`}
                          icon="solar:widget-broken" variant="info" />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile label="Bins in use" value={fmtInt(kpis.bins_with_stock || 0)}
                          sub={`of ${fmtInt(kpis.bin_total || 0)}`}
                          icon="solar:inbox-broken" variant="secondary" />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile label="Low stock" value={fmtInt(kpis.low_stock_count || 0)}
                          sub="Against item minimums"
                          icon="solar:cart-cross-broken"
                          variant={kpis.low_stock_count ? 'warning' : 'success'} />
              </Col>
            </Row>
            {topItems.length > 0 && (
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0" style={{ fontSize: '0.78rem' }}>
                  <thead>
                    <tr className="text-muted">
                      <th>Item</th><th>SKU</th>
                      <th className="text-end">Quantity</th><th className="text-end">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topItems.map((row, index) => (
                      <tr key={`${row.item_sku || row.item_name}-${index}`}>
                        <td className="text-truncate" style={{ maxWidth: 260 }}>{row.item_name}</td>
                        <td className="font-monospace text-muted">{row.item_sku}</td>
                        <td className="text-end">{fmtInt(row.quantity)}</td>
                        <td className="text-end">{money(row.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const InventoryTab = ({ tab, filters }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  const erp = useErpScope()
  const [warehouse, setWarehouse] = useState('')
  // Only the ABC widget reads a period; everything else on this tab is an
  // as-at position, which is why the control sits beside that card's heading
  // rather than over the whole tab.
  const [range, setRange] = useState('12')

  const { filters: erpFilters, unmapped } = useMemo(
    () => erp.translate(filters), [erp, filters],
  )
  const companyId = erpFilters.company || ''

  // The warehouse list comes from the analytics app's own lookup endpoint --
  // the one built for these screens -- rather than from a list this tab
  // assembles, so the options can never be wider than what the caller may see.
  const { data: lookups } = useDashboardQuery({
    endpoint: '/api/inventory-management/stock/analytics/utils/',
    service: 'erp',
    params: { company_id: companyId },
    enabled: Boolean(companyId),
    refreshSeconds: 900,
  })
  const warehouses = lookups?.warehouses || []

  const window = useMemo(
    () => monthsBack(RANGES.find((row) => row.key === range)?.months || 12),
    [range],
  )

  const scoped = useMemo(
    () => ({ company_id: companyId, ...(warehouse ? { warehouse } : {}) }),
    [companyId, warehouse],
  )
  const panelParams = useMemo(
    () => ({ company_id: companyId, warehouse_id: warehouse }),
    [companyId, warehouse],
  )
  const abcParams = useMemo(() => ({ ...scoped, ...window }), [scoped, window])

  const exportFilters = useMemo(
    () => ({ company: companyId, warehouse: warehouse || '' }),
    [companyId, warehouse],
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
              It exists in HR but has no ERP counterpart yet, so its stock cannot be resolved.
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  if (!companyId) {
    return (
      <Card className="border-warning-subtle bg-warning-subtle">
        <CardBody className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" className="text-warning-emphasis fs-20 flex-shrink-0" />
          <div style={{ fontSize: '0.8rem' }}>
            <div className="fw-semibold text-warning-emphasis">Choose a company to see its stock</div>
            <div className="text-body-secondary mt-1">
              Stock belongs to one company; two cannot be added together.
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <div>
      <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
        <Form.Group className="d-flex align-items-center gap-2">
          <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>Warehouse</Form.Label>
          <Form.Select size="sm" style={{ width: 220 }} value={warehouse}
                       onChange={(event) => setWarehouse(event.target.value)}>
            <option value="">All warehouses</option>
            {warehouses.map((row) => (
              <option key={row.id} value={row.id}>{row.name}</option>
            ))}
          </Form.Select>
        </Form.Group>
        <Form.Group className="d-flex align-items-center gap-2">
          <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>
            Consumption period
          </Form.Label>
          <Form.Select size="sm" style={{ width: 180 }} value={range}
                       onChange={(event) => setRange(event.target.value)}>
            {RANGES.map((row) => (
              <option key={row.key} value={row.key}>{row.label}</option>
            ))}
          </Form.Select>
        </Form.Group>
        <span className="text-muted" style={{ fontSize: '0.72rem' }}>
          Value, ageing and the queue are as at today. The period applies only to consumption.
        </span>
      </div>

      {widgets['inventory.company_summary'] && (
        <StockOverview widget={widgets['inventory.company_summary']}
                       params={scoped} exportFilters={exportFilters} />
      )}

      {widgets['inventory.warehouse_summary'] && (
        <WarehousePanel widget={widgets['inventory.warehouse_summary']}
                        params={panelParams} exportFilters={exportFilters} />
      )}

      <Row className="g-3 mb-3">
        <Col lg={7}>
          {widgets['inventory.attention'] && (
            <WhatNeedsDoing widget={widgets['inventory.attention']}
                            params={scoped} exportFilters={exportFilters} />
          )}
        </Col>
        <Col lg={5}>
          {widgets['inventory.aging'] && (
            <Ageing widget={widgets['inventory.aging']}
                    params={scoped} exportFilters={exportFilters} />
          )}
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={6}>
          {widgets['inventory.valuation'] && (
            <Valuation widget={widgets['inventory.valuation']}
                       params={scoped} exportFilters={exportFilters} />
          )}
        </Col>
        <Col lg={6}>
          {widgets['inventory.abc'] && (
            <AbcAnalysis widget={widgets['inventory.abc']} params={abcParams} />
          )}
        </Col>
      </Row>
    </div>
  )
}

export default InventoryTab
