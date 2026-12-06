'use client';

import { Row, Col, Card, CardBody } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { IconifyIcon, SmoothCollapse } from '@/core';
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection';
import { warehouseDashboardApi } from '../../utils/warehouseDashboardApi';
import StatTile from './StatTile';
import StockStatusDonut from './StockStatusDonut';
import MovementTrendChart from './MovementTrendChart';
import RankedBarChart from './RankedBarChart';
import AlertsPanel from './AlertsPanel';
import RecentMovementsList from './RecentMovementsList';
import QuickActionsBar from './QuickActionsBar';
import GLReconciliationBanner from './GLReconciliationBanner';
import { fmtMoney, fmtInt, balanceHref } from './dashboardHelpers';

/**
 * WarehouseDashboardSection — company-wide inventory overview rendered above
 * the warehouse list. Collapsible so the list stays the focus.
 */
const WarehouseDashboardSection = ({ company, isOpen, onClose }) => {
  const effectiveOpen = isOpen !== undefined ? isOpen : true;
  const companyQS = company ? `?company=${encodeURIComponent(company)}` : '';

  const { data = null, isLoading: loading } = useQuery({
    queryKey: ['warehouse-company-dashboard', company],
    queryFn: () => warehouseDashboardApi.getCompanySummary(company),
    enabled: Boolean(company && effectiveOpen),
    staleTime: 60 * 1000,
  });

  if (!company) return null;

  const k = data?.kpis || {};
  const gl = data?.gl_reconciliation;
  const aq = data?.action_queue || {};

  const topWarehouses = (data?.top_warehouses || []).map((w) => ({
    label: w.warehouse_name,
    value: w.value,
  }));
  const topCategories = (data?.top_categories || []).map((c) => ({
    label: c.category,
    value: c.value,
  }));

  const queueTiles = [
    {
      label: 'Pending GRNs',
      value: aq.pending_grn,
      icon: 'solar:box-broken',
      variant: 'primary',
      href: `/inventory-management/manage-meterials-received${companyQS}`,
    },
    {
      label: 'Open QC',
      value: aq.pending_qc,
      icon: 'solar:clipboard-check-broken',
      variant: 'info',
      href: `/inventory-management/qc-inspection${companyQS}`,
    },
    {
      label: 'Pending Transfers',
      value: aq.pending_transfer,
      icon: 'solar:transfer-horizontal-broken',
      variant: 'warning',
      href: `/inventory-management/stock-transfer${companyQS}`,
    },
    {
      label: 'Draft Adjustments',
      value: aq.pending_adjustment,
      icon: 'solar:tuning-2-broken',
      variant: 'secondary',
      href: `/inventory-management/stock-adjustment${companyQS}`,
    },
    {
      label: 'Pending Issues',
      value: aq.pending_issue,
      icon: 'solar:export-broken',
      variant: 'danger',
      href: `/inventory-management/material-issue${companyQS}`,
    },
    {
      label: 'Open Reconciliations',
      value: aq.open_reconciliations,
      icon: 'solar:scale-broken',
      variant: 'info',
      href: `/inventory-management/gl-reconciliation${companyQS}${companyQS ? '&' : '?'}tab=reconciliations`,
    },
  ];

  return (
    <SmoothCollapse in={effectiveOpen}>
      <CollapsibleDashboardSection
        title="Inventory Overview"
        subtitle="Company-wide stock position, warnings & activity"
        icon="solar:chart-square-bold"
        iconVariant="primary"
        storageKey="inv-dash-company"
        defaultOpen={isOpen !== undefined ? isOpen : false}
        open={isOpen}
        onToggle={onClose}
        headerExtra={
          onClose && (
            <button
              type="button"
              className="btn btn-link p-1 text-muted hover-danger text-decoration-none d-flex align-items-center"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              title="Close Overview"
            >
              <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
            </button>
          )
        }
        loading={loading && !data}
        loadingText="Loading inventory dashboard…"
      >
        {data ? (
          <>
            <GLReconciliationBanner gl={gl} company={company} />

            <Row className="g-3 mb-3">
              <Col xl={4} md={12}>
                <Card className="border shadow-none rounded-4 h-100">
                  <CardBody className="p-3 p-md-4 d-flex align-items-center justify-content-between gap-2">
                    <div className="min-w-0">
                      <span
                        className="text-muted fs-11 text-uppercase fw-bold"
                        style={{ letterSpacing: '0.06em' }}
                      >
                        Total Inventory Value
                      </span>
                      <h2
                        className="mb-0 mt-1 fw-bold text-primary font-monospace text-truncate"
                        style={{ fontSize: 'clamp(1.4rem, 4vw, 1.9rem)' }}
                        title={fmtMoney(k.total_value)}
                      >
                        {fmtMoney(k.total_value)}
                      </h2>
                      <span className="text-muted fs-12 d-block mt-1">
                        {fmtInt(k.distinct_items)} items in stock across{' '}
                        {fmtInt(k.warehouse_active)} active warehouses
                      </span>
                    </div>
                    <div
                      className="bg-primary-subtle border border-primary-subtle text-primary rounded-4 d-none d-sm-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 56, height: 56 }}
                    >
                      <IconifyIcon icon="solar:wallet-money-bold-duotone" className="fs-30" />
                    </div>
                  </CardBody>
                </Card>
              </Col>
              <Col xl={8} md={12}>
                <Row className="g-3 h-100">
                  <Col xs={6} lg={3}>
                    <StatTile
                      label="Items in Stock"
                      value={fmtInt(k.distinct_items)}
                      icon="solar:box-broken"
                      variant="info"
                      sub="distinct SKUs"
                      href={balanceHref(company, { hasStock: true })}
                    />
                  </Col>
                  <Col xs={6} lg={3}>
                    <StatTile
                      label="Warehouses"
                      value={fmtInt(k.warehouse_total)}
                      icon="solar:garage-broken"
                      variant="primary"
                      sub={`${fmtInt(k.warehouse_active)} active`}
                      href={`/inventory-management/warehouse-management${companyQS}`}
                    />
                  </Col>
                  <Col xs={6} lg={3}>
                    <StatTile
                      label="Low Stock"
                      value={fmtInt(k.low_stock_count)}
                      icon="solar:danger-triangle-broken"
                      variant="warning"
                      sub={`${fmtInt(k.out_of_stock_count)} out of stock`}
                      href={balanceHref(company, { status: 'AVAILABLE' })}
                    />
                  </Col>
                  <Col xs={6} lg={3}>
                    <StatTile
                      label="Quarantine Value"
                      value={fmtMoney(k.quarantine_value)}
                      icon="solar:hourglass-broken"
                      variant="danger"
                      sub={`${fmtInt(k.quarantine_lines)} lines held`}
                      href={balanceHref(company, { status: 'QUARANTINE' })}
                    />
                  </Col>
                </Row>
              </Col>
            </Row>

            <Row className="g-3 mb-3">
              <Col lg={4}>
                <StockStatusDonut byStatus={data.by_status} />
              </Col>
              <Col lg={8}>
                <MovementTrendChart
                  trend={data.movement_trend}
                  title="Inbound vs Outbound Value (6 mo)"
                />
              </Col>
            </Row>

            <Row className="g-3 mb-3">
              <Col lg={6}>
                <RankedBarChart
                  title="Top Warehouses by Value"
                  icon="solar:garage-broken"
                  data={topWarehouses}
                  color="#4f46e5"
                />
              </Col>
              <Col lg={6}>
                <RankedBarChart
                  title="Top Categories by Value"
                  icon="solar:widget-4-broken"
                  data={topCategories}
                  color="#8b5cf6"
                />
              </Col>
            </Row>

            <Row className="g-3 mb-3">
              <Col lg={5}>
                <AlertsPanel
                  kpis={k}
                  lowStockItems={data.low_stock_preview}
                  companyId={company}
                  reorderHref={`/inventory-management/item${companyQS}`}
                />
              </Col>
              <Col lg={7}>
                <RecentMovementsList movements={data.recent_movements} />
              </Col>
            </Row>

            <Row className="g-2 g-md-3 mb-3">
              {queueTiles.map((q) => (
                <Col key={q.label} xs={6} md={4} xl>
                  <StatTile
                    label={q.label}
                    value={fmtInt(q.value)}
                    icon={q.icon}
                    variant={q.variant}
                    href={q.href}
                    compact
                  />
                </Col>
              ))}
            </Row>

            <QuickActionsBar company={company} />
          </>
        ) : (
          <div className="text-center py-5 text-muted">
            Select a company to load the inventory dashboard.
          </div>
        )}
      </CollapsibleDashboardSection>
    </SmoothCollapse>
  );
};

export default WarehouseDashboardSection;
