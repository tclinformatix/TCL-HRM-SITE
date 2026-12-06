'use client';

import { useMemo, useState } from 'react';
import { Card, CardBody, Col, Nav, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { IconifyIcon, SmoothCollapse } from '@/core';
import { itemApi } from '../utils/itemApi';

const ItemSummarySection = ({ companyId, open = true, onCategorySelect }) => {
  const [activeAlertTab, setActiveAlertTab] = useState('low-stock');
  const [hoveredId, setHoveredId] = useState(null);

  const enabled = Boolean(companyId && open);

  const { data: distribution = null, isLoading: distLoading } = useQuery({
    queryKey: ['item-analytics-dist', companyId],
    queryFn: () => itemApi.getItemTypeDistribution(companyId).catch(() => null),
    enabled,
    staleTime: 60 * 1000,
  });

  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ['item-analytics-categories', companyId],
    queryFn: async () => {
      const res = await itemApi.getCategorySummary(companyId).catch(() => []);
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled,
    staleTime: 60 * 1000,
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ['item-analytics-low-stock', companyId],
    queryFn: async () => {
      const res = await itemApi.getLowStock(companyId).catch(() => []);
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled,
    staleTime: 60 * 1000,
  });

  const { data: reorders = [] } = useQuery({
    queryKey: ['item-analytics-reorders', companyId],
    queryFn: async () => {
      const res = await itemApi.getReorderSuggestions(companyId).catch(() => []);
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled,
    staleTime: 60 * 1000,
  });

  const topCategories = useMemo(() => {
    if (!categories.length) return [];
    return [...categories]
      .sort((a, b) => (b.total_items || 0) - (a.total_items || 0))
      .slice(0, 5);
  }, [categories]);

  const maxCategoryItems = useMemo(() => {
    if (!topCategories.length) return 1;
    return Math.max(...topCategories.map((c) => c.total_items || 0), 1);
  }, [topCategories]);

  if (!companyId) return null;

  const loading = (distLoading || catLoading) && !distribution && categories.length === 0;
  const total = distribution?.total_items || 0;
  const stock = distribution?.stock_items || 0;
  const service = distribution?.service_items || 0;
  const special = (distribution?.producible_items || 0) + (distribution?.tool_items || 0);

  const stockPct = total ? ((stock / total) * 100).toFixed(1) : '0.0';
  const servicePct = total ? ((service / total) * 100).toFixed(1) : '0.0';
  const specialPct = total ? ((special / total) * 100).toFixed(1) : '0.0';

  return (
    <SmoothCollapse in={open}>
      <div className="item-analytics-dashboard mb-3">
        {loading ? (
          <div className="d-flex justify-content-center align-items-center py-4 mb-3">
            <Spinner animation="border" size="sm" variant="primary" className="me-2" />
            <span className="fs-13 text-muted fw-medium">Loading Summary Analytics…</span>
          </div>
        ) : (
          <>
            <Row className="mb-3 g-3">
              <Col xs={12} sm={6} lg={3}>
                <Card className="border h-100 rounded-3">
                  <CardBody className="p-3 d-flex align-items-center justify-content-between">
                    <div className="flex-grow-1 me-2">
                      <div className="text-muted fs-11 fw-semibold text-uppercase">Total Items</div>
                      <div className="fs-22 fw-bold text-body mt-1">{total.toLocaleString()}</div>
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-10 mt-1">
                        100% catalog
                      </span>
                    </div>
                    <div className="bg-primary-subtle text-primary rounded-3 p-2 d-flex">
                      <IconifyIcon icon="solar:box-bold-duotone" className="fs-22" />
                    </div>
                  </CardBody>
                </Card>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Card className="border h-100 rounded-3">
                  <CardBody className="p-3 d-flex align-items-center justify-content-between">
                    <div className="flex-grow-1 me-2">
                      <div className="text-muted fs-11 fw-semibold text-uppercase">Stock Items</div>
                      <div className="fs-22 fw-bold text-success mt-1">{stock.toLocaleString()}</div>
                      <span className="badge bg-success-subtle text-success border border-success-subtle fs-10 mt-1">
                        {stockPct}% of total
                      </span>
                    </div>
                    <div className="bg-success-subtle text-success rounded-3 p-2 d-flex">
                      <IconifyIcon icon="solar:archive-check-bold-duotone" className="fs-22" />
                    </div>
                  </CardBody>
                </Card>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Card className="border h-100 rounded-3">
                  <CardBody className="p-3 d-flex align-items-center justify-content-between">
                    <div className="flex-grow-1 me-2">
                      <div className="text-muted fs-11 fw-semibold text-uppercase">
                        Service Items
                      </div>
                      <div className="fs-22 fw-bold text-warning mt-1">
                        {service.toLocaleString()}
                      </div>
                      <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-10 mt-1">
                        {servicePct}% of total
                      </span>
                    </div>
                    <div className="bg-warning-subtle text-warning rounded-3 p-2 d-flex">
                      <IconifyIcon icon="solar:bolt-circle-bold-duotone" className="fs-22" />
                    </div>
                  </CardBody>
                </Card>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Card className="border h-100 rounded-3">
                  <CardBody className="p-3 d-flex align-items-center justify-content-between">
                    <div className="flex-grow-1 me-2">
                      <div className="text-muted fs-11 fw-semibold text-uppercase">
                        Producible &amp; Tools
                      </div>
                      <div className="fs-22 fw-bold text-info mt-1">{special.toLocaleString()}</div>
                      <span className="badge bg-info-subtle text-info border border-info-subtle fs-10 mt-1">
                        {specialPct}% of total
                      </span>
                    </div>
                    <div className="bg-info-subtle text-info rounded-3 p-2 d-flex">
                      <IconifyIcon icon="solar:shield-check-bold-duotone" className="fs-22" />
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            <Row className="g-3">
              <Col xs={12} md={6}>
                <Card className="border h-100 rounded-3">
                  <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <h6 className="fs-14 fw-bold text-body mb-0 d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon="solar:pie-chart-2-bold-duotone"
                          className="text-primary fs-18"
                        />
                        Top Categories
                      </h6>
                      <span className="text-muted fs-11">
                        Top {topCategories.length} by volume
                      </span>
                    </div>

                    {topCategories.length === 0 ? (
                      <div className="text-center text-muted fs-12 py-4">
                        No categories summary found.
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {topCategories.map((cat) => {
                          const progressVal = cat.total_items
                            ? (cat.total_items / maxCategoryItems) * 100
                            : 0;
                          const isHovered = hoveredId === cat.category_id;
                          return (
                            <div
                              key={cat.category_id}
                              onClick={() => onCategorySelect?.(cat.category_id)}
                              onMouseEnter={() => setHoveredId(cat.category_id)}
                              onMouseLeave={() => setHoveredId(null)}
                              className="p-2 rounded-2 border border-transparent"
                              style={{ cursor: 'pointer' }}
                            >
                              <div className="d-flex justify-content-between align-items-center fs-12 fw-medium mb-1">
                                <span
                                  className={`text-truncate ${isHovered ? 'text-primary fw-bold' : 'text-body'}`}
                                >
                                  {cat.category_name}
                                </span>
                                <span className="text-muted fs-11">
                                  <strong className="text-body font-monospace">
                                    {cat.total_items}
                                  </strong>{' '}
                                  items ({cat.active_items} active)
                                </span>
                              </div>
                              <div className="progress" style={{ height: 5 }}>
                                <div
                                  className="progress-bar bg-primary"
                                  role="progressbar"
                                  style={{ width: `${progressVal}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardBody>
                </Card>
              </Col>

              <Col xs={12} md={6}>
                <Card className="border h-100 rounded-3">
                  <CardBody className="p-3 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                      <h6 className="fs-14 fw-bold text-body m-0 d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon="solar:bell-bold-duotone"
                          className="text-danger fs-18"
                        />
                        Stock Alert Center
                      </h6>
                      <Nav
                        variant="pills"
                        activeKey={activeAlertTab}
                        onSelect={(k) => setActiveAlertTab(k || 'low-stock')}
                        className="fs-12"
                      >
                        <Nav.Item>
                          <Nav.Link eventKey="low-stock" className="py-1 px-2">
                            Low Stock ({lowStock.length})
                          </Nav.Link>
                        </Nav.Item>
                        <Nav.Item>
                          <Nav.Link eventKey="reorders" className="py-1 px-2">
                            Reorders ({reorders.length})
                          </Nav.Link>
                        </Nav.Item>
                      </Nav>
                    </div>

                    <div
                      className="flex-grow-1"
                      style={{ maxHeight: 240, overflowY: 'auto' }}
                    >
                      {activeAlertTab === 'low-stock' ? (
                        lowStock.length === 0 ? (
                          <div className="text-center text-muted fs-12 py-4">
                            No low stock items detected.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {lowStock.slice(0, 5).map((item) => (
                              <div
                                key={item.item_id}
                                className="border rounded-2 p-2 px-3 d-flex align-items-center justify-content-between gap-2"
                              >
                                <div className="text-truncate">
                                  <span className="fs-12 fw-bold text-body d-block text-truncate">
                                    {item.name}
                                  </span>
                                  <span className="fs-11 text-muted d-block">
                                    SKU:{' '}
                                    <strong className="text-body font-monospace">
                                      {item.sku}
                                    </strong>{' '}
                                    | Avail:{' '}
                                    <span className="text-danger fw-semibold">
                                      {item.available_qty} {item.base_uom_symbol}
                                    </span>{' '}
                                    | Min: {item.min_stock_level} {item.base_uom_symbol}
                                  </span>
                                </div>
                                <span className="badge bg-danger-subtle text-danger font-monospace">
                                  Shortfall: {item.shortfall}
                                </span>
                              </div>
                            ))}
                          </div>
                        )
                      ) : reorders.length === 0 ? (
                        <div className="text-center text-muted fs-12 py-4">
                          No reorder suggestions available.
                        </div>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {reorders.slice(0, 5).map((item) => (
                            <div
                              key={item.item_id}
                              className="border rounded-2 p-2 px-3 d-flex align-items-center justify-content-between gap-2"
                            >
                              <div className="text-truncate">
                                <span className="fs-12 fw-bold text-body d-block text-truncate">
                                  {item.name}
                                </span>
                                <span className="fs-11 text-muted d-block">
                                  SKU:{' '}
                                  <strong className="text-body font-monospace">{item.sku}</strong>{' '}
                                  | Avail:{' '}
                                  <span className="text-warning fw-semibold">
                                    {item.available_qty} {item.base_uom_symbol}
                                  </span>{' '}
                                  | Reorder: {item.reorder_qty}
                                </span>
                              </div>
                              <span className="badge bg-warning-subtle text-warning font-monospace">
                                Suggest: {item.suggested_order_qty}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </>
        )}
      </div>
    </SmoothCollapse>
  );
};

export default ItemSummarySection;
