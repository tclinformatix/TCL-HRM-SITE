import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardBody, Col, Row, Nav, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { itemApi } from '../utils/itemApi'

const ItemSummarySection = ({ companyId, onCategorySelect }) => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [distribution, setDistribution] = useState(null)
  const [categories, setCategories] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [reorders, setReorders] = useState([])

  const [activeAlertTab, setActiveAlertTab] = useState('low-stock')
  const [hoveredId, setHoveredId] = useState(null)

  useEffect(() => {
    if (!companyId) return

    const fetchAnalytics = async () => {
      setLoading(true)
      setError(null)
      try {
        const [distRes, catRes, lowRes, reorderRes] = await Promise.all([
          itemApi.getItemTypeDistribution(companyId).catch(() => null),
          itemApi.getCategorySummary(companyId).catch(() => []),
          itemApi.getLowStock(companyId).catch(() => []),
          itemApi.getReorderSuggestions(companyId).catch(() => []),
        ])

        setDistribution(distRes)
        setCategories(catRes || [])
        setLowStock(lowRes || [])
        setReorders(reorderRes || [])
      } catch (err) {
        setError(err.message || 'Failed to fetch item summary analytics.')
      } finally {
        setLoading(false)
      }
    }

    fetchAnalytics()
  }, [companyId])

  // Top 5 categories sorted by total_items
  const topCategories = useMemo(() => {
    if (!categories.length) return []
    return [...categories]
      .sort((a, b) => (b.total_items || 0) - (a.total_items || 0))
      .slice(0, 5)
  }, [categories])

  const maxCategoryItems = useMemo(() => {
    if (!topCategories.length) return 1
    return Math.max(...topCategories.map((c) => c.total_items || 0), 1)
  }, [topCategories])

  if (!companyId) {
    return (
      <div className="alert alert-info text-center fs-13 py-3 mb-4" role="alert">
        Please select a company to view summary analytics.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-4 mb-3">
        <Spinner animation="border" size="sm" variant="primary" className="me-2" />
        <span className="fs-13 text-muted fw-medium">Loading Summary Analytics...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="alert alert-danger fs-13 py-2 px-3 mb-4" role="alert">
        <IconifyIcon icon="solar:danger-broken" className="fs-16 me-1 align-middle" />
        {error}
      </div>
    )
  }

  const total = distribution?.total_items || 0
  const stock = distribution?.stock_items || 0
  const service = distribution?.service_items || 0
  const special = (distribution?.producible_items || 0) + (distribution?.tool_items || 0)

  const stockPct = total ? ((stock / total) * 100).toFixed(1) : '0.0'
  const servicePct = total ? ((service / total) * 100).toFixed(1) : '0.0'
  const specialPct = total ? ((special / total) * 100).toFixed(1) : '0.0'

  return (
    <div className="item-analytics-dashboard mb-3">
      <style>{`
        .item-analytics-dashboard .analytics-stat-card {
          border: 1px solid var(--bs-border-color) !important;
          background: var(--bs-card-bg) !important;
          border-radius: 12px;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .item-analytics-dashboard .analytics-stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.12);
        }
        .item-analytics-dashboard .analytics-icon-wrap {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .item-analytics-dashboard .progress-subtle {
          background-color: rgba(148, 163, 184, 0.15);
          border-radius: 999px;
          overflow: hidden;
        }
        .item-analytics-dashboard .category-row-btn {
          padding: 8px 10px;
          border-radius: 8px;
          transition: all 0.2s ease;
          border: 1px solid transparent;
        }
        .item-analytics-dashboard .category-row-btn:hover {
          background: var(--bs-tertiary-bg);
          border-color: var(--bs-border-color);
        }
        .item-analytics-dashboard .alert-item-box {
          border: 1px solid var(--bs-border-color);
          background: var(--bs-body-bg);
          border-radius: 8px;
          padding: 10px 14px;
          transition: all 0.2s ease;
        }
        .item-analytics-dashboard .alert-item-box:hover {
          transform: translateX(3px);
          border-color: rgba(248, 113, 113, 0.4);
        }
        .item-analytics-dashboard .nav-pills-custom {
          background: var(--bs-tertiary-bg);
          padding: 3px;
          border-radius: 8px;
          border: 1px solid var(--bs-border-color);
        }
        .item-analytics-dashboard .nav-pills-custom .nav-link {
          color: var(--bs-secondary-color);
          font-size: 11.5px;
          font-weight: 600;
          padding: 3px 10px;
          border-radius: 6px;
          border: 1px solid transparent;
          transition: all 0.15s ease;
        }
        .item-analytics-dashboard .nav-pills-custom .nav-link.active {
          background: var(--bs-card-bg);
          color: var(--bs-primary);
          border-color: var(--bs-border-color);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
        }

        /* Dark mode specific enhancements */
        [data-bs-theme="dark"] .item-analytics-dashboard .analytics-stat-card {
          background: #1c252e !important;
          border-color: #29333d !important;
        }
        [data-bs-theme="dark"] .item-analytics-dashboard .analytics-sub-card {
          background: #1c252e !important;
          border-color: #29333d !important;
        }
        [data-bs-theme="dark"] .item-analytics-dashboard .alert-item-box {
          background: #232d38 !important;
          border-color: #2e3a47 !important;
        }
        [data-bs-theme="dark"] .item-analytics-dashboard .progress-subtle {
          background-color: rgba(255, 255, 255, 0.08);
        }
        [data-bs-theme="dark"] .item-analytics-dashboard .nav-pills-custom {
          background: #232d38;
          border-color: #2e3a47;
        }
        [data-bs-theme="dark"] .item-analytics-dashboard .nav-pills-custom .nav-link.active {
          background: #1c252e;
          color: #818cf8;
          border-color: #3b4754;
        }
      `}</style>

      {/* --- Top 4 Stat Cards --- */}
      <Row className="mb-3 g-3">
        {/* Total Items */}
        <Col xs={12} sm={6} lg={3}>
          <Card className="analytics-stat-card h-100">
            <CardBody className="p-3 d-flex align-items-center justify-content-between">
              <div className="flex-grow-1 me-2">
                <div className="text-muted fs-11 fw-semibold text-uppercase tracking-wider">Total Items</div>
                <div className="fs-22 fw-bold text-body mt-0.5">{total.toLocaleString()}</div>
                <div className="d-flex align-items-center gap-1.5 mt-1">
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-1.5 py-0.5" style={{ fontSize: '10px' }}>
                    100% catalog
                  </span>
                </div>
              </div>
              <div className="analytics-icon-wrap bg-primary-subtle text-primary border border-primary-subtle">
                <IconifyIcon icon="solar:box-bold-duotone" className="fs-22" />
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Stock Items */}
        <Col xs={12} sm={6} lg={3}>
          <Card className="analytics-stat-card h-100">
            <CardBody className="p-3 d-flex align-items-center justify-content-between">
              <div className="flex-grow-1 me-2">
                <div className="text-muted fs-11 fw-semibold text-uppercase tracking-wider">Stock Items</div>
                <div className="fs-22 fw-bold text-success mt-0.5">{stock.toLocaleString()}</div>
                <div className="d-flex align-items-center gap-1.5 mt-1">
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-1.5 py-0.5" style={{ fontSize: '10px' }}>
                    {stockPct}% of total
                  </span>
                </div>
              </div>
              <div className="analytics-icon-wrap bg-success-subtle text-success border border-success-subtle">
                <IconifyIcon icon="solar:archive-check-bold-duotone" className="fs-22" />
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Service Items */}
        <Col xs={12} sm={6} lg={3}>
          <Card className="analytics-stat-card h-100">
            <CardBody className="p-3 d-flex align-items-center justify-content-between">
              <div className="flex-grow-1 me-2">
                <div className="text-muted fs-11 fw-semibold text-uppercase tracking-wider">Service Items</div>
                <div className="fs-22 fw-bold text-warning mt-0.5">{service.toLocaleString()}</div>
                <div className="d-flex align-items-center gap-1.5 mt-1">
                  <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-1.5 py-0.5" style={{ fontSize: '10px' }}>
                    {servicePct}% of total
                  </span>
                </div>
              </div>
              <div className="analytics-icon-wrap bg-warning-subtle text-warning border border-warning-subtle">
                <IconifyIcon icon="solar:bolt-circle-bold-duotone" className="fs-22" />
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Producible & Tools */}
        <Col xs={12} sm={6} lg={3}>
          <Card className="analytics-stat-card h-100">
            <CardBody className="p-3 d-flex align-items-center justify-content-between">
              <div className="flex-grow-1 me-2">
                <div className="text-muted fs-11 fw-semibold text-uppercase tracking-wider">Producible & Tools</div>
                <div className="fs-22 fw-bold text-info mt-0.5">{special.toLocaleString()}</div>
                <div className="d-flex align-items-center gap-1.5 mt-1">
                  <span className="badge bg-info-subtle text-info border border-info-subtle px-1.5 py-0.5" style={{ fontSize: '10px' }}>
                    {specialPct}% of total
                  </span>
                </div>
              </div>
              <div className="analytics-icon-wrap bg-info-subtle text-info border border-info-subtle">
                <IconifyIcon icon="solar:shield-check-bold-duotone" className="fs-22" />
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* --- Bottom 2 Detail Cards --- */}
      <Row className="g-3">
        {/* Category Summary Distribution */}
        <Col xs={12} md={6}>
          <Card className="analytics-sub-card h-100" style={{ borderRadius: '12px', border: '1px solid var(--bs-border-color)' }}>
            <CardBody className="p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h6 className="fs-14 fw-bold text-body mb-0 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:pie-chart-2-bold-duotone" className="text-primary fs-18" />
                  Top Categories
                </h6>
                <span className="text-muted fs-11">Top {topCategories.length} by volume</span>
              </div>

              {topCategories.length === 0 ? (
                <div className="text-center text-muted fs-12 py-4">No categories summary found.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {topCategories.map((cat) => {
                    const progressVal = cat.total_items ? (cat.total_items / maxCategoryItems) * 100 : 0
                    const isHovered = hoveredId === cat.category_id

                    return (
                      <div
                        key={cat.category_id}
                        onClick={() => onCategorySelect?.(cat.category_id)}
                        onMouseEnter={() => setHoveredId(cat.category_id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="category-row-btn"
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex justify-content-between align-items-center fs-12 fw-medium mb-1.5">
                          <div className="d-flex align-items-center gap-1.5 text-truncate" style={{ maxWidth: '65%' }}>
                            <IconifyIcon
                              icon="solar:double-alt-arrow-right-bold-duotone"
                              className={`fs-14 ${isHovered ? 'text-primary' : 'text-muted opacity-50'}`}
                            />
                            <span className={`text-truncate ${isHovered ? 'text-primary fw-bold' : 'text-body'}`}>
                              {cat.category_name}
                            </span>
                          </div>
                          <span className="text-muted fs-11">
                            <strong className="text-body font-monospace">{cat.total_items}</strong> items ({cat.active_items} active)
                          </span>
                        </div>
                        <div className="progress progress-subtle" style={{ height: 5 }}>
                          <div
                            className="progress-bar bg-primary"
                            role="progressbar"
                            style={{
                              width: `${progressVal}%`,
                              opacity: isHovered ? 1 : 0.8,
                              transition: 'all 0.2s ease',
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardBody>
          </Card>
        </Col>

        {/* Stock Alerts Center */}
        <Col xs={12} md={6}>
          <Card className="analytics-sub-card h-100" style={{ borderRadius: '12px', border: '1px solid var(--bs-border-color)' }}>
            <CardBody className="p-3 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <h6 className="fs-14 fw-bold text-body m-0 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:bell-bold-duotone" className="text-danger fs-18" />
                  Stock Alert Center
                </h6>
                <Nav
                  variant="pills"
                  className="nav-pills-custom"
                  activeKey={activeAlertTab}
                  onSelect={(k) => setActiveAlertTab(k)}
                >
                  <Nav.Item>
                    <Nav.Link eventKey="low-stock">
                      Low Stock ({lowStock.length})
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="reorders">
                      Reorders ({reorders.length})
                    </Nav.Link>
                  </Nav.Item>
                </Nav>
              </div>

              <div className="flex-grow-1" style={{ maxHeight: 250, overflowY: 'auto', paddingRight: '2px' }}>
                {activeAlertTab === 'low-stock' ? (
                  lowStock.length === 0 ? (
                    <div className="text-center text-muted fs-12 py-4">No low stock items detected.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {lowStock.slice(0, 5).map((item) => (
                        <div
                          key={item.item_id}
                          className="alert-item-box d-flex align-items-center justify-content-between gap-2"
                        >
                          <div className="text-truncate">
                            <span className="fs-12 fw-bold text-body d-block text-truncate">
                              {item.name}
                            </span>
                            <span className="fs-11 text-muted d-block mt-0.5">
                              SKU: <strong className="text-body font-monospace">{item.sku}</strong> | Available:{' '}
                              <span className="text-danger fw-semibold">{item.available_qty} {item.base_uom_symbol}</span> | Min:{' '}
                              {item.min_stock_level} {item.base_uom_symbol}
                            </span>
                          </div>
                          <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1 fw-semibold font-monospace">
                            Shortfall: {item.shortfall}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                ) : reorders.length === 0 ? (
                  <div className="text-center text-muted fs-12 py-4">No reorder suggestions available.</div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {reorders.slice(0, 5).map((item) => (
                      <div
                        key={item.item_id}
                        className="alert-item-box d-flex align-items-center justify-content-between gap-2"
                      >
                        <div className="text-truncate">
                          <span className="fs-12 fw-bold text-body d-block text-truncate">
                            {item.name}
                          </span>
                          <span className="fs-11 text-muted d-block mt-0.5">
                            SKU: <strong className="text-body font-monospace">{item.sku}</strong> | Available:{' '}
                            <span className="text-warning fw-semibold">{item.available_qty} {item.base_uom_symbol}</span> | Reorder Qty:{' '}
                            {item.reorder_qty}
                          </span>
                        </div>
                        <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1 fw-semibold font-monospace">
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
    </div>
  )
}

export default ItemSummarySection
