'use client'

import { Row, Col, ProgressBar, Badge, Collapse, Card } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useState, useEffect } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AnalyticsCard from '@/components/ui/AnalyticsCard'
import SmoothCollapse from '@/components/ui/SmoothCollapse'

/**
 * RaisedRequisitionStats
 *
 * Stats dashboard for Raised Requisition, mirroring the style and interactive 
 * features of Requisition Analytics Summary.
 */
const RaisedRequisitionStats = ({ stats, show, onToggle, onClose, onStatusClick }) => {
  const [animate, setAnimate] = useState(false)

  // Trigger progress bar mounting animation
  useEffect(() => {
    if (show && stats) {
      setAnimate(false)
      const timer = setTimeout(() => {
        setAnimate(true)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      setAnimate(false)
    }
  }, [show, stats])

  if (!stats) return null

  const {
    total_count = 0,
    status_breakdown = {}
  } = stats

  const getStatusBadgeBg = (statusKey) => {
    switch (statusKey) {
      case 'PENDING':
        return 'warning'
      case 'RFQ':
        return 'info'
      case 'PO_CREATED':
        return 'primary'
      case 'CLOSED':
        return 'success'
      case 'REJECTED':
        return 'danger'
      default:
        return 'secondary'
    }
  }

  const getStatusLabel = (statusKey) => {
    switch (statusKey) {
      case 'PENDING':
        return 'Pending'
      case 'RFQ':
        return 'RFQ In Progress'
      case 'PO_CREATED':
        return 'PO Created'
      case 'CLOSED':
        return 'Closed'
      case 'REJECTED':
        return 'Rejected'
      default:
        return statusKey || 'Unknown'
    }
  }

  return (
    <SmoothCollapse in={show}>
      <Card className="mb-4 shadow-sm border">
        <Card.Header className="d-flex justify-content-between align-items-center py-2 px-3 bg-transparent border-bottom">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:chart-square-bold-duotone" className="text-primary fs-20" />
            <h5 className="mb-0 fs-15 fw-semibold text-body-emphasis">
              Requisition Analytics Summary
            </h5>
          </div>
          {(onClose || onToggle) && (
            <AppButton
              variant="link"
              size="sm"
              className="p-1 text-muted hover-danger text-decoration-none d-flex align-items-center"
              onClick={onClose || onToggle}
              title="Close Analytics"
            >
              <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
            </AppButton>
          )}
        </Card.Header>
        <Card.Body className="p-3">
        <Row className="g-3 mb-2">
          {/* Card 1: Total Raised Requisitions & Status Distribution */}
          <Col xs={12} md={6} lg={4}>
              <AnalyticsCard
                title="Total Raised"
                value={total_count}
                subtext="All initiated purchase requisitions"
                icon="solar:folder-open-bold-duotone"
                borderVariant="primary"
                iconBgClass="bg-primary-subtle text-primary"
                sectionTitle="Status Distribution"
                sectionIcon="solar:round-transfer-horizontal-broken"
                sectionBadgeText="Status Breakdown"
                sectionBadgeBg="primary"
              >
                {Object.entries(status_breakdown).length > 0 ? (
                  <div className="d-flex flex-column gap-3 pe-1">
                    {Object.entries(status_breakdown).map(([key, item]) => {
                      const sCount = item.count || 0
                      const pct = total_count > 0 ? Math.round((sCount / total_count) * 100) : 0
                      const badgeBg = getStatusBadgeBg(key)

                      return (
                        <div
                          key={key}
                          className="breakdown-item"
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
                          <div className="d-flex justify-content-between align-items-start mb-1 breakdown-item-header">
                            <div className="text-truncate flex-grow-1 min-w-0 me-2">
                              <span className="d-flex align-items-center gap-2 min-w-0">
                                <span className={`badge badge-soft-${badgeBg} border border-${badgeBg} border-opacity-25 px-2 py-0.5 text-uppercase fw-semibold flex-shrink-0`} style={{ minWidth: '58px', fontSize: '9px' }}>
                                  {item.label || key}
                                </span>
                                <span className="text-muted fs-10 flex-shrink-0 ms-1">({sCount})</span>
                              </span>
                            </div>
                            <div className="text-end flex-shrink-0">
                              <span className="fw-semibold text-body-emphasis fs-11 d-block text-nowrap">
                                {sCount} item{sCount !== 1 ? 's' : ''}
                              </span>
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <div className="flex-grow-1">
                              <ProgressBar
                                now={animate ? pct : 0}
                                className="progress-sm"
                                style={{ height: '5px' }}
                                variant={badgeBg}
                              />
                            </div>
                            <span className="text-muted fw-medium fs-10" style={{ minWidth: '24px', textAlign: 'right' }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-4 my-auto d-flex flex-column align-items-center justify-content-center h-100">
                    <IconifyIcon icon="solar:checklist-broken" className="fs-28 text-muted mb-1" />
                    <p className="text-muted small mb-0">No status data</p>
                  </div>
                )}
              </AnalyticsCard>
            </Col>
          </Row>
      </Card.Body>

      {/* ── Premium Styling ────────────────────────────────────────────── */}
      <style jsx global>{`
        /* Custom slow progress bar animation */
        .progress-bar {
          transition: width 1.5s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
        }

        /* Unified Stat Cards */
        .unified-stat-card {
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease,
            border-color 0.25s ease;
          border-radius: 12px;
          min-height: 380px;
          height: 380px;
          background: var(--bs-card-bg);
        }
        .unified-stat-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08) !important;
        }

        .border-primary-subtle {
          border-left: 4px solid var(--bs-primary) !important;
        }
        .border-success-subtle {
          border-left: 4px solid var(--bs-success) !important;
        }
        .border-purple-subtle {
          border-left: 4px solid #8b5cf6 !important;
          border-color: rgba(139, 92, 246, 0.2);
        }
        .border-danger-subtle {
          border-left: 4px solid var(--bs-danger) !important;
        }
        .border-warning-subtle {
          border-left: 4px solid var(--bs-warning) !important;
        }

        .kpi-icon-wrapper {
          width: 38px;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .uppercase-tracking {
          letter-spacing: 0.6px;
          font-size: 11px;
        }
        .flex-centered {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Divider inside cards */
        .card-divider {
          border-top: 1px dotted var(--bs-border-color);
          height: 0;
          width: 100%;
        }

        /* Scrollable Breakdown Containers */
        .breakdown-scroll-container {
          max-height: 200px;
          overflow-y: auto;
          overflow-x: hidden;
          padding-right: 2px;
        }

        /* Breakdown list items */
        .breakdown-item {
          padding: 6px 0;
          border-bottom: 1px solid var(--bs-border-color);
        }
        .breakdown-item:last-child {
          border-bottom: none;
        }
        .breakdown-item-header {
          transition: transform 0.2s ease-in-out;
        }
        .breakdown-item:hover .breakdown-item-header {
          transform: translateX(4px);
        }
        .breakdown-item:hover .item-name {
          color: var(--bs-primary) !important;
        }

        .transition-all {
          transition: all 0.2s ease-in-out;
        }
        .hover-primary:hover {
          color: var(--bs-primary) !important;
        }

        /* Custom Slim Scrollbar */
        .scrollbar-slim::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-slim::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-slim::-webkit-scrollbar-thumb {
          background: var(--bs-border-color);
          border-radius: 4px;
        }
        .scrollbar-slim::-webkit-scrollbar-thumb:hover {
          background: var(--bs-secondary-color);
        }

        /* Dark mode safety overrides for badges and text */
        html[data-bs-theme="dark"] .badge.bg-dark {
          color: #0f172a !important;
        }
      `}</style>
    </Card>
    </SmoothCollapse>
  )
}

export default RaisedRequisitionStats
