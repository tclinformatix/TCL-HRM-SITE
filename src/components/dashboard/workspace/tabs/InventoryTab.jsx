'use client'

import { useCallback, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import { previousRange } from '@/components/dashboard/comparison'
import useDashboardQuery, { invalidateDashboard } from '@/hooks/useDashboardQuery'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import BlockingCard from '../BlockingCard'
import WidgetBoundary from '../WidgetBoundary'
import useErpScope from '../useErpScope'
import AbcBand from '../inventory/AbcBand'
import AttentionBand from '../inventory/AttentionBand'
import ConsumptionBand from '../inventory/ConsumptionBand'
import FlowBand, { TREND_MONTHS } from '../inventory/FlowBand'
import InboundBand from '../inventory/InboundBand'
import InventoryActionBand from '../inventory/InventoryActionBand'
import InventoryActionModals from '../inventory/InventoryActionModals'
import InventoryHeaderBar from '../inventory/InventoryHeaderBar'
import InventoryInsightPanel from '../inventory/InventoryInsightPanel'
import InventoryKpiRail from '../inventory/InventoryKpiRail'
import StockPositionBand from '../inventory/StockPositionBand'
import ValuationBand from '../inventory/ValuationBand'
import { GRANTS_CONFIG } from '../inventory/inventoryActions'
import { useInventoryData, useInventoryQuery, useWidgetMap } from '../inventory/useInventoryData'
import { pageResults } from '@/utils/utilsFetcher'

/**
 * Inventory, over ERP's stock ledger.
 *
 * An orchestrator and nothing else -- the same shape as `ProcurementTab`. It
 * resolves the ERP scope, reads the warehouse and trend window off the URL,
 * translates the shell's filters into the wire vocabulary once, and lays the
 * bands out; every figure is built inside the band that shows it.
 *
 * ## The order, which is the design
 *
 *   1. `InventoryHeaderBar`    -- who, which stores, stock value, and the
 *                                 warehouse / New / Go to / Reports controls
 *   2. `InventoryInsightPanel` -- what the figures below mean
 *   3. `InventoryKpiRail` + `StockPositionBand` -- twelve linked numbers, and
 *                                 where the stock sits
 *   4. `FlowBand`              -- received vs consumed, and what is issued most
 *   5. `ValuationBand`         -- value by category, stock age, lowest cover
 *   6. `InboundBand` + `ConsumptionBand` + `AbcBand` -- what is coming in,
 *                                 where it went, which items matter
 *   7. `InventoryActionBand`   -- approvals and your own stock work, actionable here
 *   8. `AttentionBand`         -- collapsed: idle, held, short, expiring
 *
 * ## Permissions
 *
 * Every band mounts only if the manifest named its widget, so a figure the
 * caller may not see never has its query fired. Every figure is narrowed on
 * the server to the warehouses the caller's LOCATIONS allow, and the warehouse
 * picker lists only those. The one client-side check is for ACTIONS -- other
 * modules' create modals and pages -- answered by one bulk request.
 *
 * ## Filters live in the URL
 *
 * `?warehouse=` and `?trend=6|12|24` sit beside the shell's own company and
 * period, so a filtered view is a link that can be shared or bookmarked, and
 * every drill-down carries the same filters to the page it opens.
 */

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const InventoryTab = ({ tab, filters, queryParams, user, approvals }) => {
  const widgets = useWidgetMap(tab)
  const erp = useErpScope()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [action, setAction] = useState(null)

  const { filters: erpFilters, unmapped } = useMemo(() => erp.translate(filters), [erp, filters])
  const companyId = erpFilters.company || ''
  const warehouse = searchParams.get('warehouse') || ''
  const trendMonths = TREND_MONTHS.includes(searchParams.get('trend')) ? searchParams.get('trend') : '12'

  const setParam = useCallback((name, value) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value) next.set(name, value)
    else next.delete(name)
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }, [router, pathname, searchParams])

  // The analytics lookup the stock screens already use, now narrowed on the
  // server to the caller's locations -- the options can never be wider than
  // what the figures below may show.
  const { data: lookups } = useDashboardQuery({
    endpoint: '/api/inventory-management/stock/analytics/utils/',
    service: 'erp',
    params: { company_id: companyId, static: 'true', warehouses: 'true' },
    enabled: Boolean(companyId && widgets['inventory.summary']),
    refreshSeconds: 900,
  })

  const params = useMemo(() => ({
    company_id: companyId,
    warehouse,
    date_from: queryParams?.date_from,
    date_to: queryParams?.date_to,
  }), [companyId, warehouse, queryParams?.date_from, queryParams?.date_to])

  const trendParams = useMemo(() => {
    const end = queryParams?.date_to ? new Date(`${queryParams.date_to}T00:00:00`) : new Date()
    const start = new Date(end.getFullYear(), end.getMonth() - (Number(trendMonths) - 1), 1)
    return { company_id: companyId, warehouse, date_from: iso(start), date_to: iso(end) }
  }, [companyId, warehouse, queryParams?.date_to, trendMonths])

  // The manifest's filter vocabulary, for exports -- never the shell's `filters`,
  // which carry HRM's integer company id that ERP answers with a 400.
  const exportFilters = useMemo(() => ({
    company: companyId,
    warehouse,
    date_range: { from: queryParams?.date_from, to: queryParams?.date_to },
  }), [companyId, warehouse, queryParams?.date_from, queryParams?.date_to])

  const inventory = useInventoryData(widgets, params, trendParams)

  // The flow tiles' deltas. One extra request against a closed window, never
  // polled, and cached server-side like the current one.
  const previous = useMemo(() => previousRange(params.date_from, params.date_to), [params.date_from, params.date_to])
  const previousFlow = useInventoryQuery(
    widgets, 'inventory.flow',
    { ...params, date_from: previous.from, date_to: previous.to },
    {
      enabled: Boolean(previous.from && widgets['inventory.flow'] && companyId),
      refreshSeconds: 0,
      refreshOnFocus: false,
    })

  const { permissions: grants, loading: grantsLoading } = useBulkPagePermissions(
    GRANTS_CONFIG, filters?.company || null)

  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/analytics/inventory/')
    Object.values(inventory).forEach((query) => query.refresh?.())
  }, [inventory])

  const anyRefreshing = Object.values(inventory).some((query) => query.isRefreshing)
  const period = { from: params.date_from, to: params.date_to }
  const periodLabel = params.date_from && params.date_to ? `${params.date_from} – ${params.date_to}` : ''
  const closeAction = useCallback(() => setAction(null), [])
  const setWarehouse = useCallback((value) => setParam('warehouse', value), [setParam])
  const setTrendMonths = useCallback((value) => setParam('trend', value), [setParam])

  if (!erp.isReady) {
    return (
      <WidgetBoundary status={erp.status === 'ready' ? 'loading' : erp.status}
                      error={erp.error} onRetry={erp.refetch} minHeight={220} />
    )
  }

  if (unmapped.includes('company')) {
    return (
      <BlockingCard icon="solar:link-broken-broken" title="This company is not known to the ERP service">
        It exists in HR but has no ERP counterpart yet, so its stock cannot be resolved. This
        usually means the company snapshot has not synced.
      </BlockingCard>
    )
  }

  if (!companyId) {
    return (
      <BlockingCard icon="solar:buildings-3-broken" title="Choose a company to see its stock">
        Stock belongs to one company; two cannot be added together.
      </BlockingCard>
    )
  }

  const hasSummary = Boolean(widgets['inventory.summary'])
  const hasInbound = Boolean(widgets['inventory.inbound'] && hasSummary)
  const hasFlow = Boolean(widgets['inventory.flow'])
  const hasAbc = Boolean(widgets['inventory.abc'])

  return (
    <>
      <InventoryHeaderBar
        tab={tab}
        exportFilters={exportFilters}
        user={user}
        summary={inventory.summary.data}
        flow={inventory.flow.data}
        period={periodLabel}
        refreshing={anyRefreshing}
        onRefresh={refreshAll}
        grants={grants}
        grantsLoading={grantsLoading}
        onAction={setAction}
        companyId={companyId}
        warehouses={pageResults(lookups?.warehouses)}
        warehouse={warehouse}
        onWarehouse={setWarehouse}
      />

      <InventoryInsightPanel inventory={inventory} companyId={companyId} warehouse={warehouse} />

      {hasSummary && (
        <Row className="g-3 mb-3">
          <Col xs={12} xl={7}>
            <InventoryKpiRail inventory={inventory} previousFlow={previousFlow.data}
                              companyId={companyId} warehouse={warehouse} period={period}
                              hasInbound={hasInbound} />
          </Col>
          <Col xs={12} xl={5}>
            <StockPositionBand query={inventory.summary} widget={widgets['inventory.summary']}
                               exportFilters={exportFilters} companyId={companyId} warehouse={warehouse} />
          </Col>
        </Row>
      )}

      <FlowBand
        series={inventory.series}
        flow={inventory.flow}
        seriesWidget={widgets['inventory.series']}
        flowWidget={widgets['inventory.flow']}
        exportFilters={exportFilters}
        companyId={companyId}
        warehouse={warehouse}
        period={period}
        trendMonths={trendMonths}
        onTrendMonths={setTrendMonths}
      />

      <ValuationBand
        summary={inventory.summary}
        aging={inventory.aging}
        flow={inventory.flow}
        summaryWidget={widgets['inventory.summary']}
        agingWidget={widgets['inventory.aging']}
        flowWidget={widgets['inventory.flow']}
        exportFilters={exportFilters}
        companyId={companyId}
        warehouse={warehouse}
        grants={grants}
        onAction={setAction}
      />

      {(hasInbound || hasFlow || hasAbc) && (
        <Row className="g-3 mb-3">
          {hasInbound && (
            <Col xs={12} xl={5}>
              <InboundBand query={inventory.inbound} widget={widgets['inventory.inbound']}
                           exportFilters={exportFilters} companyId={companyId}
                           grants={grants} onAction={setAction} />
            </Col>
          )}
          {hasFlow && (
            <Col xs={12} md={6} xl={hasInbound ? 4 : 6}>
              <ConsumptionBand query={inventory.flow} companyId={companyId}
                               warehouse={warehouse} period={period} />
            </Col>
          )}
          {hasAbc && (
            <Col xs={12} md={6} xl={hasInbound ? 3 : 6}>
              <AbcBand query={inventory.abc} widget={widgets['inventory.abc']}
                       exportFilters={exportFilters} companyId={companyId} />
            </Col>
          )}
        </Row>
      )}

      <InventoryActionBand
        approvals={approvals}
        filters={filters}
        query={widgets['inventory.work'] ? inventory.work : null}
        companyId={companyId}
        warehouse={warehouse}
        grants={grants}
        onAction={setAction}
      />

      {widgets['inventory.attention'] && (
        <AttentionBand query={inventory.attention} widget={widgets['inventory.attention']}
                       exportFilters={exportFilters} companyId={companyId} />
      )}

      <InventoryActionModals action={action} companyId={companyId} onClose={closeAction} />
    </>
  )
}

export default InventoryTab
