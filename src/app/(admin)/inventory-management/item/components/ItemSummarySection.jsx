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
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .summary-card {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .summary-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.06) !important;
        }
        .alert-item-row {
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.2s ease;
        }
        .alert-item-row:hover {
          transform: translateX(4px);
        }
        .category-row-wrapper {
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>

      <Row className="mb-4">
        {/* Total Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="shadow-sm border-0 h-100 summary-card" style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(59, 130, 246, 0.02) 100%)' }}>
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-3 bg-soft-primary text-primary d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:box-broken" className="fs-24" />
              </div>
              <div>
                <span className="text-muted fs-12 d-block fw-medium">Total Items</span>
                <span className="fs-20 fw-bold d-block text-dark mt-1">{total.toLocaleString()}</span>
                <span className="text-primary fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                  Active Catalogue
                </span>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Stock Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="shadow-sm border-0 h-100 summary-card" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(16, 185, 129, 0.02) 100%)' }}>
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-3 bg-soft-success text-success d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:archive-check-broken" className="fs-24" />
              </div>
              <div>
                <span className="text-muted fs-12 d-block fw-medium">Stock Items</span>
                <span className="fs-20 fw-bold d-block text-dark mt-1">{stock.toLocaleString()}</span>
                <span className="text-success fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                  {stockPct}% of total
                </span>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Service Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="shadow-sm border-0 h-100 summary-card" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.05) 0%, rgba(245, 158, 11, 0.02) 100%)' }}>
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-3 bg-soft-warning text-warning d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:bolt-circle-broken" className="fs-24" />
              </div>
              <div>
                <span className="text-muted fs-12 d-block fw-medium">Service Items</span>
                <span className="fs-20 fw-bold d-block text-dark mt-1">{service.toLocaleString()}</span>
                <span className="text-warning fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                  {servicePct}% of total
                </span>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Producible & Tool Items Card */}
        <Col xs={12} sm={6} lg={3} className="mb-3">
          <Card className="shadow-sm border-0 h-100 summary-card" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(99, 102, 241, 0.02) 100%)' }}>
            <CardBody className="d-flex align-items-center gap-3 p-3">
              <div className="rounded-3 p-3 bg-soft-indigo text-indigo d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-24" />
              </div>
              <div>
                <span className="text-muted fs-12 d-block fw-medium">Producible & Tools</span>
                <span className="fs-20 fw-bold d-block text-dark mt-1">{special.toLocaleString()}</span>
                <span className="text-indigo fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                  {specialPct}% of total
                </span>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4">
        {/* Category Summary Distribution */}
        <Col xs={12} md={6} className="mb-3">
          <Card className="shadow-sm border-0 h-100">
            <CardBody className="p-3">
              <h6 className="fs-14 fw-bold text-dark mb-3 d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary fs-18" /> Top Categories
              </h6>
              {topCategories.length === 0 ? (
                <div className="text-center text-muted fs-12 py-4">No categories summary found.</div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {topCategories.map((cat) => {
                    const progressVal = cat.total_items ? ((cat.total_items / maxCategoryItems) * 100) : 0
                    return (
                      <div
                        key={cat.category_id}
                        onClick={() => onCategorySelect?.(cat.category_id)}
                        style={{
                          cursor: 'pointer',
                          borderRadius: '6px',
                        }}
                        onMouseEnter={() => setHoveredId(cat.category_id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={`p-2 category-row-wrapper ${hoveredId === cat.category_id ? 'bg-light shadow-xs' : ''}`}
                      >
                        <div className="d-flex justify-content-between align-items-center fs-12 fw-medium mb-1">
                          <div className="d-flex align-items-center gap-2 text-truncate" style={{ maxWidth: '70%' }}>
                            {hoveredId === cat.category_id ? (
                              <IconifyIcon icon="solar:double-alt-arrow-right-broken" className="text-primary fs-14" />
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
                        <div className="progress" style={{ height: 6 }}>
                          <div
                            className={`progress-bar ${hoveredId === cat.category_id ? 'bg-primary' : 'bg-primary bg-opacity-75'}`}
                            role="progressbar"
                            style={{ width: `${progressVal}%`, transition: 'all 0.2s ease' }}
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
          <Card className="shadow-sm border-0 h-100">
            <CardBody className="p-3 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fs-14 fw-bold text-dark m-0 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:bell-broken" className="text-danger fs-18" /> Stock Alert Center
                </h6>
                <Nav variant="pills" className="fs-11 gap-1" activeKey={activeAlertTab} onSelect={(k) => setActiveAlertTab(k)}>
                  <Nav.Item>
                    <Nav.Link eventKey="low-stock" className="py-1 px-2 rounded-2">
                      Low Stock ({lowStock.length})
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="reorders" className="py-1 px-2 rounded-2">
                      Reorder Suggestions ({reorders.length})
                    </Nav.Link>
                  </Nav.Item>
                </Nav>
              </div>

              <div className="flex-grow-1 overflow-auto" style={{ maxHeight: 240 }}>
                {activeAlertTab === 'low-stock' ? (
                  lowStock.length === 0 ? (
                    <div className="text-center text-muted fs-12 py-5">No low stock items detected.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {lowStock.slice(0, 5).map((item) => (
                        <div key={item.item_id} className="p-2 rounded bg-soft-danger d-flex align-items-center justify-content-between border-start border-danger border-3">
                          <div>
                            <span className="fs-12 fw-bold text-dark d-block text-truncate" style={{ maxWidth: 280 }}>
                              {item.name} ({item.sku})
                            </span>
                            <span className="fs-10 text-muted">
                              Available: {item.available_qty} {item.base_uom_symbol} | Min Level: {item.min_stock_level} {item.base_uom_symbol}
                            </span>
                          </div>
                          <span className="badge bg-danger text-white fs-10 py-1 px-2">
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
                    <div className="d-flex flex-column gap-2">
                      {reorders.slice(0, 5).map((item) => (
                        <div key={item.item_id} className="p-2 rounded bg-soft-warning d-flex align-items-center justify-content-between border-start border-warning border-3">
                          <div>
                            <span className="fs-12 fw-bold text-dark d-block text-truncate" style={{ maxWidth: 280 }}>
                              {item.name} ({item.sku})
                            </span>
                            <span className="fs-10 text-muted">
                              Available: {item.available_qty} {item.base_uom_symbol} | Reorder Qty: {item.reorder_qty}
                            </span>
                          </div>
                          <span className="badge bg-warning text-dark fs-10 py-1 px-2">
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
