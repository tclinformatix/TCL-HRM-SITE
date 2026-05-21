'use client'

import { Row, Col, Button, Collapse } from 'react-bootstrap'
import { useState, useEffect } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import TotalRequisitionsCard from '@/app/(admin)/requisition-management/components/TotalRequisitionsCard'
import TotalValueCard from '@/app/(admin)/requisition-management/components/TotalValueCard'
import POFulfillmentCard from '@/app/(admin)/requisition-management/components/POFulfillmentCard'
import OverdueDeliveriesCard from '@/app/(admin)/requisition-management/components/OverdueDeliveriesCard'
import PriorityDistributionCard from '@/app/(admin)/requisition-management/components/PriorityDistributionCard'

/**
 * ApprovedRequisitionStats
 *
 * Requisition Statistics Dashboard Component.
 * Integrates premium, interactive statistics cards in a high-density,
 * completely responsive visual dashboard.
 */
const ApprovedRequisitionStats = ({ stats, isApprovedOnly = false, onProjectClick, onStatusClick, onPriorityClick, onRaisedForPOClick }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [animate, setAnimate] = useState(false)

  // Load user collapse preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('nexora_approved_requisitions_stats_open')
    if (saved !== null) {
      setIsOpen(saved === 'true')
    }
  }, [])

  // Trigger progress bar mounting animation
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
    project_breakdown = [],
    status_breakdown = {},
    priority_breakdown = {},
    po_stats = {},
    overdue_stats = {},
  } = stats

  // Backward compatibility check for overdue count format
  const resolvedOverdueStats = {
    count: overdue_stats?.count ?? stats.overdue_count ?? 0,
    total_amount: overdue_stats?.total_amount ?? 0,
    project_breakdown: overdue_stats?.project_breakdown ?? [],
  }

  return (
    <div className="mb-4">
      {/* ── Header Toggle ───────────────────────────────────────────────── */}
      <div className="d-flex justify-content-between align-items-center mb-2">
        {isOpen ? (
          <h5 className="mb-0 fs-16 fw-semibold text-dark d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:chart-square-bold-duotone" className="text-primary fs-20" />
            Requisition Analytics Summary
          </h5>
        ) : (
          <span />
        )}
        <Button
          variant="link"
          className="text-decoration-none text-muted p-0 d-flex align-items-center gap-1 hover-primary transition-all fs-13"
          onClick={handleToggle}
          aria-expanded={isOpen}>
          <IconifyIcon icon={isOpen ? 'solar:eye-closed-broken' : 'solar:eye-broken'} className="fs-16" />
          {isOpen ? 'Hide Analytics' : 'Show Analytics'}
        </Button>
      </div>

      {/* ── Collapsible Dashboard ───────────────────────────────────────── */}
      <Collapse in={isOpen}>
        <div>
          <Row className="g-3 mb-2">
            {/* Card 1: Total Requisitions & Project Breakdown */}
            <Col xs={12} md={6} lg={4} xl>
              <TotalRequisitionsCard
                totalCount={total_count}
                projectBreakdown={project_breakdown}
                totalAmount={total_amount}
                onProjectClick={onProjectClick}
                animate={animate}
                isApprovedOnly={isApprovedOnly}
              />
            </Col>

            {/* Card 2: Total Value & Status Breakdown (Omitted in Approved Requisitions view) */}
            {!isApprovedOnly && (
              <Col xs={12} md={6} lg={4} xl>
                <TotalValueCard
                  totalAmount={total_amount}
                  statusBreakdown={status_breakdown}
                  totalCount={total_count}
                  onStatusClick={onStatusClick}
                  animate={animate}
                  isApprovedOnly={isApprovedOnly}
                />
              </Col>
            )}

            {/* Card 3: PO Fulfillment & PO Breakdown (only for approved view) */}
            {isApprovedOnly && (
              <Col xs={12} md={6} lg={4} xl>
              <POFulfillmentCard poStats={po_stats} animate={animate} onRaisedForPOClick={onRaisedForPOClick} />
              </Col>
            )}

            {/* Card 4: Overdue Deliveries & Project Overdue Breakdown */}
            <Col xs={12} md={6} lg={4} xl>
              <OverdueDeliveriesCard overdueStats={resolvedOverdueStats} animate={animate} onProjectClick={onProjectClick} />
            </Col>

            {/* Card 5: Priority Scale Distribution */}
            <Col xs={12} md={6} lg={4} xl>
              <PriorityDistributionCard
                priorityBreakdown={priority_breakdown}
                totalCount={total_count}
                onPriorityClick={onPriorityClick}
                animate={animate}
              />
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

        /* Unified Stat Cards */
        .unified-stat-card {
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease,
            border-color 0.25s ease;
          border-radius: 12px;
          min-height: 380px;
          height: 380px;
          background: #ffffff;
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

        /* Border custom styling */
        .bg-purple-subtle {
          background-color: rgba(139, 92, 246, 0.1) !important;
        }
        .text-purple {
          color: #8b5cf6 !important;
        }

        /* Divider inside cards */
        .card-divider {
          border-top: 1px dotted #cbd5e1;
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
          border-bottom: 1px solid rgba(241, 245, 249, 0.8);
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
