'use client'

import { Card, CardBody, ProgressBar } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * OverdueDeliveriesCard
 * 
 * Shows overdue count and total overdue monetary values, complete with
 * a scrollable list of projects containing overdue items.
 * Equipped with responsive flex spacing protecting numerical layouts from breaking.
 */
const OverdueDeliveriesCard = ({ overdueStats = {}, animate = false, onProjectClick }) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`
  const count = overdueStats?.count || 0
  const totalAmount = parseFloat(overdueStats?.total_amount || 0)
  const projectBreakdown = overdueStats?.project_breakdown || []

  return (
    <Card className={`border shadow-sm h-100 unified-stat-card ${count > 0 ? 'border-danger-subtle' : 'border-light'}`}>
      <CardBody className="p-3 d-flex flex-column">
        {/* KPI Header */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <p className={`small mb-1 fw-bold uppercase-tracking text-uppercase ${count > 0 ? 'text-danger-emphasis' : 'text-secondary-emphasis'}`}>
              Overdue Deliveries
            </p>
            <h3 className={`mb-0 fw-bold fs-24 ${count > 0 ? 'text-danger-emphasis' : 'text-secondary-emphasis'}`}>
              {count}
            </h3>
          </div>
          <div className={`kpi-icon-wrapper rounded-3 flex-centered shadow-sm ${count > 0 ? 'bg-danger-subtle text-danger' : 'bg-light text-secondary border'}`}>
            <IconifyIcon icon="solar:alarm-bold-duotone" className="fs-22" />
          </div>
        </div>
        <div className="mb-2">
          <span className="text-muted small">
            {count > 0 ? `Requires attention · ${formatVal(totalAmount)}` : 'All deliveries on track'}
          </span>
        </div>

        {/* Divider */}
        <div className="card-divider my-2"></div>

        {/* Section Header */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <small className="text-muted fw-semibold uppercase-tracking d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:shield-warning-broken" className={`${count > 0 ? 'text-danger' : 'text-secondary'} fs-14`} />
            Overdue Project breakdown
          </small>
          <span className={`badge ${count > 0 ? 'bg-danger' : 'bg-secondary'} rounded-pill fs-10 px-2 py-0.5`}>
            {projectBreakdown.length} Affected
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
                      {/* Left Side: project title, flex-grow, min-w-0 */}
                      <div className="text-truncate flex-grow-1 min-w-0 me-2">
                        <span className="fw-semibold text-dark d-block text-truncate fs-12 item-name">
                          {proj.project_name || 'Unnamed Project'}
                        </span>
                        <small className="text-muted fs-10 d-block text-truncate">
                          {proj.project_code} · {projCount} item{projCount !== 1 ? 's' : ''}
                        </small>
                      </div>
                      {/* Right Side: Currency, no wrap, no shrink */}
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
            <div className="text-center py-4 my-auto">
              <IconifyIcon icon="solar:shield-check-bold-duotone" className="fs-28 text-success mb-1" />
              <p className="text-success small mb-0 fw-semibold">No overdue items</p>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

export default OverdueDeliveriesCard
