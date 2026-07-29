'use client'

import { Collapse } from 'react-bootstrap'

import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import PurchaseOrderAccountingPanel from './PurchaseOrderAccountingPanel'
import PurchaseOrderFinancialSummary from './PurchaseOrderFinancialSummary'
import PurchaseOrderFulfillmentCard from './PurchaseOrderFulfillmentCard'
import PurchaseOrderInsightsSection from './PurchaseOrderInsightsSection'
import StockTransferMovementPanel from '@/components/views/StockTransferMovementPanel'

/**
 * Groups the PO's analytical sub-sections — financial totals, fulfillment progress,
 * budget variance and price intelligence — into one collapsible section. Open state
 * is owned by the parent page so the toggle link can live on the Overview card.
 */
const PurchaseOrderAnalyticsSection = ({
  open,
  record,
  items = [],
  poId,
  companyId,
  showFulfillment = true,
  showOperationalPanels = true,
}) => {
  return (
    <Collapse in={open} mountOnEnter unmountOnExit>
      <div className="mt-3 w-100 d-flex flex-column gap-2">
        <PurchaseOrderFinancialSummary record={record} />
        {showFulfillment && items.length > 0 && <PurchaseOrderFulfillmentCard items={items} />}
        <PurchaseOrderInsightsSection record={record} items={items} />
        {showOperationalPanels && (
          <>
            <PurchaseOrderAccountingPanel poId={poId} companyId={companyId} />
            <MaterialIssueConsumptionPanel
              fetchFn={purchaseOrderApi.getMaterialIssues}
              recordId={poId}
              companyId={companyId}
              title="Material Issues (Consumption)"
              emptyText="No material received against this PO has been issued yet."
            />
            <StockTransferMovementPanel
              fetchFn={purchaseOrderApi.getStockTransfers}
              recordId={poId}
              companyId={companyId}
              title="Stock Transfers (Movement)"
              emptyText="No material received against this PO has been transferred to another warehouse yet."
            />
          </>
        )}
      </div>
    </Collapse>
  )
}

export default PurchaseOrderAnalyticsSection
