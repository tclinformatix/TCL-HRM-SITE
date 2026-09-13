'use client'

import { ProgressBar, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import AnalyticsCard from '@/components/ui/AnalyticsCard'

/**
 * PriorityDistributionCard
 * 
 * Requisition priority level distribution stats card. Inherits core styling from global AnalyticsCard.
 */
const PriorityDistributionCard = ({
  priorityBreakdown = {},
  totalCount = 0,
  onPriorityClick,
  animate = false
}) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  return (
    <AnalyticsCard
      title="Priority Scale"
      value={`${Object.keys(priorityBreakdown).length} Tiers`}
      subtext="Distribution of active requisitions"
      icon="solar:shield-warning-bold-duotone"
      borderVariant="warning"
      iconBgClass="bg-warning-subtle text-warning"
      sectionTitle="Priority Distribution"
      sectionIcon="solar:shield-warning-broken"
      sectionBadgeText="Urgency Breakdown"
      sectionBadgeBg="warning"
    >
      {Object.entries(priorityBreakdown).length > 0 ? (
        <div className="d-flex flex-column gap-2 pe-1">
          {Object.entries(priorityBreakdown).map(([key, item]) => {
            const pCount = item.count || 0
            const pAmount = parseFloat(item.total_amount || 0)
            const pct = totalCount > 0 ? Math.round((pCount / totalCount) * 100) : 0

            let colorName = 'secondary'
            if (key === 'URGENT') colorName = 'danger'
            else if (key === 'HIGH') colorName = 'danger'
            else if (key === 'MEDIUM') colorName = 'warning'
            else if (key === 'LOW') colorName = 'info'

            return (
              <div
                key={key}
                className="breakdown-item"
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
                <div className="d-flex justify-content-between align-items-start mb-1 breakdown-item-header">
                  {/* Left Side: Badge and count, flex-grow, min-w-0 */}
                  <div className="text-truncate flex-grow-1 min-w-0 me-2">
                    <span className="d-flex align-items-center gap-2 min-w-0">
                      <span className={`badge badge-soft-${colorName} border border-${colorName} border-opacity-25 px-2 py-0.5 text-uppercase fw-semibold flex-shrink-0`} style={{ minWidth: '58px', fontSize: '9px' }}>
                        {item.label || key}
                      </span>
                      <span className="text-muted fs-10 flex-shrink-0 ms-1">({pCount})</span>
                    </span>
                  </div>
                  {/* Right Side: Currency, no wrap, no shrink */}
                  <div className="text-end flex-shrink-0">
                    <span className="fw-semibold text-body-emphasis fs-11 d-block text-nowrap font-monospace">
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
        <div className="text-center py-4 my-auto d-flex flex-column align-items-center justify-content-center h-100">
          <IconifyIcon icon="solar:checklist-broken" className="fs-28 text-muted mb-1" />
          <p className="text-muted small mb-0">No priority data</p>
        </div>
      )}
    </AnalyticsCard>
  )
}

export default PriorityDistributionCard
