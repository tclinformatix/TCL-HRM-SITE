'use client';

import { useSearchParams } from 'next/navigation';
import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel';
import StockTransferMovementPanel from '@/components/views/StockTransferMovementPanel';
import { purchaseOrderApi } from '../utils/purchaseOrderApi';
import PurchaseOrderAccountingPanel from './PurchaseOrderAccountingPanel';
import PurchaseOrderEmployeeSettlementPanel from './PurchaseOrderEmployeeSettlementPanel';
import PurchaseOrderFulfillmentCard from './PurchaseOrderFulfillmentCard';
import PurchaseOrderInsightsSection from './PurchaseOrderInsightsSection';

function useResolvedCompanyId(record) {
  const searchParams = useSearchParams();
  return (
    searchParams.get('company_id') || record?.company_id || record?.company || ''
  );
}

export function PoAccountingTab({ record }) {
  const companyId = useResolvedCompanyId(record);
  if (!record?.id) return null;
  return <PurchaseOrderAccountingPanel poId={record.id} companyId={companyId} />;
}

export function PoBudgetInsightsTab({ record }) {
  if (!record?.id) return null;
  return (
    <PurchaseOrderInsightsSection
      record={record}
      items={record.line_items || []}
    />
  );
}

export function PoFulfillmentTab({ record }) {
  return <PurchaseOrderFulfillmentCard items={record?.line_items || []} />;
}

export function PoSettlementTab({ record }) {
  const companyId = useResolvedCompanyId(record);
  if (!record?.id) return null;
  return (
    <PurchaseOrderEmployeeSettlementPanel
      poId={record.id}
      companyId={companyId}
      refreshToken={record?.last_updated_at}
    />
  );
}

export function PoConsumptionTab({ record }) {
  const companyId = useResolvedCompanyId(record);
  if (!record?.id) return null;
  return (
    <div className="d-flex flex-column gap-3">
      <MaterialIssueConsumptionPanel
        fetchFn={purchaseOrderApi.getMaterialIssues}
        recordId={record.id}
        companyId={companyId}
        title="Material Issues (Consumption)"
        emptyText="No material received against this PO has been issued yet."
      />
      <StockTransferMovementPanel
        fetchFn={purchaseOrderApi.getStockTransfers}
        recordId={record.id}
        companyId={companyId}
        title="Stock Transfers (Movement)"
        emptyText="No material received against this PO has been transferred to another warehouse yet."
      />
    </div>
  );
}
