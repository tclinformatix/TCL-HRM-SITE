'use client'

import { useCallback, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { invalidateDashboard } from '@/hooks/useDashboardQuery'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { previousRange } from '@/components/dashboard/comparison'
import WidgetBoundary from '../WidgetBoundary'
import useErpScope from '../useErpScope'
import AttentionBand from '../procurement/AttentionBand'
import PipelineFlowBand from '../procurement/PipelineFlowBand'
import PriceIntelligenceBand from '../procurement/PriceIntelligenceBand'
import ProcurementActionBand from '../procurement/ProcurementActionBand'
import ProcurementActionModals from '../procurement/ProcurementActionModals'
import ProcurementHeaderBar from '../procurement/ProcurementHeaderBar'
import ProcurementInsightPanel from '../procurement/ProcurementInsightPanel'
import ProcurementKpiRail from '../procurement/ProcurementKpiRail'
import SpendBand, { TREND_MONTHS } from '../procurement/SpendBand'
import SupplierPayablesBand from '../procurement/SupplierPayablesBand'
import { GRANTS_CONFIG, canDo } from '../procurement/procurementActions'
import {
  useProcurementData, useProcurementQuery, useWidgetMap,
} from '../procurement/useProcurementData'

/**
 * Procurement, over ERP's purchase-to-pay chain.
 *
 * An orchestrator and nothing else -- the same shape as `FinanceTab`. It
 * resolves the ERP scope, translates the shell's filters into the wire
 * vocabulary once, and lays the bands out; every figure is built inside the band
 * that shows it.
 *
 * ## The order, which is the design
 *
 *   1. `ProcurementHeaderBar`    -- who, which book, open commitment, and the
 *                                   New / Go to / Reports menus
 *   2. `ProcurementInsightPanel` -- what the figures below mean
 *   3. `ProcurementKpiRail` + `PipelineFlowBand` -- twelve linked numbers, and
 *                                   how far the money has travelled
 *   4. `SpendBand`               -- the trend, and who the spend went to
 *   5. `PriceIntelligenceBand` + `SupplierPayablesBand` -- what prices are
 *                                   doing, and what each supplier is owed
 *   6. `ProcurementActionBand`   -- approvals and your own work, actionable here
 *   7. `AttentionBand`           -- collapsed: what is stuck, on anybody
 *
 * ## Permissions
 *
 * Every band mounts only if the manifest named its widget, so a figure the
 * caller may not see never has its query fired. The one client-side check is
 * for ACTIONS -- other modules' create modals and pages -- which the manifest
 * knows nothing about; one bulk request answers all of them.
 *
 * ## The two periods
 *
 * Every figure follows the shell's period, as on every other tab. The trend
 * chart alone takes a trailing window (`?trend=6|12|24` months ending where the
 * period ends), because a one-month period is one bar.
 */

const BlockingCard = ({ icon, title, children }) => (
  <Card className="border-warning-subtle bg-warning-subtle">
    <CardBody className="d-flex align-items-start gap-2">
      <IconifyIcon icon={icon} className="text-warning-emphasis fs-20 flex-shrink-0" />
      <div style={{ fontSize: '0.8rem' }}>
        <div className="fw-semibold text-warning-emphasis">{title}</div>
        <div className="text-body-secondary mt-1">{children}</div>
      </div>
    </CardBody>
  </Card>
)

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const ProcurementTab = ({ tab, filters, queryParams, user, approvals }) => {
  const widgets = useWidgetMap(tab)
  const erp = useErpScope()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [action, setAction] = useState(null)

  const { filters: erpFilters, unmapped } = useMemo(() => erp.translate(filters), [erp, filters])
  const companyId = erpFilters.company || ''

  const params = useMemo(() => ({
    company_id: companyId,
    date_from: queryParams?.date_from,
    date_to: queryParams?.date_to,
  }), [companyId, queryParams?.date_from, queryParams?.date_to])

  const trendMonths = TREND_MONTHS.includes(searchParams.get('trend')) ? searchParams.get('trend') : '12'
  const trendParams = useMemo(() => {
    const end = queryParams?.date_to ? new Date(`${queryParams.date_to}T00:00:00`) : new Date()
    const start = new Date(end.getFullYear(), end.getMonth() - (Number(trendMonths) - 1), 1)
    return { company_id: companyId, date_from: iso(start), date_to: iso(end) }
  }, [companyId, queryParams?.date_to, trendMonths])

  const setTrendMonths = useCallback((months) => {
    const next = new URLSearchParams(searchParams.toString())
    next.set('trend', months)
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }, [router, pathname, searchParams])

  // The manifest's filter vocabulary, for exports -- never the shell's `filters`,
  // which carry HRM's integer company id that ERP answers with a 400.
  const exportFilters = useMemo(() => ({
    company: companyId,
    date_range: { from: queryParams?.date_from, to: queryParams?.date_to },
  }), [companyId, queryParams?.date_from, queryParams?.date_to])

  const procurement = useProcurementData(widgets, params, trendParams)

  // The committed tile's delta. One extra request against a closed window,
  // never polled, and cached server-side like the current one.
  const previous = useMemo(() => previousRange(params.date_from, params.date_to), [params.date_from, params.date_to])
  const previousSummary = useProcurementQuery(
    widgets, 'procurement.summary',
    { ...params, date_from: previous.from, date_to: previous.to },
    {
      enabled: Boolean(previous.from && widgets['procurement.summary'] && companyId),
      refreshSeconds: 0,
      refreshOnFocus: false,
    })

  const { permissions: grants, loading: grantsLoading } = useBulkPagePermissions(
    GRANTS_CONFIG, filters?.company || null)

  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/analytics/procurement/')
    Object.values(procurement).forEach((query) => query.refresh?.())
  }, [procurement])

  const anyRefreshing = Object.values(procurement).some((query) => query.isRefreshing)
  const period = { from: params.date_from, to: params.date_to }
  const periodLabel = params.date_from && params.date_to ? `${params.date_from} – ${params.date_to}` : ''
  const closeAction = useCallback(() => setAction(null), [])

  if (!erp.isReady) {
    return (
      <WidgetBoundary status={erp.status === 'ready' ? 'loading' : erp.status}
                      error={erp.error} onRetry={erp.refetch} minHeight={220} />
    )
  }

  if (unmapped.includes('company')) {
    return (
      <BlockingCard icon="solar:link-broken-broken" title="This company is not known to the ERP service">
        It exists in HR but has no ERP counterpart yet, so its purchase orders cannot be
        resolved. This usually means the company snapshot has not synced.
      </BlockingCard>
    )
  }

  if (!companyId) {
    return (
      <BlockingCard icon="solar:buildings-3-broken" title="Choose a company to see its purchasing">
        Orders, receipts and payables belong to one company; two cannot be added together.
      </BlockingCard>
    )
  }

  const hasPrices = Boolean(widgets['procurement.prices'])
  const hasPayables = Boolean(widgets['procurement.payables'])

  return (
    <>
      <ProcurementHeaderBar
        tab={tab}
        exportFilters={exportFilters}
        user={user}
        summary={procurement.summary.data}
        period={periodLabel}
        refreshing={anyRefreshing}
        onRefresh={refreshAll}
        grants={grants}
        grantsLoading={grantsLoading}
        onAction={setAction}
        companyId={companyId}
      />

      <ProcurementInsightPanel procurement={procurement} companyId={companyId} />

      {widgets['procurement.summary'] && (
        <Row className="g-3 mb-3">
          <Col xs={12} xl={7}>
            <ProcurementKpiRail procurement={procurement} previousSummary={previousSummary.data}
                                companyId={companyId} period={period} />
          </Col>
          <Col xs={12} xl={5}>
            <PipelineFlowBand query={procurement.summary} widget={widgets['procurement.summary']}
                              exportFilters={exportFilters} companyId={companyId} period={period} />
          </Col>
        </Row>
      )}

      <SpendBand
        series={procurement.series}
        summary={procurement.summary}
        seriesWidget={widgets['procurement.series']}
        summaryWidget={widgets['procurement.summary']}
        exportFilters={exportFilters}
        companyId={companyId}
        period={period}
        trendMonths={trendMonths}
        onTrendMonths={setTrendMonths}
      />

      {(hasPrices || hasPayables) && (
        <Row className="g-3 mb-3">
          {hasPrices && (
            <Col xs={12} xl={hasPayables ? 7 : 12}>
              <PriceIntelligenceBand query={procurement.prices} widget={widgets['procurement.prices']}
                                     exportFilters={exportFilters} companyId={companyId}
                                     canViewHistory={Boolean(grants?.['purchase-order']?.view)} />
            </Col>
          )}
          {hasPayables && (
            <Col xs={12} xl={hasPrices ? 5 : 12}>
              <SupplierPayablesBand query={procurement.payables} widget={widgets['procurement.payables']}
                                    exportFilters={exportFilters} companyId={companyId}
                                    canPay={canDo(grants, 'create_payment')} onAction={setAction} />
            </Col>
          )}
        </Row>
      )}

      <ProcurementActionBand
        approvals={approvals}
        filters={filters}
        query={widgets['procurement.work'] ? procurement.work : null}
        companyId={companyId}
        grants={grants}
        onAction={setAction}
      />

      {widgets['procurement.attention'] && (
        <AttentionBand query={procurement.attention} widget={widgets['procurement.attention']}
                       exportFilters={exportFilters} companyId={companyId} />
      )}

      <ProcurementActionModals action={action} companyId={companyId} onClose={closeAction} />
    </>
  )
}

export default ProcurementTab
