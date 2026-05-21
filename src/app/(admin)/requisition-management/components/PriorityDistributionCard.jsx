'use client'

import { Card, CardBody, ProgressBar, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * PriorityDistributionCard
 * 
 * Renders priority tier count KPI along with visual distribution lists for 
 * LOW, MEDIUM, HIGH, and URGENT priority requisitions.
 * Features design structures preventing textual overlaps on large numbers.
 */
const PriorityDistributionCard = ({
  priorityBreakdown = {},
  totalCount = 0,
  onPriorityClick,
  animate = false
}) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  return (
    <Card className="border shadow-sm h-100 unified-stat-card border-warning-subtle">
      <CardBody className="p-3 d-flex flex-column">
        {/* KPI Header */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <p className="text-warning-emphasis small mb-1 fw-bold uppercase-tracking text-uppercase">
              Priority Scale
            </p>
            <h3 className="mb-0 fw-bold text-warning-emphasis fs-24">
              {Object.keys(priorityBreakdown).length} Tiers
            </h3>
          </div>
          <div className="kpi-icon-wrapper bg-warning-subtle text-warning rounded-3 flex-centered shadow-sm">
            <IconifyIcon icon="solar:shield-warning-bold-duotone" className="fs-22" />
          </div>
        </div>
        <div className="mb-2">
          <span className="text-muted small">
            Distribution of active requisitions
          </span>
        </div>

        {/* Divider */}
        <div className="card-divider my-2"></div>

        {/* Section Header */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <small className="text-muted fw-semibold uppercase-tracking d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-14" />
            Priority Distribution
          </small>
          <span className="badge bg-warning text-dark rounded-pill fs-10 px-2 py-0.5">
            Urgency Breakdown
          </span>
        </div>

        {/* Scrollable Breakdown */}
        <div className="breakdown-scroll-container scrollbar-slim flex-grow-1">
          {Object.entries(priorityBreakdown).length > 0 ? (
            <div className="d-flex flex-column gap-2 pe-1">
              {Object.entries(priorityBreakdown).map(([key, item]) => {
                const pCount = item.count || 0
                const pAmount = parseFloat(item.total_amount || 0)
                const pct = totalCount > 0 ? Math.round((pCount / totalCount) * 100) : 0

                let colorName = 'secondary'
                if (key === 'URGENT') colorName = 'dark'
                else if (key === 'HIGH') colorName = 'danger'
                else if (key === 'MEDIUM') colorName = 'warning'
                else if (key === 'LOW') colorName = 'info'

                return (
                  <div
                    key={key}
                    className="breakdown-item hover-translate-x transition-all"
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
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      {/* Left Side: Badge and count, flex-grow, min-w-0 */}
                      <div className="text-truncate flex-grow-1 min-w-0 me-2">
                        <span className="d-flex align-items-center gap-1.5 min-w-0">
                          <Badge bg={colorName} className="px-1.5 py-0.5 text-uppercase fw-semibold flex-shrink-0" style={{ minWidth: '55px', fontSize: '9px' }}>
                            {item.label || key}
                          </Badge>
                          <span className="text-muted fs-10 flex-shrink-0">({pCount})</span>
                        </span>
                      </div>
                      {/* Right Side: Currency, no wrap, no shrink */}
                      <div className="text-end flex-shrink-0">
                        <span className="fw-semibold text-dark fs-11 d-block text-nowrap">
                          {formatVal(pAmount)}
                        </span>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <div className="flex-grow-1">
                        <ProgressBar
                          now={animate ? pct : 0}
                          className="progress-sm"
                          style={{ height: '5px' }}
                          variant={colorName}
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
              <p className="text-muted small mb-0">No priority data</p>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

export default PriorityDistributionCard
