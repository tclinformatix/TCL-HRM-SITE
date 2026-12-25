'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { PURCHASE_ORDER_CONFIG } from './config/module.config';
import { purchaseOrderApi } from './utils/purchaseOrderApi';
import { usePurchaseOrderTableConfig } from './hooks/usePurchaseOrderTableConfig';
import CreatePurchaseOrderModal from './components/CreatePurchaseOrderModal';

export default function PurchaseOrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const crud = useCrudList(PURCHASE_ORDER_CONFIG, purchaseOrderApi);
  const { columns } = usePurchaseOrderTableConfig();

  const [deepLinkCreate, setDeepLinkCreate] = useState(null);

  useEffect(() => {
    if (searchParams.get('create') !== 'true') return;
    const mode = searchParams.get('mode') || '';
    const sourceId = searchParams.get('source_id') || '';
    const sourceLabel = searchParams.get('source_label') || '';
    setDeepLinkCreate({ mode, sourceId, sourceLabel });

    const nextParams = new URLSearchParams(searchParams.toString());
    ['create', 'mode', 'source_id', 'source_label'].forEach((key) =>
      nextParams.delete(key)
    );
    const qs = nextParams.toString();
    router.replace(
      qs
        ? `/procurement-management/purchase-order?${qs}`
        : '/procurement-management/purchase-order'
    );
  }, [searchParams, router]);

  return (
    <CrudListPage
      config={PURCHASE_ORDER_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreatePurchaseOrderModal}
      createModalProps={{
        companies: crud.companies,
      }}
    >
      {deepLinkCreate && (
        <CreatePurchaseOrderModal
          show={Boolean(deepLinkCreate)}
          onHide={() => setDeepLinkCreate(null)}
          companies={crud.companies}
          initialCompanyId={crud.company}
          initialCreationType={deepLinkCreate.mode}
          initialRaisedForPoId={
            deepLinkCreate.mode === 'from_raised_po'
              ? deepLinkCreate.sourceId
              : ''
          }
          initialRaisedForPoLabel={
            deepLinkCreate.mode === 'from_raised_po'
              ? deepLinkCreate.sourceLabel
              : ''
          }
          initialRequisitionId={
            deepLinkCreate.mode === 'from_requisition'
              ? deepLinkCreate.sourceId
              : ''
          }
          initialRequisitionLabel={
            deepLinkCreate.mode === 'from_requisition'
              ? deepLinkCreate.sourceLabel
              : ''
          }
          onSuccess={(created) => {
            setDeepLinkCreate(null);
            crud.refetch();
            const newId = created?.id || created?.data?.id;
            const targetCompany =
              created?.company || created?.data?.company || crud.company;
            if (newId) {
              const qs = targetCompany ? `?company_id=${targetCompany}` : '';
              router.push(`/procurement-management/purchase-order/${newId}${qs}`);
            }
          }}
        />
      )}
    </CrudListPage>
  );
}
