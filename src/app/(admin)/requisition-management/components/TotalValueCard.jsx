'use client'

import { ProgressBar, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import AnalyticsCard from '@/components/ui/AnalyticsCard'

/**
 * TotalValueCard
 * 
 * Requisition funds summary statistics card. Inherits core styling from global AnalyticsCard.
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
    <AnalyticsCard
      title={isApprovedOnly ? 'Approved Value' : 'Total Value'}
      value={formatVal(totalAmount)}
      subtext={isApprovedOnly ? 'Cumulative approved funds' : 'Cumulative requested funds'}
      icon="solar:wad-of-money-bold-duotone"
      borderVariant="success"
      iconBgClass="bg-success-subtle text-success"
      sectionTitle="Status Distribution"
      sectionIcon="solar:round-transfer-horizontal-broken"
      sectionBadgeText="Status Breakdown"
      sectionBadgeBg="success"
    >
      {Object.entries(statusBreakdown).length > 0 ? (
        <div className="d-flex flex-column gap-3 pe-1">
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
                  {/* Left Side: Status Badge, flex-grow, min-w-0 */}
                  <div className="text-truncate flex-grow-1 min-w-0 me-2">
                    <span className="d-flex align-items-center gap-2 min-w-0">
                      <span className={`badge badge-soft-${badgeBg} border border-${badgeBg} border-opacity-25 px-2 py-0.5 text-uppercase fw-semibold flex-shrink-0`} style={{ minWidth: '58px', fontSize: '9px' }}>
                        {item.label || key}
                      </span>
                      <span className="text-muted fs-10 flex-shrink-0 ms-1">({sCount})</span>
                    </span>
                  </div>
                  {/* Right Side: Currency, no wrap, no shrink */}
                  <div className="text-end flex-shrink-0">
                    <span className="fw-semibold text-body-emphasis fs-11 d-block text-nowrap font-monospace">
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
        <div className="text-center py-4 my-auto d-flex flex-column align-items-center justify-content-center h-100">
          <IconifyIcon icon="solar:checklist-broken" className="fs-28 text-muted mb-1" />
          <p className="text-muted small mb-0">No status data</p>
        </div>
      )}
    </AnalyticsCard>
  )
}

export default TotalValueCard
