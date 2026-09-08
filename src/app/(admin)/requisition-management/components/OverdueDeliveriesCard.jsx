'use client'

import { ProgressBar } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import AnalyticsCard from '@/components/ui/AnalyticsCard'

/**
 * OverdueDeliveriesCard
 * 
 * Requisition overdue delivery tracking card. Inherits core styling from global AnalyticsCard.
 */
const OverdueDeliveriesCard = ({ overdueStats = {}, animate = false, onProjectClick }) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`
  const count = overdueStats?.count || 0
  const totalAmount = parseFloat(overdueStats?.total_amount || 0)
  const projectBreakdown = overdueStats?.project_breakdown || []

  return (
    <AnalyticsCard
      title="Overdue Deliveries"
      value={count}
      subtext={count > 0 ? `Requires attention · ${formatVal(totalAmount)}` : 'All deliveries on track'}
      icon="solar:alarm-bold-duotone"
      borderVariant={count > 0 ? 'danger' : 'secondary'}
      iconBgClass={count > 0 ? 'bg-danger-subtle text-danger' : 'bg-secondary-subtle text-secondary'}
      sectionTitle="Overdue Project breakdown"
      sectionIcon="solar:shield-warning-broken"
      sectionBadgeText={`${projectBreakdown.length} Affected`}
      sectionBadgeBg={count > 0 ? 'danger' : 'secondary'}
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
                  {/* Left Side: project title, flex-grow, min-w-0 */}
                  <div className="text-truncate flex-grow-1 min-w-0 me-2">
                    <span className="fw-semibold text-body-emphasis d-block text-truncate fs-12 item-name">
                      {proj.project_name || 'Unnamed Project'}
                    </span>
                    <small className="text-muted fs-10 d-block text-truncate">
                      {proj.project_code} · {projCount} item{projCount !== 1 ? 's' : ''}
                    </small>
                  </div>
                  {/* Right Side: Currency, no wrap, no shrink */}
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
                      variant="danger"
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
          <IconifyIcon icon="solar:shield-check-bold-duotone" className="fs-28 text-success mb-1" />
          <p className="text-success small mb-0 fw-semibold">No overdue items</p>
        </div>
      )}
    </AnalyticsCard>
  )
}

export default OverdueDeliveriesCard
