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
const ApprovedRequisitionStats = ({ stats, isApprovedOnly = false, onProjectClick, onStatusClick, onPriorityClick }) => {
  const [isOpen, setIsOpen] = useState(true)
  const [animate, setAnimate] = useState(false)

  // Load user collapse preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('nexora_approved_requisitions_stats_open')
    if (saved !== null) {
      setIsOpen(saved === 'true')
    }
  }, [])

  // Trigger smooth mounting/opening animation for progress bars
  useEffect(() => {
    if (isOpen && stats) {
      setAnimate(false)
      const timer = setTimeout(() => {
        setAnimate(true)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      setAnimate(false)
    }
  }, [isOpen, stats])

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
    status_breakdown = {},
    po_stats = {},
    project_breakdown = [],
    overdue_count = 0,
  } = stats

  // Format currency with BDT/Tk prefix
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  // Calculate PO fulfillment percentage and monetary values
  const raisedCount = po_stats?.raised_for_po?.count || 0
  const notRaisedCount = po_stats?.not_raised_for_po?.count || 0
  const totalPOCount = raisedCount + notRaisedCount
  const poRate = totalPOCount > 0 ? Math.round((raisedCount / totalPOCount) * 100) : 0
  const raisedAmount = parseFloat(po_stats?.raised_for_po?.total_amount || 0)
  const notRaisedAmount = parseFloat(po_stats?.not_raised_for_po?.total_amount || 0)
  const totalPOAmount = raisedAmount + notRaisedAmount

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
              <Card className="border shadow-sm h-100 kpi-card-clean bg-primary-subtle">
                <CardBody className="py-3 px-3 position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-primary-emphasis small mb-1 fw-bold uppercase-tracking text-uppercase">Total Requisitions</p>
                      <h3 className="mb-0 fw-bold text-primary-emphasis fs-24">{total_count}</h3>
                    </div>
                    <div className="kpi-icon-wrapper-clean bg-white bg-opacity-75 text-primary rounded-3 flex-centered shadow-sm">
                      <IconifyIcon icon="solar:bill-list-bold-duotone" className="fs-24" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <span className="text-primary-emphasis opacity-75 small">
                      {isApprovedOnly ? 'All active approved requisitions' : 'All matching requisitions'}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Card 2: Total Amount */}
            <Col xs={12} sm={6} lg={3}>
              <Card className="border shadow-sm h-100 kpi-card-clean bg-success-subtle">
                <CardBody className="py-3 px-3 position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-success-emphasis small mb-1 fw-bold uppercase-tracking text-uppercase">
                        {isApprovedOnly ? 'Approved Value' : 'Total Value'}
                      </p>
                      <h3 className="mb-0 fw-bold text-success-emphasis fs-24">
                        {formatVal(total_amount)}
                      </h3>
                    </div>
                    <div className="kpi-icon-wrapper-clean bg-white bg-opacity-75 text-success rounded-3 flex-centered shadow-sm">
                      <IconifyIcon icon="solar:wad-of-money-bold-duotone" className="fs-24" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <span className="text-success-emphasis opacity-75 small">
                      {isApprovedOnly ? 'Cumulative approved funds' : 'Cumulative requested funds'}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Card 3: Overdue Requisitions */}
            <Col xs={12} sm={6} lg={3}>
              <Card className={`border shadow-sm h-100 kpi-card-clean ${
                overdue_count > 0 ? 'bg-danger-subtle' : 'bg-light'
              }`}>
                <CardBody className="py-3 px-3 position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className={`small mb-1 fw-bold uppercase-tracking text-uppercase ${
                        overdue_count > 0 ? 'text-danger-emphasis' : 'text-secondary-emphasis'
                      }`}>Overdue Deliveries</p>
                      <h3 className={`mb-0 fw-bold fs-24 ${
                        overdue_count > 0 ? 'text-danger-emphasis' : 'text-secondary-emphasis'
                      }`}>{overdue_count}</h3>
                    </div>
                    <div className={`kpi-icon-wrapper-clean bg-white bg-opacity-75 rounded-3 flex-centered shadow-sm ${
                      overdue_count > 0 ? 'text-danger' : 'text-secondary'
                    }`}>
                      <IconifyIcon icon="solar:alarm-bold-duotone" className="fs-24" />
                    </div>
                  </div>
                  <div className="mt-2">
                    {overdue_count > 0 ? (
                      <span className="bg-white bg-opacity-75 text-danger px-2 py-0.5 rounded small fw-bold">
                        Requires Attention
                      </span>
                    ) : (
                      <span className="text-secondary opacity-75 small">All deliveries on track</span>
                    )}
                  </div>
                </CardBody>
              </Card>
            </Col>

            {/* Card 4: PO Stats */}
            <Col xs={12} sm={6} lg={3}>
              <Card className="border shadow-sm h-100 kpi-card-clean bg-purple-subtle">
                <CardBody className="py-3 px-3 position-relative">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-purple small mb-1 fw-bold uppercase-tracking text-uppercase">PO Fulfillment</p>
                      <h3 className="mb-0 fw-bold text-purple fs-24">{poRate}%</h3>
                    </div>
                    <div className="kpi-icon-wrapper-clean bg-white bg-opacity-75 text-purple rounded-3 flex-centered shadow-sm">
                      <IconifyIcon icon="solar:cart-large-bold-duotone" className="fs-24" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <span className="text-purple opacity-75 small d-block">
                      {raisedCount} of {totalPOCount} raised for PO
                    </span>
                    <span className="text-purple-emphasis small fw-medium d-block mt-0.5" style={{ fontSize: '11px' }}>
                      {formatVal(raisedAmount)} of {formatVal(totalPOAmount)}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>

          {/* ── Breakdown Details ──────────────────────────────────────── */}
          <Row className="g-3">
            {/* Project Allocation */}
            <Col xs={12} lg={4}>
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
                            <div
                              key={proj.project_code}
                              className="project-item hover-translate-x transition-all"
                              onClick={() => onProjectClick?.(proj.project_code)}
                              style={{ cursor: onProjectClick ? 'pointer' : 'default' }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  onProjectClick?.(proj.project_code)
                                }
                              }}
                            >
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
                                    now={animate ? pct : 0}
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

            {/* Middle Column: PO Fulfillment or Status Distribution */}
            {isApprovedOnly ? (
              <Col xs={12} lg={4}>
                <Card className="border shadow-sm h-100 breakdown-card">
                  <CardBody className="p-3">
                    <h6 className="card-title text-muted fw-semibold small mb-3 uppercase-tracking d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:cart-large-bold-duotone" className="text-purple fs-18" />
                      PO Fulfillment Breakdown
                    </h6>
                    <div className="d-flex flex-column gap-3">
                      {/* PO Raised */}
                      <div className="po-item hover-translate-x transition-all">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="d-flex align-items-center gap-2">
                            <Badge bg="success" className="px-2 py-1 text-uppercase fw-semibold" style={{ minWidth: '80px' }}>
                              PO Raised
                            </Badge>
                            <span className="text-muted small">({raisedCount} reqs)</span>
                          </span>
                          <span className="fw-semibold text-dark small">{formatVal(raisedAmount)}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <div className="flex-grow-1">
                            <ProgressBar
                              now={animate ? poRate : 0}
                              className="progress-sm"
                              variant="success"
                              style={{ height: '6px' }}
                            />
                          </div>
                          <span className="text-muted small fw-medium" style={{ minWidth: '30px', textAlign: 'right' }}>
                            {poRate}%
                          </span>
                        </div>
                      </div>

                      {/* Pending PO */}
                      <div className="po-item hover-translate-x transition-all">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="d-flex align-items-center gap-2">
                            <Badge bg="warning" className="px-2 py-1 text-uppercase fw-semibold" style={{ minWidth: '80px' }}>
                              Pending PO
                            </Badge>
                            <span className="text-muted small">({notRaisedCount} reqs)</span>
                          </span>
                          <span className="fw-semibold text-dark small">{formatVal(notRaisedAmount)}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <div className="flex-grow-1">
                            <ProgressBar
                              now={animate ? (100 - poRate) : 0}
                              className="progress-sm"
                              variant="warning"
                              style={{ height: '6px' }}
                            />
                          </div>
                          <span className="text-muted small fw-medium" style={{ minWidth: '30px', textAlign: 'right' }}>
                            {100 - poRate}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </Col>
            ) : (
              <Col xs={12} lg={4}>
                <Card className="border shadow-sm h-100 breakdown-card">
                  <CardBody className="p-3">
                    <h6 className="card-title text-muted fw-semibold small mb-3 uppercase-tracking d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:round-transfer-horizontal-broken" className="text-primary fs-18" />
                      Status Distribution
                    </h6>
                    <div className="status-list-scroll scrollbar-slim" style={{ maxHeight: '202px', overflowY: 'auto' }}>
                      {Object.entries(status_breakdown || {}).length > 0 ? (
                        <div className="d-flex flex-column gap-3 pe-1">
                          {Object.entries(status_breakdown).map(([key, item]) => {
                            const sCount = item.count || 0
                            const sAmount = parseFloat(item.total_amount || 0)
                            const pct = total_count > 0 ? Math.round((sCount / total_count) * 100) : 0

                            // Dynamic status badge coloring
                            let badgeBg = 'secondary'
                            if (key === 'APPROVED') badgeBg = 'success'
                            else if (key === 'SUBMITTED') badgeBg = 'primary'
                            else if (key === 'REJECTED') badgeBg = 'danger'
                            else if (key === 'DRAFT') badgeBg = 'secondary'
                            else if (key === 'RECIEVED') badgeBg = 'info'

                            return (
                              <div
                                key={key}
                                className="status-item hover-translate-x transition-all"
                                onClick={() => onStatusClick?.(key)}
                                style={{ cursor: onStatusClick ? 'pointer' : 'default' }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    onStatusClick?.(key)
                                  }
                                }}
                              >
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                  <span className="d-flex align-items-center gap-2">
                                    <Badge bg={badgeBg} className="px-2 py-1 text-uppercase fw-semibold" style={{ minWidth: '75px' }}>
                                      {item.label || key}
                                    </Badge>
                                    <span className="text-muted small">({sCount} reqs)</span>
                                  </span>
                                  <span className="fw-semibold text-dark small">{formatVal(sAmount)}</span>
                                </div>
                                <div className="d-flex align-items-center gap-2">
                                  <div className="flex-grow-1">
                                    <ProgressBar
                                      now={animate ? pct : 0}
                                      className="progress-sm"
                                      variant={badgeBg}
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
                      ) : (
                        <div className="text-center py-4">
                          <IconifyIcon icon="solar:checklist-broken" className="fs-32 text-muted mb-2" />
                          <p className="text-muted small mb-0">No status distribution</p>
                        </div>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </Col>
            )}

            {/* Priority Distribution */}
            <Col xs={12} lg={4}>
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
                        <div
                          key={key}
                          className="priority-item hover-translate-x transition-all"
                          onClick={() => onPriorityClick?.(key)}
                          style={{ cursor: onPriorityClick ? 'pointer' : 'default' }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              onPriorityClick?.(key)
                            }
                          }}
                        >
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
                                now={animate ? pct : 0}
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
          </Row>
        </div>
      </Collapse>

      {/* ── Premium Styling ────────────────────────────────────────────── */}
      <style jsx global>{`
        /* Custom slow progress bar animation */
        .progress-bar {
          transition: width 1.5s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
        }

        /* KPI Cards Clean */
        .kpi-card-clean {
          transition: transform 0.25s ease, box-shadow 0.25s ease;
          border-radius: 8px;
          min-height: 110px;
        }
        .kpi-card-clean:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.05) !important;
        }
        .kpi-icon-wrapper-clean {
          width: 42px;
          height: 42px;
        }
        .uppercase-tracking {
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

        /* Border custom styling */
        .border-purple {
          border-left: 4px solid #8b5cf6 !important;
        }
        .bg-purple-subtle {
          background-color: rgba(139, 92, 246, 0.1) !important;
        }
        .text-purple {
          color: #8b5cf6 !important;
        }

        /* Breakdown Cards & Lists */
        .breakdown-card {
          border-radius: 12px;
          background: #ffffff;
        }
        .project-item {
          cursor: pointer;
        }
        .project-item:hover .fw-medium {
          color: #3b82f6 !important;
        }
        .status-item {
          cursor: pointer;
        }
        .status-item:hover .text-dark {
          color: #3b82f6 !important;
        }
        .priority-item {
          cursor: pointer;
        }
        .priority-item:hover .text-dark {
          color: #3b82f6 !important;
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
