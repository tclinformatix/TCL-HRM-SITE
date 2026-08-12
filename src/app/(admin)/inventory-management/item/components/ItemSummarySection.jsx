import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardBody, Col, Row, Nav } from 'react-bootstrap'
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

  // Get top 5 categories sorted by total_items descending
  const topCategories = useMemo(() => {
    if (!categories.length) return []
    return [...categories]
      .sort((a, b) => (b.total_items || 0) - (a.total_items || 0))
      .slice(0, 5)
  }, [categories])

  // Sum of total items in top categories for computing sub-percentages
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
      <div className="d-flex justify-content-center align-items-center py-5 mb-4">
        <div className="spinner-border text-primary spinner-border-sm me-2" role="status" />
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
    <div
      className="fade-in-slide-down"
      style={{
        animation: 'fadeInSlideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }}
    >
      <style>{`
        @keyframes fadeInSlideDown {
          from {
            opacity: 0;
            transform: translateY(-12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .summary-card {
          border: 1px solid rgba(226, 232, 240, 0.8) !important;
          border-radius: 14px !important;
          background: rgba(255, 255, 255, 0.7) !important;
          backdrop-filter: blur(10px) !important;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
          position: relative;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02), 0 2px 4px -1px rgba(0, 0, 0, 0.01) !important;
        }
        .summary-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 4px;
          height: 100%;
          transition: all 0.3s ease;
        }
        .card-total::before { background: #3b82f6; }
        .card-stock::before { background: #10b981; }
        .card-service::before { background: #f59e0b; }
        .card-special::before { background: #6366f1; }

        .summary-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 16px 24px -5px rgba(0, 0, 0, 0.05), 0 8px 12px -5px rgba(0, 0, 0, 0.02) !important;
        }
        
        .card-total:hover { border-color: rgba(59, 130, 246, 0.35) !important; }
        .card-stock:hover { border-color: rgba(16, 185, 129, 0.35) !important; }
        .card-service:hover { border-color: rgba(245, 158, 11, 0.35) !important; }
        .card-special:hover { border-color: rgba(99, 102, 241, 0.35) !important; }

        .progress-premium {
          background-color: rgba(226, 232, 240, 0.5);
          border-radius: 8px;
          overflow: hidden;
          box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05);
        }
        
        .category-row-wrapper {
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          border: 1px solid transparent;
        }
        .category-row-wrapper:hover {
          border-color: rgba(59, 130, 246, 0.15) !important;
          background: rgba(59, 130, 246, 0.02) !important;
          transform: scale(1.008);
        }

        .nav-pills-premium .nav-link {
          color: #64748b;
          font-weight: 600;
          transition: all 0.25s ease;
          border: 1px solid transparent;
        }
        .nav-pills-premium .nav-link.active {
          background-color: rgba(59, 130, 246, 0.08) !important;
          color: #2563eb !important;
          border-color: rgba(59, 130, 246, 0.15) !important;
        }
        
        .alert-item-row {
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          border: none !important;
          background: rgba(255, 255, 255, 0.6) !important;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02) !important;
          padding: 14px 18px !important;
        }
        .alert-item-row:hover {
          transform: translateX(5px);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.04) !important;
        }
        .alert-item-low {
          border-left: 4px solid #ef4444 !important;
        }
        .alert-item-reorder {
          border-left: 4px solid #f59e0b !important;
        }
        .alert-item-low:hover {
          background: rgba(239, 68, 68, 0.02) !important;
        }
        .alert-item-reorder:hover {
          background: rgba(245, 158, 11, 0.02) !important;
        }
        .progress-bar-gradient {
          background: linear-gradient(90deg, #6366f1 0%, #3b82f6 100%) !important;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .alert-pill-premium {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.2px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
        }
        @keyframes tilt-shaking {
          0% { transform: rotate(0deg); }
          25% { transform: rotate(5deg); }
          50% { transform: rotate(0deg); }
          75% { transform: rotate(-5deg); }
          100% { transform: rotate(0deg); }
        }
        .animate-bell {
          animation: tilt-shaking 0.6s ease-in-out infinite alternate;
        }
        @keyframes slideRight {
          from { transform: translateX(-4px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .anim-slide-right {
          animation: slideRight 0.2s ease-out forwards;
        }
        
        /* Dark Mode Overrides */
        [data-bs-theme="dark"] .summary-card {
          border-color: rgba(71, 85, 105, 0.4) !important;
          background: rgba(30, 41, 59, 0.45) !important;
        }
        [data-bs-theme="dark"] .analytics-sub-card {
          background: rgba(30, 41, 59, 0.45) !important;
          border: 1px solid rgba(71, 85, 105, 0.4) !important;
        }
        [data-bs-theme="dark"] .alert-item-row {
          background: rgba(15, 23, 42, 0.6) !important;
        }
        [data-bs-theme="dark"] .progress-premium {
          background-color: rgba(51, 65, 85, 0.5) !important;
        }
        [data-bs-theme="dark"] .category-row-wrapper:hover {
          border-color: rgba(59, 130, 246, 0.25) !important;
          background: rgba(59, 130, 246, 0.05) !important;
        }
        [data-bs-theme="dark"] .category-row-wrapper.bg-light {
          background-color: rgba(51, 65, 85, 0.4) !important;
        }
        [data-bs-theme="dark"] .nav-pills-premium .nav-link {
          color: #94a3b8;
        }
        [data-bs-theme="dark"] .nav-pills-premium .nav-link.active {
          background-color: rgba(59, 130, 246, 0.15) !important;
          color: #60a5fa !important;
          border-color: rgba(59, 130, 246, 0.25) !important;
        }
        [data-bs-theme="dark"] .summary-card .text-dark,
        [data-bs-theme="dark"] .analytics-sub-card .text-dark,
        [data-bs-theme="dark"] .analytics-sub-card strong.text-dark {
          color: #f8fafc !important;
        }
        [data-bs-theme="dark"] .summary-card .text-muted,
        [data-bs-theme="dark"] .analytics-sub-card .text-muted {
          color: #94a3b8 !important;
        }
      `}</style>

      <Row className="mb-4">
        {/* Total Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="summary-card card-total h-100 border-0">
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-2.5 bg-soft-primary text-primary d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:box-broken" className="fs-22" />
              </div>
              <div className="flex-grow-1">
                <span className="text-muted fs-11 d-block fw-semibold text-uppercase tracking-wider">Total Items</span>
                <span className="fs-22 fw-bold d-block text-dark mt-0.5">{total.toLocaleString()}</span>
                <div className="progress progress-premium mt-1.5" style={{ height: 4 }}>
                  <div className="progress-bar bg-primary" style={{ width: '100%' }} />
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Stock Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="summary-card card-stock h-100 border-0">
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-2.5 bg-soft-success text-success d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:archive-check-broken" className="fs-22" />
              </div>
              <div className="flex-grow-1">
                <span className="text-muted fs-11 d-block fw-semibold text-uppercase tracking-wider">Stock Items</span>
                <span className="fs-22 fw-bold d-block text-dark mt-0.5">{stock.toLocaleString()}</span>
                <div className="progress progress-premium mt-1.5" style={{ height: 4 }}>
                  <div className="progress-bar bg-success" style={{ width: `${stockPct}%` }} />
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Service Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="summary-card card-service h-100 border-0">
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-2.5 bg-soft-warning text-warning d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:bolt-circle-broken" className="fs-22" />
              </div>
              <div className="flex-grow-1">
                <span className="text-muted fs-11 d-block fw-semibold text-uppercase tracking-wider">Service Items</span>
                <span className="fs-22 fw-bold d-block text-dark mt-0.5">{service.toLocaleString()}</span>
                <div className="progress progress-premium mt-1.5" style={{ height: 4 }}>
                  <div className="progress-bar bg-warning" style={{ width: `${servicePct}%` }} />
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Producible & Tool Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="summary-card card-special h-100 border-0">
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-2.5 bg-soft-indigo text-indigo d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-22" />
              </div>
              <div className="flex-grow-1">
                <span className="text-muted fs-11 d-block fw-semibold text-uppercase tracking-wider">Producible & Tools</span>
                <span className="fs-22 fw-bold d-block text-dark mt-0.5">{special.toLocaleString()}</span>
                <div className="progress progress-premium mt-1.5" style={{ height: 4 }}>
                  <div className="progress-bar bg-indigo" style={{ width: `${specialPct}%` }} />
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4">
        {/* Category Summary Distribution */}
        <Col xs={12} md={6} className="mb-3">
          <Card className="shadow-sm border-0 h-100 analytics-sub-card" style={{ borderRadius: '14px' }}>
            <CardBody className="p-3">
              <h6 className="fs-14 fw-bold text-dark mb-3 d-flex align-items-center gap-1.5">
                <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary fs-18" /> Top Categories
              </h6>
              {topCategories.length === 0 ? (
                <div className="text-center text-muted fs-12 py-4">No categories summary found.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {topCategories.map((cat) => {
                    const progressVal = cat.total_items ? ((cat.total_items / maxCategoryItems) * 100) : 0
                    return (
                      <div
                        key={cat.category_id}
                        onClick={() => onCategorySelect?.(cat.category_id)}
                        style={{
                          cursor: 'pointer',
                          borderRadius: '8px',
                        }}
                        onMouseEnter={() => setHoveredId(cat.category_id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={`p-2 category-row-wrapper ${hoveredId === cat.category_id ? 'bg-light shadow-xs' : ''}`}
                      >
                        <div className="d-flex justify-content-between align-items-center fs-12 fw-medium mb-1">
                          <div className="d-flex align-items-center gap-2 text-truncate" style={{ maxWidth: '70%' }}>
                            {hoveredId === cat.category_id ? (
                              <IconifyIcon icon="solar:double-alt-arrow-right-broken" className="text-primary fs-14 anim-slide-right" />
                            ) : (
                              <IconifyIcon icon="solar:double-alt-arrow-right-broken" className="text-muted fs-14 opacity-25" />
                            )}
                            <span
                              className={`text-truncate ${hoveredId === cat.category_id ? 'text-primary fw-semibold' : 'text-dark'}`}
                              style={{ transition: 'color 0.2s ease' }}
                            >
                              {cat.category_name}
                            </span>
                          </div>
                          <span className="text-muted fs-11">{cat.total_items} items ({cat.active_items} active)</span>
                        </div>
                        <div className="progress progress-premium" style={{ height: 6 }}>
                          <div
                            className="progress-bar progress-bar-gradient"
                            role="progressbar"
                            style={{ width: `${progressVal}%` }}
                            aria-valuenow={progressVal}
                            aria-valuemin="0"
                            aria-valuemax="100"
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
        <Col xs={12} md={6} className="mb-3">
          <Card className="shadow-sm border-0 h-100 analytics-sub-card" style={{ borderRadius: '14px' }}>
            <CardBody className="p-3 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fs-14 fw-bold text-dark m-0 d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:bell-broken" className="text-danger fs-18 animate-bell" /> Stock Alert Center
                </h6>
                <Nav variant="pills" className="fs-11 gap-1 nav-pills-premium" activeKey={activeAlertTab} onSelect={(k) => setActiveAlertTab(k)}>
                  <Nav.Item>
                    <Nav.Link eventKey="low-stock" className="py-1 px-2.5 rounded-2">
                      Low Stock ({lowStock.length})
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="reorders" className="py-1 px-2.5 rounded-2">
                      Reorders ({reorders.length})
                    </Nav.Link>
                  </Nav.Item>
                </Nav>
              </div>

              <div className="flex-grow-1" style={{ maxHeight: 240, overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px' }}>
                {activeAlertTab === 'low-stock' ? (
                  lowStock.length === 0 ? (
                    <div className="text-center text-muted fs-12 py-5">No low stock items detected.</div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {lowStock.slice(0, 5).map((item) => (
                        <div key={item.item_id} className="rounded bg-white d-flex align-items-center justify-content-between alert-item-row alert-item-low">
                          <div>
                            <span className="fs-12 fw-bold text-dark d-block text-truncate" style={{ maxWidth: 280 }}>
                              {item.name}
                            </span>
                            <span className="fs-10 text-muted d-block mt-0.5">
                              SKU: <strong className="text-dark">{item.sku}</strong> | Available: {item.available_qty} {item.base_uom_symbol} | Min Level: {item.min_stock_level} {item.base_uom_symbol}
                            </span>
                          </div>
                          <span className="badge rounded-pill bg-soft-danger text-danger px-2.5 py-1.5 fw-semibold border border-danger-subtle alert-pill-premium">
                            Shortfall: {item.shortfall}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  reorders.length === 0 ? (
                    <div className="text-center text-muted fs-12 py-5">No reorder suggestions available.</div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {reorders.slice(0, 5).map((item) => (
                        <div key={item.item_id} className="rounded bg-white d-flex align-items-center justify-content-between alert-item-row alert-item-reorder">
                          <div>
                            <span className="fs-12 fw-bold text-dark d-block text-truncate" style={{ maxWidth: 280 }}>
                              {item.name}
                            </span>
                            <span className="fs-10 text-muted d-block mt-0.5">
                              SKU: <strong className="text-dark">{item.sku}</strong> | Available: {item.available_qty} {item.base_uom_symbol} | Reorder Qty: {item.reorder_qty}
                            </span>
                          </div>
                          <span className="badge rounded-pill bg-soft-warning text-warning px-2.5 py-1.5 fw-semibold border border-warning-subtle alert-pill-premium">
                            Suggest Order: {item.suggested_order_qty}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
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
