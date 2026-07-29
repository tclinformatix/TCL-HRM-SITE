'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Row, Col, Card, CardBody, Badge, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { warehouseDashboardApi } from '../../utils/warehouseDashboardApi'
import StatTile from '../../components/dashboard/StatTile'
import StockStatusDonut from '../../components/dashboard/StockStatusDonut'
import MovementTrendChart from '../../components/dashboard/MovementTrendChart'
import AlertsPanel from '../../components/dashboard/AlertsPanel'
import RecentMovementsList from '../../components/dashboard/RecentMovementsList'
import QuickActionsBar from '../../components/dashboard/QuickActionsBar'
import { fmtMoney, fmtInt, fmtQty, STATUS_META, balanceHref, usePersistedCollapse } from '../../components/dashboard/dashboardHelpers'

/**
 * WarehouseDetailDashboard — the decision panel at the top of a warehouse's detail
 * page. One call to /inventory-dashboard/warehouse-summary drives its KPIs, status
 * split, bin usage, low-stock/held-item alerts, top items and recent movements.
 */
const WarehouseDetailDashboard = ({ company, warehouseId }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [open, toggleOpen] = usePersistedCollapse('inv-dash-warehouse', true)

  const companyQS = company ? `?company=${company}` : ''

  const load = useCallback(async () => {
    if (!company || !warehouseId) return
    setLoading(true)
    try {
      const res = await warehouseDashboardApi.getWarehouseSummary(company, warehouseId)
      setData(res)
    } catch (err) {
      showToast(err.message || 'Failed to load warehouse dashboard.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [company, warehouseId])

  useEffect(() => { load() }, [load])

  if (!company || !warehouseId) return null

  if (loading && !data) {
    return (
      <Card className="border shadow-none rounded-4 mb-3">
        <CardBody className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm me-2" role="status" /> Loading warehouse insights…
        </CardBody>
      </Card>
    )
  }
  if (!data) return null

  const k = data.kpis || {}
  const binPct = k.bin_total > 0 ? Math.round((k.bins_with_stock / k.bin_total) * 100) : 0
  const pd = data.pending_docs || {}

  return (
    <div className="mb-3">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* Header / collapse toggle — keeps the warehouse spec + bins reachable */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <div className="bg-soft-primary p-2 rounded-3 text-primary d-flex flex-shrink-0">
            <IconifyIcon icon="solar:chart-square-bold" className="fs-20" />
          </div>
          <div className="min-w-0">
            <h5 className="mb-0 fw-bold text-dark text-truncate" style={{ fontFamily: 'Outfit, sans-serif' }}>Warehouse Insights</h5>
            <small className="text-muted d-none d-sm-block">Stock position, warnings, bins & recent activity</small>
          </div>
        </div>
        <button className="btn btn-sm btn-soft-secondary rounded-3 d-inline-flex align-items-center gap-1 flex-shrink-0" onClick={toggleOpen}>
          <IconifyIcon icon={open ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'} className="fs-16" />
          <span className="d-none d-sm-inline">{open ? 'Collapse' : 'Show insights'}</span>
        </button>
      </div>

      <Collapse in={open}>
        <div>
      {/* KPI tiles */}
      <Row className="g-3 mb-3">
        <Col xs={6} xl={3}><StatTile label="Stock Value" value={fmtMoney(k.total_value)} icon="solar:wallet-money-broken" variant="primary" sub={`${fmtQty(k.total_quantity)} total qty`} href={balanceHref(company, { warehouse: warehouseId, hasStock: true })} /></Col>
        <Col xs={6} xl={3}><StatTile label="Items Held" value={fmtInt(k.distinct_items)} icon="solar:box-broken" variant="info" sub="distinct SKUs" href={balanceHref(company, { warehouse: warehouseId, hasStock: true })} /></Col>
        <Col xs={6} xl={3}><StatTile label="Bins Used" value={`${fmtInt(k.bins_with_stock)} / ${fmtInt(k.bin_total)}`} icon="solar:map-point-broken" variant="secondary" sub={`${binPct}% utilized`} /></Col>
        <Col xs={6} xl={3}><StatTile label="Low Stock" value={fmtInt(k.low_stock_count)} icon="solar:danger-triangle-broken" variant="warning" sub={`${fmtInt(k.quarantine_lines)} in quarantine`} href={balanceHref(company, { status: 'AVAILABLE', warehouse: warehouseId })} /></Col>
      </Row>

      {/* Status donut + movement trend */}
      <Row className="g-3 mb-3">
        <Col lg={4}><StockStatusDonut byStatus={data.by_status} title="Status Split (this warehouse)" /></Col>
        <Col lg={8}><MovementTrendChart trend={data.movement_trend} title="Warehouse Movement Trend (6 mo)" /></Col>
      </Row>

      {/* Bin utilization meter + pending docs */}
      <Row className="g-3 mb-3">
        <Col lg={5}>
          <Card className="border shadow-none rounded-4 h-100">
            <CardBody className="p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <IconifyIcon icon="solar:map-point-wave-broken" className="text-primary fs-20" />
                <h5 className="card-title fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>Bin Utilization</h5>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted small">{fmtInt(k.bins_with_stock)} of {fmtInt(k.bin_total)} bins hold stock</span>
                <span className="fw-bold text-primary">{binPct}%</span>
              </div>
              <div className="progress rounded-pill" style={{ height: 10 }}>
                <div className="progress-bar bg-primary" role="progressbar" style={{ width: `${binPct}%` }} />
              </div>

              <div className="d-flex flex-column gap-2 mt-4">
                {[
                  { label: 'Pending GRNs', value: pd.pending_grn, icon: 'solar:box-broken', variant: 'primary' },
                  { label: 'Incoming Transfers', value: pd.pending_transfer_in, icon: 'solar:login-3-broken', variant: 'info' },
                  { label: 'Outgoing Transfers', value: pd.pending_transfer_out, icon: 'solar:logout-3-broken', variant: 'warning' },
                  { label: 'Draft Adjustments', value: pd.pending_adjustment, icon: 'solar:tuning-2-broken', variant: 'secondary' },
                  { label: 'Pending Issues', value: pd.pending_issue, icon: 'solar:export-broken', variant: 'danger' },
                ].map((r) => (
                  <div key={r.label} className="d-flex align-items-center justify-content-between p-2 rounded-3 border">
                    <span className="d-flex align-items-center gap-2 text-dark" style={{ fontSize: '0.82rem' }}>
                      <IconifyIcon icon={r.icon} className={`text-${r.variant} fs-18`} /> {r.label}
                    </span>
                    <Badge bg={`${r.variant}-subtle`} className={`text-${r.variant}-emphasis fw-bold`}>{fmtInt(r.value)}</Badge>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </Col>

        <Col lg={7}>
          <AlertsPanel
            kpis={k}
            lowStockItems={data.low_stock}
            companyId={company}
            warehouseId={warehouseId}
            reorderHref={`/inventory-management/item${companyQS}`}
          />
        </Col>
      </Row>

      {/* Held items + top items */}
      <Row className="g-3 mb-3">
        <Col lg={5}>
          <Card className="border shadow-none rounded-4 h-100">
            <CardBody className="p-3 p-md-4 d-flex flex-column">
              <div className="d-flex align-items-center gap-2 mb-3">
                <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-20" />
                <h5 className="card-title fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>Quarantine &amp; Rejected</h5>
              </div>
              {data.held_items && data.held_items.length > 0 ? (
                <div className="d-flex flex-column gap-2 flex-grow-1" style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {data.held_items.map((h, i) => {
                    const variant = STATUS_META[h.stock_status]?.variant || 'secondary'
                    return (
                      <Link
                        key={`${h.item_sku}-${i}`}
                        href={balanceHref(company, { status: h.stock_status, warehouse: warehouseId })}
                        className="text-decoration-none d-flex align-items-center justify-content-between p-2 rounded-3 border"
                        title={`View ${STATUS_META[h.stock_status]?.label || h.stock_status} stock`}
                      >
                        <div className="min-w-0">
                          <div className="fw-semibold text-truncate text-dark" style={{ fontSize: '0.8rem' }}>{h.item_name}</div>
                          <div className="text-muted font-monospace" style={{ fontSize: '0.68rem' }}>{h.item_sku}</div>
                        </div>
                        <div className="text-end flex-shrink-0 ms-2">
                          <Badge bg={`${variant}-subtle`} className={`text-${variant}-emphasis`}>
                            {STATUS_META[h.stock_status]?.label || h.stock_status}
                          </Badge>
                          <div className="text-dark fw-semibold mt-1 font-monospace" style={{ fontSize: '0.7rem' }}>{fmtQty(h.quantity)} · {fmtMoney(h.value)}</div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center text-muted flex-grow-1 d-flex flex-column align-items-center justify-content-center py-4">
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-32 text-success mb-2" />
                  <span className="small">Nothing held — no quarantine or rejected stock.</span>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col lg={7}>
          <Card className="border shadow-none rounded-4 h-100">
            <CardBody className="p-3 p-md-4 d-flex flex-column">
              <div className="d-flex align-items-center gap-2 mb-3">
                <IconifyIcon icon="solar:ranking-broken" className="text-primary fs-20" />
                <h5 className="card-title fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>Top Items by Value</h5>
              </div>
              {data.top_items && data.top_items.length > 0 ? (
                <div className="table-responsive flex-grow-1">
                  <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.82rem' }}>
                    <thead>
                      <tr className="text-muted text-uppercase" style={{ fontSize: '0.68rem' }}>
                        <th className="border-0">Item</th>
                        <th className="border-0 text-end">Qty</th>
                        <th className="border-0 text-end">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.top_items.map((it, i) => (
                        <tr key={`${it.item_sku}-${i}`}>
                          <td>
                            <div className="fw-semibold text-dark text-truncate" style={{ maxWidth: 240 }}>{it.item_name}</div>
                            <div className="text-muted font-monospace" style={{ fontSize: '0.68rem' }}>{it.item_sku}</div>
                          </td>
                          <td className="text-end font-monospace">{fmtQty(it.quantity)}</td>
                          <td className="text-end font-monospace text-dark fw-semibold">{fmtMoney(it.value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center text-muted small flex-grow-1 d-flex align-items-center justify-content-center py-4">No stock on hand in this warehouse.</div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Recent movements + quick actions */}
      <Row className="g-3 mb-3">
        <Col xs={12}><RecentMovementsList movements={data.recent_movements} title="Recent Movements (this warehouse)" showWarehouse={false} /></Col>
      </Row>
      <QuickActionsBar company={company} title="Warehouse Actions" />
        </div>
      </Collapse>
    </div>
  )
}

export default WarehouseDetailDashboard
