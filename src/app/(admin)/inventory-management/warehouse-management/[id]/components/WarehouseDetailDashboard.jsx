'use client';

import Link from 'next/link';
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { IconifyIcon } from '@/core';
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection';
import { warehouseDashboardApi } from '../../utils/warehouseDashboardApi';
import StatTile from '../../components/dashboard/StatTile';
import StockStatusDonut from '../../components/dashboard/StockStatusDonut';
import MovementTrendChart from '../../components/dashboard/MovementTrendChart';
import AlertsPanel from '../../components/dashboard/AlertsPanel';
import RecentMovementsList from '../../components/dashboard/RecentMovementsList';
import QuickActionsBar from '../../components/dashboard/QuickActionsBar';
import {
  fmtMoney,
  fmtInt,
  fmtQty,
  STATUS_META,
  balanceHref,
} from '../../components/dashboard/dashboardHelpers';

const WarehouseDetailDashboard = ({ company, warehouseId }) => {
  const companyQS = company ? `?company=${encodeURIComponent(company)}` : '';

  const { data = null, isLoading: loading } = useQuery({
    queryKey: ['warehouse-detail-dashboard', company, warehouseId],
    queryFn: () => warehouseDashboardApi.getWarehouseSummary(company, warehouseId),
    enabled: Boolean(company && warehouseId),
    staleTime: 60 * 1000,
  });

  if (!company || !warehouseId) return null;

  const k = data?.kpis || {};
  const binPct = k.bin_total > 0 ? Math.round((k.bins_with_stock / k.bin_total) * 100) : 0;
  const pd = data?.pending_docs || {};

  return (
    <CollapsibleDashboardSection
      title="Warehouse Insights"
      subtitle="Stock position, warnings, bins & recent activity"
      icon="solar:chart-square-bold"
      iconVariant="primary"
      storageKey="inv-dash-warehouse"
      defaultOpen={true}
      loading={loading && !data}
      loadingText="Loading warehouse insights…"
    >
      {data && (
        <>
          <Row className="g-3 mb-3">
            <Col xs={6} xl={3}>
              <StatTile
                label="Stock Value"
                value={fmtMoney(k.total_value)}
                icon="solar:wallet-money-broken"
                variant="primary"
                sub={`${fmtQty(k.total_quantity)} total qty`}
                href={balanceHref(company, { warehouse: warehouseId, hasStock: true })}
              />
            </Col>
            <Col xs={6} xl={3}>
              <StatTile
                label="Items Held"
                value={fmtInt(k.distinct_items)}
                icon="solar:box-broken"
                variant="info"
                sub="distinct SKUs"
                href={balanceHref(company, { warehouse: warehouseId, hasStock: true })}
              />
            </Col>
            <Col xs={6} xl={3}>
              <StatTile
                label="Bins Used"
                value={`${fmtInt(k.bins_with_stock)} / ${fmtInt(k.bin_total)}`}
                icon="solar:map-point-broken"
                variant="secondary"
                sub={`${binPct}% utilized`}
              />
            </Col>
            <Col xs={6} xl={3}>
              <StatTile
                label="Low Stock"
                value={fmtInt(k.low_stock_count)}
                icon="solar:danger-triangle-broken"
                variant="warning"
                sub={`${fmtInt(k.quarantine_lines)} in quarantine`}
                href={balanceHref(company, { status: 'AVAILABLE', warehouse: warehouseId })}
              />
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col lg={4}>
              <StockStatusDonut byStatus={data.by_status} title="Status Split (this warehouse)" />
            </Col>
            <Col lg={8}>
              <MovementTrendChart
                trend={data.movement_trend}
                title="Warehouse Movement Trend (6 mo)"
              />
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col lg={5}>
              <Card className="border shadow-none rounded-4 h-100">
                <CardBody className="p-4">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <IconifyIcon
                      icon="solar:map-point-wave-broken"
                      className="text-primary fs-20"
                    />
                    <h5 className="card-title fw-bold text-dark mb-0">Bin Utilization</h5>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">
                      {fmtInt(k.bins_with_stock)} of {fmtInt(k.bin_total)} bins hold stock
                    </span>
                    <span className="fw-bold text-primary">{binPct}%</span>
                  </div>
                  <div className="progress rounded-pill" style={{ height: 10 }}>
                    <div
                      className="progress-bar bg-primary"
                      role="progressbar"
                      style={{ width: `${binPct}%` }}
                    />
                  </div>

                  <div className="d-flex flex-column gap-2 mt-4">
                    {[
                      {
                        label: 'Pending GRNs',
                        value: pd.pending_grn,
                        icon: 'solar:box-broken',
                        variant: 'primary',
                      },
                      {
                        label: 'Incoming Transfers',
                        value: pd.pending_transfer_in,
                        icon: 'solar:login-3-broken',
                        variant: 'info',
                      },
                      {
                        label: 'Outgoing Transfers',
                        value: pd.pending_transfer_out,
                        icon: 'solar:logout-3-broken',
                        variant: 'warning',
                      },
                      {
                        label: 'Draft Adjustments',
                        value: pd.pending_adjustment,
                        icon: 'solar:tuning-2-broken',
                        variant: 'secondary',
                      },
                      {
                        label: 'Pending Issues',
                        value: pd.pending_issue,
                        icon: 'solar:export-broken',
                        variant: 'danger',
                      },
                    ].map((r) => (
                      <div
                        key={r.label}
                        className="d-flex align-items-center justify-content-between p-2 rounded-3 border"
                      >
                        <span
                          className="d-flex align-items-center gap-2 text-dark"
                          style={{ fontSize: '0.82rem' }}
                        >
                          <IconifyIcon icon={r.icon} className={`text-${r.variant} fs-18`} />{' '}
                          {r.label}
                        </span>
                        <Badge
                          bg={`${r.variant}-subtle`}
                          className={`text-${r.variant}-emphasis fw-bold`}
                        >
                          {fmtInt(r.value)}
                        </Badge>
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

          <Row className="g-3 mb-3">
            <Col lg={5}>
              <Card className="border shadow-none rounded-4 h-100">
                <CardBody className="p-3 p-md-4 d-flex flex-column">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <IconifyIcon
                      icon="solar:shield-warning-broken"
                      className="text-warning fs-20"
                    />
                    <h5 className="card-title fw-bold text-dark mb-0">
                      Quarantine &amp; Rejected
                    </h5>
                  </div>
                  {data.held_items && data.held_items.length > 0 ? (
                    <div
                      className="d-flex flex-column gap-2 flex-grow-1"
                      style={{ maxHeight: 320, overflowY: 'auto' }}
                    >
                      {data.held_items.map((h, i) => {
                        const variant = STATUS_META[h.stock_status]?.variant || 'secondary';
                        return (
                          <Link
                            key={`${h.item_sku}-${i}`}
                            href={balanceHref(company, {
                              status: h.stock_status,
                              warehouse: warehouseId,
                            })}
                            className="text-decoration-none d-flex align-items-center justify-content-between p-2 rounded-3 border"
                            title={`View ${STATUS_META[h.stock_status]?.label || h.stock_status} stock`}
                          >
                            <div className="min-w-0">
                              <div
                                className="fw-semibold text-truncate text-dark"
                                style={{ fontSize: '0.8rem' }}
                              >
                                {h.item_name}
                              </div>
                              <div
                                className="text-muted font-monospace"
                                style={{ fontSize: '0.68rem' }}
                              >
                                {h.item_sku}
                              </div>
                            </div>
                            <div className="text-end flex-shrink-0 ms-2">
                              <Badge
                                bg={`${variant}-subtle`}
                                className={`text-${variant}-emphasis`}
                              >
                                {STATUS_META[h.stock_status]?.label || h.stock_status}
                              </Badge>
                              <div
                                className="text-dark fw-semibold mt-1 font-monospace"
                                style={{ fontSize: '0.7rem' }}
                              >
                                {fmtQty(h.quantity)} · {fmtMoney(h.value)}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center text-muted flex-grow-1 d-flex flex-column align-items-center justify-content-center py-4">
                      <IconifyIcon
                        icon="solar:check-circle-broken"
                        className="fs-32 text-success mb-2"
                      />
                      <span className="small">
                        Nothing held — no quarantine or rejected stock.
                      </span>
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
                    <h5 className="card-title fw-bold text-dark mb-0">Top Items by Value</h5>
                  </div>
                  {data.top_items && data.top_items.length > 0 ? (
                    <div className="table-responsive flex-grow-1">
                      <table
                        className="table table-hover align-middle mb-0"
                        style={{ fontSize: '0.82rem' }}
                      >
                        <thead>
                          <tr
                            className="text-muted text-uppercase"
                            style={{ fontSize: '0.68rem' }}
                          >
                            <th className="border-0">Item</th>
                            <th className="border-0 text-end">Qty</th>
                            <th className="border-0 text-end">Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.top_items.map((it, i) => (
                            <tr key={`${it.item_sku}-${i}`}>
                              <td>
                                <div
                                  className="fw-semibold text-dark text-truncate"
                                  style={{ maxWidth: 240 }}
                                >
                                  {it.item_name}
                                </div>
                                <div
                                  className="text-muted font-monospace"
                                  style={{ fontSize: '0.68rem' }}
                                >
                                  {it.item_sku}
                                </div>
                              </td>
                              <td className="text-end font-monospace">{fmtQty(it.quantity)}</td>
                              <td className="text-end font-monospace text-dark fw-semibold">
                                {fmtMoney(it.value)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center text-muted small flex-grow-1 d-flex align-items-center justify-content-center py-4">
                      No stock on hand in this warehouse.
                    </div>
                  )}
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col xs={12}>
              <RecentMovementsList
                movements={data.recent_movements}
                title="Recent Movements (this warehouse)"
                showWarehouse={false}
              />
            </Col>
          </Row>
          <QuickActionsBar company={company} title="Warehouse Actions" />
        </>
      )}
    </CollapsibleDashboardSection>
  );
};

export default WarehouseDetailDashboard;
