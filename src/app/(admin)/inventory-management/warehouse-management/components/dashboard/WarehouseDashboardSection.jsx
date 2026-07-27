'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col, Card, CardBody, Collapse, Alert, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { warehouseDashboardApi } from '../../utils/warehouseDashboardApi'
import StatTile from './StatTile'
import StockStatusDonut from './StockStatusDonut'
import MovementTrendChart from './MovementTrendChart'
import RankedBarChart from './RankedBarChart'
import AlertsPanel from './AlertsPanel'
import RecentMovementsList from './RecentMovementsList'
import QuickActionsBar from './QuickActionsBar'
import { fmtMoney, fmtInt, balanceHref, usePersistedCollapse } from './dashboardHelpers'

/**
 * WarehouseDashboardSection — the company-wide inventory overview rendered above
 * the warehouse list. One call to /inventory-dashboard/company-summary drives all
 * KPIs, charts, warnings, the movement trend, recent activity and the action queue.
 * Collapsible (persisted) so it never permanently buries the warehouse list below.
 */
const WarehouseDashboardSection = ({ company }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [open, toggleOpen] = usePersistedCollapse('inv-dash-company', false)

  const companyQS = company ? `?company=${company}` : ''

  const load = useCallback(async (companyId) => {
    if (!companyId) { setData(null); return }
    setLoading(true)
    try {
      const res = await warehouseDashboardApi.getCompanySummary(companyId)
      setData(res)
    } catch (err) {
      showToast(err.message || 'Failed to load inventory dashboard.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(company) }, [company, load])

  if (!company) return null

  const k = data?.kpis || {}
  const gl = data?.gl_reconciliation
  const aq = data?.action_queue || {}

  const topWarehouses = (data?.top_warehouses || []).map((w) => ({ label: w.warehouse_name, value: w.value }))
  const topCategories = (data?.top_categories || []).map((c) => ({ label: c.category, value: c.value }))

  const queueTiles = [
    { label: 'Pending GRNs', value: aq.pending_grn, icon: 'solar:box-broken', variant: 'primary', href: `/inventory-management/manage-meterials-received${companyQS}` },
    { label: 'Open QC', value: aq.pending_qc, icon: 'solar:clipboard-check-broken', variant: 'info', href: `/inventory-management/qc-inspection${companyQS}` },
    { label: 'Pending Transfers', value: aq.pending_transfer, icon: 'solar:transfer-horizontal-broken', variant: 'warning', href: `/inventory-management/stock-transfer${companyQS}` },
    { label: 'Draft Adjustments', value: aq.pending_adjustment, icon: 'solar:tuning-2-broken', variant: 'secondary', href: `/inventory-management/stock-adjustment${companyQS}` },
    { label: 'Pending Issues', value: aq.pending_issue, icon: 'solar:export-broken', variant: 'danger', href: `/inventory-management/material-issue${companyQS}` },
  ]

  return (
    <Card className="border shadow-sm rounded-4 mb-3">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      <CardBody className="p-3">
        {/* Header / toggle */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-soft-primary p-2 rounded-3 text-primary d-flex">
              <IconifyIcon icon="solar:chart-square-bold" className="fs-22" />
            </div>
            <div className="min-w-0">
              <h5 className="mb-0 fw-bold text-dark text-truncate" style={{ fontFamily: 'Outfit, sans-serif' }}>Inventory Overview</h5>
              <small className="text-muted d-none d-sm-block">Company-wide stock position, warnings & activity</small>
            </div>
          </div>
          <button className="btn btn-sm btn-soft-secondary rounded-3 d-inline-flex align-items-center gap-1 flex-shrink-0" onClick={toggleOpen}>
            <IconifyIcon icon={open ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'} className="fs-16" />
            <span className="d-none d-sm-inline">{open ? 'Collapse' : 'Show dashboard'}</span>
          </button>
        </div>

        <Collapse in={open}>
          <div>
            {loading && !data ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border spinner-border-sm me-2" role="status" /> Loading inventory dashboard…
              </div>
            ) : data ? (
              <>
                {/* GL recon banner */}
                {gl && gl.reconciled === false && (
                  <Alert variant="danger" className="d-flex align-items-center justify-content-between p-3 mb-3 border-0 shadow-sm rounded-4">
                    <div className="d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:danger-broken" className="fs-24 text-danger" />
                      <div>
                        <strong className="fs-14 text-dark">GL Reconciliation Mismatch</strong>
                        <div className="fs-12 text-muted mt-1">Subledger vs GL difference: <strong>{fmtMoney(gl.difference)}</strong></div>
                      </div>
                    </div>
                    <Badge bg="danger" className="fw-bold">OUT OF BALANCE</Badge>
                  </Alert>
                )}

                {/* KPI hero + tiles */}
                <Row className="g-3 mb-3">
                  <Col xl={4} md={12}>
                    <Card className="border shadow-none rounded-4 h-100" style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.10) 0%, rgba(99,102,241,0.04) 100%)' }}>
                      <CardBody className="p-3 p-md-4 d-flex align-items-center justify-content-between gap-2">
                        <div className="min-w-0">
                          <span className="text-muted fs-11 text-uppercase fw-bold" style={{ letterSpacing: '0.06em' }}>Total Inventory Value</span>
                          <h2 className="mb-0 mt-1 fw-bold text-primary font-monospace text-truncate" style={{ fontSize: 'clamp(1.4rem, 4vw, 1.9rem)', fontFamily: 'Outfit, sans-serif' }} title={fmtMoney(k.total_value)}>{fmtMoney(k.total_value)}</h2>
                          <span className="text-muted fs-12 d-block mt-1">{fmtInt(k.distinct_items)} items in stock across {fmtInt(k.warehouse_active)} active warehouses</span>
                        </div>
                        <div className="bg-soft-primary rounded-4 d-none d-sm-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 56, height: 56 }}>
                          <IconifyIcon icon="solar:wallet-money-bold" className="fs-32 text-primary" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col xl={8} md={12}>
                    <Row className="g-3 h-100">
                      <Col xs={6} lg={3}><StatTile label="Items in Stock" value={fmtInt(k.distinct_items)} icon="solar:box-broken" variant="info" sub="distinct SKUs" href={balanceHref(company, { hasStock: true })} /></Col>
                      <Col xs={6} lg={3}><StatTile label="Warehouses" value={fmtInt(k.warehouse_total)} icon="solar:garage-broken" variant="primary" sub={`${fmtInt(k.warehouse_active)} active`} href={`/inventory-management/warehouse-management${companyQS}`} /></Col>
                      <Col xs={6} lg={3}><StatTile label="Low Stock" value={fmtInt(k.low_stock_count)} icon="solar:danger-triangle-broken" variant="warning" sub={`${fmtInt(k.out_of_stock_count)} out of stock`} href={balanceHref(company, { status: 'AVAILABLE' })} /></Col>
                      <Col xs={6} lg={3}><StatTile label="Quarantine Value" value={fmtMoney(k.quarantine_value)} icon="solar:hourglass-broken" variant="danger" sub={`${fmtInt(k.quarantine_lines)} lines held`} href={balanceHref(company, { status: 'QUARANTINE' })} /></Col>
                    </Row>
                  </Col>
                </Row>

                {/* Status + trend */}
                <Row className="g-3 mb-3">
                  <Col lg={4}><StockStatusDonut byStatus={data.by_status} /></Col>
                  <Col lg={8}><MovementTrendChart trend={data.movement_trend} title="Inbound vs Outbound Value (6 mo)" /></Col>
                </Row>

                {/* Distributions */}
                <Row className="g-3 mb-3">
                  <Col lg={6}><RankedBarChart title="Top Warehouses by Value" icon="solar:garage-broken" data={topWarehouses} color="#4f46e5" /></Col>
                  <Col lg={6}><RankedBarChart title="Top Categories by Value" icon="solar:widget-4-broken" data={topCategories} color="#8b5cf6" /></Col>
                </Row>

                {/* Alerts + recent activity */}
                <Row className="g-3 mb-3">
                  <Col lg={5}>
                    <AlertsPanel
                      kpis={k}
                      lowStockItems={data.low_stock_preview}
                      companyId={company}
                      reorderHref={`/inventory-management/item${companyQS}`}
                    />
                  </Col>
                  <Col lg={7}><RecentMovementsList movements={data.recent_movements} /></Col>
                </Row>

                {/* Action queue */}
                <Row className="g-2 g-md-3 mb-3">
                  {queueTiles.map((q) => (
                    <Col key={q.label} xs={6} md={4} xl>
                      <StatTile label={q.label} value={fmtInt(q.value)} icon={q.icon} variant={q.variant} href={q.href} compact />
                    </Col>
                  ))}
                </Row>

                {/* Quick actions */}
                <QuickActionsBar company={company} />
              </>
            ) : (
              <div className="text-center py-5 text-muted">Select a company to load the inventory dashboard.</div>
            )}
          </div>
        </Collapse>
      </CardBody>
    </Card>
  )
}

export default WarehouseDashboardSection
