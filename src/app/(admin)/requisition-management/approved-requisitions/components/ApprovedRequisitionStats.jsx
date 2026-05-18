'use client'

import { Row, Col, Card, CardBody, ProgressBar, Badge, Button, Collapse } from 'react-bootstrap'
import { useState, useEffect } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * ApprovedRequisitionStats
 * 
 * A premium dashboard statistics component for Approved Requisitions.
 * Displays KPI cards, priority distributions, and project allocations.
 */
const ApprovedRequisitionStats = ({ stats }) => {
  const [isOpen, setIsOpen] = useState(true)

  // Load user collapse preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('nexora_approved_requisitions_stats_open')
    if (saved !== null) {
      setIsOpen(saved === 'true')
    }
  }, [])

  const handleToggle = () => {
    const nextState = !isOpen
    setIsOpen(nextState)
    localStorage.setItem('nexora_approved_requisitions_stats_open', String(nextState))
  }

  if (!stats) return null

  const {
    total_count = 0,
    total_amount = 0,
    priority_breakdown = {},
    po_stats = {},
    project_breakdown = [],
    overdue_count = 0,
  } = stats

  // Format currency with BDT/Tk prefix
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  // Calculate PO fulfillment percentage
  const raisedCount = po_stats?.raised_for_po?.count || 0
  const notRaisedCount = po_stats?.not_raised_for_po?.count || 0
  const totalPOCount = raisedCount + notRaisedCount
  const poRate = totalPOCount > 0 ? Math.round((raisedCount / totalPOCount) * 100) : 0

  return (
    <div className="mb-4">
      {/* ── Header Toggle ───────────────────────────────────────────────── */}
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h5 className="mb-0 fs-16 fw-semibold text-dark d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:chart-square-bold-duotone" className="text-primary fs-20" />
          Requisition Analytics Summary
        </h5>
        <Button
          variant="link"
          className="text-decoration-none text-muted p-0 d-flex align-items-center gap-1 hover-primary transition-all fs-13"
          onClick={handleToggle}
          aria-expanded={isOpen}
        >
          <IconifyIcon
            icon={isOpen ? 'solar:eye-closed-broken' : 'solar:eye-broken'}
            className="fs-16"
          />
          {isOpen ? 'Hide Analytics' : 'Show Analytics'}
        </Button>
      </div>

      {/* ── Collapsible Content ────────────────────────────────────────── */}
      <Collapse in={isOpen}>
        <div>
          {/* ── KPI Summary Cards ───────────────────────────────────────── */}
          <Row className="g-3 mb-3">
            {/* Card 1: Total Requisitions */}
            <Col xs={12} sm={6} lg={3}>
              <Card className="border-0 shadow-sm overflow-hidden h-100 kpi-card bg-gradient-blue text-white">
                <CardBody className="position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-white-50 small mb-1 fw-medium uppercase-tracking">Total Requisitions</p>
                      <h3 className="mb-0 fw-bold">{total_count}</h3>
                    </div>
                    <div className="kpi-icon-wrapper bg-white bg-opacity-20 text-white rounded-3 flex-centered">
                      <IconifyIcon icon="solar:bill-list-bold-duotone" className="fs-28" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-white-50 small">All active approved requisitions</span>
                  </div>
                  <div className="decorative-bubble bubble-1"></div>
                </CardBody>
              </Card>
            </Col>

            {/* Card 2: Total Amount */}
            <Col xs={12} sm={6} lg={3}>
              <Card className="border-0 shadow-sm overflow-hidden h-100 kpi-card bg-gradient-green text-white">
                <CardBody className="position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-white-50 small mb-1 fw-medium uppercase-tracking">Approved Value</p>
                      <h3 className="mb-0 fw-bold text-truncate" style={{ maxWidth: '180px' }}>
                        {formatVal(total_amount)}
                      </h3>
                    </div>
                    <div className="kpi-icon-wrapper bg-white bg-opacity-20 text-white rounded-3 flex-centered">
                      <IconifyIcon icon="solar:wad-of-money-bold-duotone" className="fs-28" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-white-50 small">Cumulative requested funds</span>
                  </div>
                  <div className="decorative-bubble bubble-2"></div>
                </CardBody>
              </Card>
            </Col>

            {/* Card 3: Overdue Requisitions */}
            <Col xs={12} sm={6} lg={3}>
              <Card className={`border-0 shadow-sm overflow-hidden h-100 kpi-card text-white ${
                overdue_count > 0 ? 'bg-gradient-red' : 'bg-gradient-gray'
              }`}>
                <CardBody className="position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-white-50 small mb-1 fw-medium uppercase-tracking">Overdue Deliveries</p>
                      <h3 className="mb-0 fw-bold">{overdue_count}</h3>
                    </div>
                    <div className="kpi-icon-wrapper bg-white bg-opacity-20 text-white rounded-3 flex-centered">
                      <IconifyIcon icon="solar:alarm-bold-duotone" className="fs-28" />
                    </div>
                  </div>
                  <div className="mt-3">
                    {overdue_count > 0 ? (
                      <span className="bg-white bg-opacity-25 px-2 py-0.5 rounded text-white small fw-medium">
                        Requires Attention
                      </span>
                    ) : (
                      <span className="text-white-50 small">All deliveries on track</span>
                    )}
                  </div>
                  <div className="decorative-bubble bubble-3"></div>
                </CardBody>
              </Card>
            </Col>

            {/* Card 4: PO Stats */}
            <Col xs={12} sm={6} lg={3}>
              <Card className="border-0 shadow-sm overflow-hidden h-100 kpi-card bg-gradient-purple text-white">
                <CardBody className="position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-white-50 small mb-1 fw-medium uppercase-tracking">PO Fulfillment</p>
                      <h3 className="mb-0 fw-bold">{poRate}%</h3>
                    </div>
                    <div className="kpi-icon-wrapper bg-white bg-opacity-20 text-white rounded-3 flex-centered">
                      <IconifyIcon icon="solar:cart-large-bold-duotone" className="fs-28" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-white-50 small">
                      {raisedCount} of {totalPOCount} raised for PO
                    </span>
                  </div>
                  <div className="decorative-bubble bubble-4"></div>
                </CardBody>
              </Card>
            </Col>
          </Row>

          {/* ── Breakdown Details ──────────────────────────────────────── */}
          <Row className="g-3">
            {/* Priority Distribution */}
            <Col xs={12} md={6}>
              <Card className="border shadow-sm h-100 breakdown-card">
                <CardBody className="p-3">
                  <h6 className="card-title text-muted fw-semibold small mb-3 uppercase-tracking d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-18" />
                    Priority Distribution
                  </h6>
                  <div className="d-flex flex-column gap-3">
                    {Object.entries(priority_breakdown).map(([key, item]) => {
                      const pCount = item.count || 0
                      const pAmount = item.total_amount || 0
                      const pct = total_count > 0 ? Math.round((pCount / total_count) * 100) : 0
                      
                      // Theme config matching help
                      let colorName = 'secondary'
                      let bgClass = 'bg-secondary'
                      if (key === 'URGENT') {
                        colorName = 'dark'
                        bgClass = 'bg-dark'
                      } else if (key === 'HIGH') {
                        colorName = 'danger'
                        bgClass = 'bg-danger'
                      } else if (key === 'MEDIUM') {
                        colorName = 'warning'
                        bgClass = 'bg-warning'
                      } else if (key === 'LOW') {
                        colorName = 'info'
                        bgClass = 'bg-info'
                      }

                      return (
                        <div key={key} className="priority-item hover-translate-x transition-all">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="d-flex align-items-center gap-2">
                              <Badge bg={colorName} className="px-2 py-1 text-uppercase fw-semibold" style={{ minWidth: '65px' }}>
                                {item.label || key}
                              </Badge>
                              <span className="text-muted small">({pCount} reqs)</span>
                            </span>
                            <span className="fw-semibold text-dark small">{formatVal(pAmount)}</span>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <div className="flex-grow-1">
                              <ProgressBar
                                now={pct}
                                className="progress-sm"
                                variant={colorName}
                                style={{ height: '6px' }}
                              />
                            </div>
                            <span className="text-muted small fw-medium" style={{ minWidth: '30px', textAlign: 'right' }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Project Allocation */}
            <Col xs={12} md={6}>
              <Card className="border shadow-sm h-100 breakdown-card">
                <CardBody className="p-3">
                  <h6 className="card-title text-muted fw-semibold small mb-3 uppercase-tracking d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:folder-with-files-broken" className="text-info fs-18" />
                    Project Allocation
                  </h6>
                  <div className="project-list-scroll scrollbar-slim" style={{ maxHeight: '202px', overflowY: 'auto' }}>
                    {project_breakdown.length > 0 ? (
                      <div className="d-flex flex-column gap-3 pe-1">
                        {project_breakdown.map((proj) => {
                          const projCount = proj.count || 0
                          const projAmount = parseFloat(proj.total_amount || 0)
                          const pct = total_amount > 0 ? Math.round((projAmount / total_amount) * 100) : 0

                          return (
                            <div key={proj.project_code} className="project-item hover-translate-x transition-all">
                              <div className="d-flex justify-content-between align-items-start mb-1">
                                <div className="text-truncate flex-grow-1 me-2" style={{ maxWidth: '70%' }}>
                                  <span className="fw-medium text-dark d-block text-truncate fs-13">
                                    {proj.project_name || 'Unnamed Project'}
                                  </span>
                                  <small className="text-muted uppercase-tracking-sm fs-11">
                                    {proj.project_code} · {projCount} reqs
                                  </small>
                                </div>
                                <div className="text-end">
                                  <span className="fw-semibold text-dark fs-13 d-block">
                                    {formatVal(projAmount)}
                                  </span>
                                </div>
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                <div className="flex-grow-1">
                                  <ProgressBar
                                    now={pct}
                                    className="progress-sm"
                                    style={{ height: '6px' }}
                                    variant="success"
                                  />
                                </div>
                                <span className="text-muted small fw-medium" style={{ minWidth: '30px', textAlign: 'right' }}>
                                  {pct}%
                                </span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <IconifyIcon icon="solar:folder-empty-broken" className="fs-32 text-muted mb-2" />
                        <p className="text-muted small mb-0">No project allocations</p>
                      </div>
                    )}
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </div>
      </Collapse>

      {/* ── Premium Styling ────────────────────────────────────────────── */}
      <style jsx global>{`
        /* KPI Cards */
        .kpi-card {
          transition: transform 0.25s ease, box-shadow 0.25s ease;
          border-radius: 12px;
          min-height: 125px;
        }
        .kpi-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08) !important;
        }
        .kpi-icon-wrapper {
          width: 48px;
          height: 48px;
          backdrop-filter: blur(4px);
        }
        .uppercase-tracking {
          text-transform: uppercase;
          letter-spacing: 0.8px;
          font-size: 11px;
        }
        .uppercase-tracking-sm {
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }
        .flex-centered {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Gradient Backgrounds */
        .bg-gradient-blue {
          background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
        }
        .bg-gradient-green {
          background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        }
        .bg-gradient-red {
          background: linear-gradient(135deg, #dc2626 0%, #f43f5e 100%);
        }
        .bg-gradient-gray {
          background: linear-gradient(135deg, #64748b 0%, #94a3b8 100%);
        }
        .bg-gradient-purple {
          background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
        }

        /* Decorative Bubbles */
        .decorative-bubble {
          position: absolute;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.08);
          pointer-events: none;
        }
        .bubble-1 { width: 90px; height: 90px; right: -20px; bottom: -30px; }
        .bubble-2 { width: 110px; height: 110px; right: -30px; bottom: -40px; }
        .bubble-3 { width: 80px; height: 80px; right: -10px; bottom: -20px; }
        .bubble-4 { width: 100px; height: 100px; right: -25px; bottom: -35px; }

        /* Breakdown Cards & Lists */
        .breakdown-card {
          border-radius: 12px;
          background: #ffffff;
        }
        .hover-translate-x:hover {
          transform: translateX(4px);
        }
        .transition-all {
          transition: all 0.2s ease-in-out;
        }
        .hover-primary:hover {
          color: #3b82f6 !important;
        }

        /* Custom Slim Scrollbar */
        .scrollbar-slim::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-slim::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-slim::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .scrollbar-slim::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  )
}

export default ApprovedRequisitionStats
