'use client'

import { Card, CardBody, ProgressBar, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * TotalValueCard
 * 
 * Displays cumulative funds value KPI along with status breakdown list.
 * Equipped with bulletproof layout properties preventing textual overlap on large numbers.
 */
const TotalValueCard = ({
  totalAmount = 0,
  statusBreakdown = {},
  totalCount = 0,
  onStatusClick,
  animate = false,
  isApprovedOnly = false
}) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  return (
    <Card className="border shadow-sm h-100 unified-stat-card border-success-subtle">
      <CardBody className="p-3 d-flex flex-column">
        {/* KPI Header */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <p className="text-success-emphasis small mb-1 fw-bold uppercase-tracking text-uppercase">
              {isApprovedOnly ? 'Approved Value' : 'Total Value'}
            </p>
            <h3 className="mb-0 fw-bold text-success-emphasis fs-24">
              {formatVal(totalAmount)}
            </h3>
          </div>
          <div className="kpi-icon-wrapper bg-success-subtle text-success rounded-3 flex-centered shadow-sm">
            <IconifyIcon icon="solar:wad-of-money-bold-duotone" className="fs-22" />
          </div>
        </div>
        <div className="mb-2">
          <span className="text-muted small">
            {isApprovedOnly ? 'Cumulative approved funds' : 'Cumulative requested funds'}
          </span>
        </div>

        {/* Divider */}
        <div className="card-divider my-2"></div>

        {/* Section Header */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <small className="text-muted fw-semibold uppercase-tracking d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:round-transfer-horizontal-broken" className="text-success fs-14" />
            Status Distribution
          </small>
          <span className="badge bg-success rounded-pill fs-10 px-2 py-0.5">
            Status Breakdown
          </span>
        </div>

        {/* Scrollable Breakdown */}
        <div className="breakdown-scroll-container scrollbar-slim flex-grow-1">
          {Object.entries(statusBreakdown).length > 0 ? (
            <div className="d-flex flex-column gap-2 pe-1">
              {Object.entries(statusBreakdown).map(([key, item]) => {
                const sCount = item.count || 0
                const sAmount = parseFloat(item.total_amount || 0)
                const pct = totalCount > 0 ? Math.round((sCount / totalCount) * 100) : 0

                let badgeBg = 'secondary'
                if (key === 'APPROVED') badgeBg = 'success'
                else if (key === 'SUBMITTED') badgeBg = 'primary'
                else if (key === 'REJECTED') badgeBg = 'danger'
                else if (key === 'DRAFT') badgeBg = 'secondary'
                else if (key === 'RECEIVED' || key === 'RECIEVED') badgeBg = 'info'

                return (
                  <div
                    key={key}
                    className="breakdown-item hover-translate-x transition-all"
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
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      {/* Left Side: Status Badge, flex-grow, min-w-0 */}
                      <div className="text-truncate flex-grow-1 min-w-0 me-2">
                        <span className="d-flex align-items-center gap-1.5 min-w-0">
                          <Badge bg={badgeBg} className="px-1.5 py-0.5 text-uppercase fw-semibold flex-shrink-0" style={{ minWidth: '55px', fontSize: '9px' }}>
                            {item.label || key}
                          </Badge>
                          <span className="text-muted fs-10 flex-shrink-0">({sCount})</span>
                        </span>
                      </div>
                      {/* Right Side: Currency, no wrap, no shrink */}
                      <div className="text-end flex-shrink-0">
                        <span className="fw-semibold text-dark fs-11 d-block text-nowrap">
                          {formatVal(sAmount)}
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
            <div className="text-center py-4 my-auto">
              <IconifyIcon icon="solar:checklist-broken" className="fs-28 text-muted mb-1" />
              <p className="text-muted small mb-0">No status data</p>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

export default TotalValueCard
