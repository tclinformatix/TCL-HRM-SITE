'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { uomApi } from '../utils/uomApi';
import { UOM_CONFIG } from '../config/module.config';
import { UOM_DETAIL_CONFIG } from '../config/detail.config';
import CreateUomModal from '../modals/CreateUomModal';

function UomDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...UOM_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/inventory-management/unit-of-measurement?company=${encodeURIComponent(company)}`
        : '/inventory-management/unit-of-measurement',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={UOM_CONFIG}
      detailConfig={detailConfig}
      api={uomApi}
      recordId={id}
      actions={actions}
      EditModal={CreateUomModal}
    />
  );
}

export default function UomDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="UOM Details"
          message="Loading UOM details…"
        />
      }
    >
      <UomDetailContent />
    </Suspense>
  );
}
