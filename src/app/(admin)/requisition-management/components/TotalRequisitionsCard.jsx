'use client'

import { ProgressBar } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import AnalyticsCard from '@/components/ui/AnalyticsCard'

/**
 * TotalRequisitionsCard
 * 
 * Requisition count statistics card. Inherits core styling from global AnalyticsCard.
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
    <AnalyticsCard
      title="Total Requisitions"
      value={totalCount}
      subtext={isApprovedOnly ? 'Active approved requisitions' : 'All matching requisitions'}
      icon="solar:bill-list-bold-duotone"
      borderVariant="primary"
      iconBgClass="bg-primary-subtle text-primary"
      sectionTitle="Project Allocation"
      sectionIcon="solar:folder-with-files-broken"
      sectionBadgeText={`${projectBreakdown.length} Projects`}
      sectionBadgeBg="primary"
    >
      {projectBreakdown.length > 0 ? (
        <div className="d-flex flex-column gap-2 pe-1">
          {projectBreakdown.map((proj) => {
            const projCount = proj.count || 0
            const projAmount = parseFloat(proj.total_amount || 0)
            const pct = totalAmount > 0 ? Math.round((projAmount / totalAmount) * 100) : 0

            return (
              <div
                key={proj.project_code}
                className="breakdown-item"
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
                <div className="d-flex justify-content-between align-items-start mb-1 breakdown-item-header">
                  {/* Left Side: Name and Details, flex-grow with truncate support */}
                  <div className="text-truncate flex-grow-1 min-w-0 me-2">
                    <span className="fw-semibold text-body-emphasis d-block text-truncate fs-12 item-name">
                      {proj.project_name || 'Unnamed Project'}
                    </span>
                    <small className="text-muted fs-10 d-block text-truncate">
                      {proj.project_code} · {projCount} req{projCount !== 1 ? 's' : ''}
                    </small>
                  </div>
                  {/* Right Side: Currency amount, strictly no wrap or shrink */}
                  <div className="text-end flex-shrink-0">
                    <span className="fw-semibold text-body-emphasis fs-11 d-block text-nowrap font-monospace">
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
        <div className="text-center py-4 my-auto d-flex flex-column align-items-center justify-content-center h-100">
          <IconifyIcon icon="solar:folder-empty-broken" className="fs-28 text-muted mb-1" />
          <p className="text-muted small mb-0">No project allocations</p>
        </div>
      )}
    </AnalyticsCard>
  )
}

export default TotalRequisitionsCard
