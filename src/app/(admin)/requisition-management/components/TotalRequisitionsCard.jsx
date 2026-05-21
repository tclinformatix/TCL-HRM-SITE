'use client'

import { Card, CardBody, ProgressBar } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * TotalRequisitionsCard
 * 
 * Renders the total requisition count KPI along with its scrollable 
 * project allocation breakdown list. Equipped with robust flex spacing
 * to avoid design breakage on ultra-large values.
 */
const TotalRequisitionsCard = ({
  totalCount = 0,
  projectBreakdown = [],
  totalAmount = 0,
  onProjectClick,
  animate = false,
  isApprovedOnly = false
}) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  return (
    <Card className="border shadow-sm h-100 unified-stat-card border-primary-subtle">
      <CardBody className="p-3 d-flex flex-column">
        {/* KPI Header */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <p className="text-primary-emphasis small mb-1 fw-bold uppercase-tracking text-uppercase">
              Total Requisitions
            </p>
            <h3 className="mb-0 fw-bold text-primary-emphasis fs-24">
              {totalCount}
            </h3>
          </div>
          <div className="kpi-icon-wrapper bg-primary-subtle text-primary rounded-3 flex-centered shadow-sm">
            <IconifyIcon icon="solar:bill-list-bold-duotone" className="fs-22" />
          </div>
        </div>
        <div className="mb-2">
          <span className="text-muted small">
            {isApprovedOnly ? 'Active approved requisitions' : 'All matching requisitions'}
          </span>
        </div>

        {/* Divider */}
        <div className="card-divider my-2"></div>

        {/* Section Header */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <small className="text-muted fw-semibold uppercase-tracking d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-14" />
            Project Allocation
          </small>
          <span className="badge bg-primary rounded-pill fs-10 px-2 py-0.5">
            {projectBreakdown.length} Projects
          </span>
        </div>

        {/* Scrollable Breakdown */}
        <div className="breakdown-scroll-container scrollbar-slim flex-grow-1">
          {projectBreakdown.length > 0 ? (
            <div className="d-flex flex-column gap-2 pe-1">
              {projectBreakdown.map((proj) => {
                const projCount = proj.count || 0
                const projAmount = parseFloat(proj.total_amount || 0)
                const pct = totalAmount > 0 ? Math.round((projAmount / totalAmount) * 100) : 0

                return (
                  <div
                    key={proj.project_code}
                    className="breakdown-item hover-translate-x transition-all"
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
                      {/* Left Side: Name and Details, flex-grow with truncate support */}
                      <div className="text-truncate flex-grow-1 min-w-0 me-2">
                        <span className="fw-semibold text-dark d-block text-truncate fs-12 item-name">
                          {proj.project_name || 'Unnamed Project'}
                        </span>
                        <small className="text-muted fs-10 d-block text-truncate">
                          {proj.project_code} · {projCount} req{projCount !== 1 ? 's' : ''}
                        </small>
                      </div>
                      {/* Right Side: Currency amount, strictly no wrap or shrink */}
                      <div className="text-end flex-shrink-0">
                        <span className="fw-semibold text-dark fs-11 d-block text-nowrap">
                          {formatVal(projAmount)}
                        </span>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <div className="flex-grow-1">
                        <ProgressBar
                          now={animate ? pct : 0}
                          className="progress-sm"
                          style={{ height: '5px' }}
                          variant="primary"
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
            <div className="text-center py-4 my-auto">
              <IconifyIcon icon="solar:folder-empty-broken" className="fs-28 text-muted mb-1" />
              <p className="text-muted small mb-0">No project allocations</p>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

export default TotalRequisitionsCard
