'use client'

import { Card, CardBody, CardHeader, Collapse } from 'react-bootstrap'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PurchaseOrderFinancialSummary from './PurchaseOrderFinancialSummary'
import PurchaseOrderFulfillmentCard from './PurchaseOrderFulfillmentCard'
import PurchaseOrderInsightsSection from './PurchaseOrderInsightsSection'

/**
 * Groups the PO's analytical sub-sections — financial totals, fulfillment progress,
 * budget variance and price intelligence — into one collapsible section. Open state
 * is owned by the parent page so the toggle link can live on the Overview card.
 */
const PurchaseOrderAnalyticsSection = ({ open, record, items = [], showFulfillment = true }) => {
  return (
    <Collapse in={open} mountOnEnter unmountOnExit>
      <div className="mt-3 w-100 d-flex flex-column gap-4">
        <PurchaseOrderFinancialSummary record={record} />
        {showFulfillment && items.length > 0 && <PurchaseOrderFulfillmentCard items={items} />}
        <PurchaseOrderInsightsSection record={record} items={items} />
      </div>
    </Collapse>
  )
}

export default PurchaseOrderAnalyticsSection
