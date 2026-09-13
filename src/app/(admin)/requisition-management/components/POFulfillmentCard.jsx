'use client'

import { ProgressBar, Badge } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'
import AnalyticsCard from '@/components/ui/AnalyticsCard'

/**
 * POFulfillmentCard
 * 
 * Requisition Purchase Order fulfillment rate stats card. Inherits core styling from global AnalyticsCard.
 */
const POFulfillmentCard = ({ poStats = {}, animate = false, onRaisedForPOClick }) => {
  const formatVal = (val) => `৳${formatAmount(val || 0)}`

  const raisedCount = poStats?.raised_for_po?.count || 0
  const notRaisedCount = poStats?.not_raised_for_po?.count || 0
  const totalPOCount = raisedCount + notRaisedCount
  const poRate = totalPOCount > 0 ? Math.round((raisedCount / totalPOCount) * 100) : 0
  const raisedAmount = parseFloat(poStats?.raised_for_po?.total_amount || 0)
  const notRaisedAmount = parseFloat(poStats?.not_raised_for_po?.total_amount || 0)

  return (
    <AnalyticsCard
      title="PO Fulfillment"
      value={`${poRate}%`}
      subtext={`${raisedCount} of ${totalPOCount} raised for PO`}
      icon="solar:cart-large-bold-duotone"
      borderVariant="purple"
      iconBgClass="bg-purple-subtle text-purple"
      sectionTitle="PO Fulfillment Breakdown"
      sectionIcon="solar:cart-large-bold-duotone"
      sectionBadgeText={`${formatVal(raisedAmount)} Total`}
      sectionBadgeBg="purple"
    >
      <div className="d-flex flex-column gap-3 justify-content-center h-100">
        {/* PO Raised */}
        <div
          className="breakdown-item border-0 p-0"
          onClick={() => onRaisedForPOClick?.('true')}
          role={onRaisedForPOClick ? 'button' : undefined}
          tabIndex={onRaisedForPOClick ? 0 : undefined}
          style={{ cursor: onRaisedForPOClick ? 'pointer' : 'default' }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onRaisedForPOClick?.('true') }}
        >
          <div className="d-flex justify-content-between align-items-start mb-1 breakdown-item-header">
            {/* Left Side: status, flex-grow, min-w-0 */}
            <div className="text-truncate flex-grow-1 min-w-0 me-2">
              <span className="d-flex align-items-center gap-2 min-w-0">
                <span className="badge badge-soft-success border border-success border-opacity-25 px-2 py-0.5 text-uppercase fw-semibold flex-shrink-0" style={{ minWidth: '70px', fontSize: '9px' }}>
                  PO Raised
                </span>
                <span className="text-muted fs-10 flex-shrink-0 ms-1">({raisedCount} reqs)</span>
              </span>
            </div>
            {/* Right Side: Currency, no wrap, no shrink */}
            <div className="text-end flex-shrink-0">
              <span className="fw-semibold text-body-emphasis fs-11 d-block text-nowrap font-monospace">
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
        <div
          className="breakdown-item border-0 p-0"
          onClick={() => onRaisedForPOClick?.('false')}
          role={onRaisedForPOClick ? 'button' : undefined}
          tabIndex={onRaisedForPOClick ? 0 : undefined}
          style={{ cursor: onRaisedForPOClick ? 'pointer' : 'default' }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onRaisedForPOClick?.('false') }}
        >
          <div className="d-flex justify-content-between align-items-start mb-1 breakdown-item-header">
            {/* Left Side: status, flex-grow, min-w-0 */}
            <div className="text-truncate flex-grow-1 min-w-0 me-2">
              <span className="d-flex align-items-center gap-2 min-w-0">
                <span className="badge badge-soft-warning border border-warning border-opacity-25 px-2 py-0.5 text-uppercase fw-semibold flex-shrink-0" style={{ minWidth: '70px', fontSize: '9px' }}>
                  Pending PO
                </span>
                <span className="text-muted fs-10 flex-shrink-0 ms-1">({notRaisedCount} reqs)</span>
              </span>
            </div>
            {/* Right Side: Currency, no wrap, no shrink */}
            <div className="text-end flex-shrink-0">
              <span className="fw-semibold text-body-emphasis fs-11 d-block text-nowrap font-monospace">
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
    </AnalyticsCard>
  )
}

export default POFulfillmentCard
