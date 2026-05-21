'use client'

import { Card, CardBody, ProgressBar, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * POFulfillmentCard
 * 
 * Renders the overall PO fulfillment rate percentage and handles 
 * visual representation of raised vs pending PO stats.
 * Features design structures preventing textual overlaps on large numbers.
 */
const POFulfillmentCard = ({ poStats = {}, animate = false }) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  const raisedCount = poStats?.raised_for_po?.count || 0
  const notRaisedCount = poStats?.not_raised_for_po?.count || 0
  const totalPOCount = raisedCount + notRaisedCount
  const poRate = totalPOCount > 0 ? Math.round((raisedCount / totalPOCount) * 100) : 0
  const raisedAmount = parseFloat(poStats?.raised_for_po?.total_amount || 0)
  const notRaisedAmount = parseFloat(poStats?.not_raised_for_po?.total_amount || 0)

  return (
    <Card className="border shadow-sm h-100 unified-stat-card border-purple-subtle">
      <CardBody className="p-3 d-flex flex-column">
        {/* KPI Header */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <p className="text-purple small mb-1 fw-bold uppercase-tracking text-uppercase">
              PO Fulfillment
            </p>
            <h3 className="mb-0 fw-bold text-purple fs-24">
              {poRate}%
            </h3>
          </div>
          <div className="kpi-icon-wrapper bg-purple-subtle text-purple rounded-3 flex-centered shadow-sm">
            <IconifyIcon icon="solar:cart-large-bold-duotone" className="fs-22" />
          </div>
        </div>
        <div className="mb-2">
          <span className="text-muted small">
            {raisedCount} of {totalPOCount} raised for PO
          </span>
        </div>

        {/* Divider */}
        <div className="card-divider my-2"></div>

        {/* Section Header */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <small className="text-muted fw-semibold uppercase-tracking d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:cart-large-bold-duotone" className="text-purple fs-14" />
            PO Fulfillment Breakdown
          </small>
          <span className="badge bg-purple rounded-pill fs-10 px-2 py-0.5">
            {formatVal(raisedAmount)} Total
          </span>
        </div>

        {/* Scrollable Breakdown */}
        <div className="breakdown-scroll-container scrollbar-slim flex-grow-1 d-flex flex-column gap-3 justify-content-center">
          {/* PO Raised */}
          <div className="breakdown-item border-0 p-0">
            <div className="d-flex justify-content-between align-items-start mb-1">
              {/* Left Side: status, flex-grow, min-w-0 */}
              <div className="text-truncate flex-grow-1 min-w-0 me-2">
                <span className="d-flex align-items-center gap-1.5 min-w-0">
                  <Badge bg="success" className="px-1.5 py-0.5 text-uppercase fw-semibold flex-shrink-0" style={{ minWidth: '70px', fontSize: '9px' }}>
                    PO Raised
                  </Badge>
                  <span className="text-muted fs-10 flex-shrink-0">({raisedCount} reqs)</span>
                </span>
              </div>
              {/* Right Side: Currency, no wrap, no shrink */}
              <div className="text-end flex-shrink-0">
                <span className="fw-semibold text-dark fs-11 d-block text-nowrap">
                  {formatVal(raisedAmount)}
                </span>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2">
              <div className="flex-grow-1">
                <ProgressBar
                  now={animate ? poRate : 0}
                  className="progress-sm"
                  style={{ height: '5px' }}
                  variant="success"
                />
              </div>
              <span className="text-muted fw-medium fs-10" style={{ minWidth: '24px', textAlign: 'right' }}>
                {poRate}%
              </span>
            </div>
          </div>

          {/* Pending PO */}
          <div className="breakdown-item border-0 p-0">
            <div className="d-flex justify-content-between align-items-start mb-1">
              {/* Left Side: status, flex-grow, min-w-0 */}
              <div className="text-truncate flex-grow-1 min-w-0 me-2">
                <span className="d-flex align-items-center gap-1.5 min-w-0">
                  <Badge bg="warning" className="px-1.5 py-0.5 text-uppercase fw-semibold flex-shrink-0" style={{ minWidth: '70px', fontSize: '9px' }}>
                    Pending PO
                  </Badge>
                  <span className="text-muted fs-10 flex-shrink-0">({notRaisedCount} reqs)</span>
                </span>
              </div>
              {/* Right Side: Currency, no wrap, no shrink */}
              <div className="text-end flex-shrink-0">
                <span className="fw-semibold text-dark fs-11 d-block text-nowrap">
                  {formatVal(notRaisedAmount)}
                </span>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2">
              <div className="flex-grow-1">
                <ProgressBar
                  now={animate ? (100 - poRate) : 0}
                  className="progress-sm"
                  style={{ height: '5px' }}
                  variant="warning"
                />
              </div>
              <span className="text-muted fw-medium fs-10" style={{ minWidth: '24px', textAlign: 'right' }}>
                {100 - poRate}%
              </span>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

export default POFulfillmentCard
