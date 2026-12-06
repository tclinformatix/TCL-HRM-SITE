'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { uomConversionApi } from '../utils/uomConversionApi';
import { UOM_CONVERSION_CONFIG } from '../config/module.config';
import { UOM_CONVERSION_DETAIL_CONFIG } from '../config/detail.config';
import CreateUomConversionModal from '../modals/CreateUomConversionModal';

function UomConversionDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...UOM_CONVERSION_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/inventory-management/uom-conversion?company=${encodeURIComponent(company)}`
        : '/inventory-management/uom-conversion',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={UOM_CONVERSION_CONFIG}
      detailConfig={detailConfig}
      api={uomConversionApi}
      recordId={id}
      actions={actions}
      EditModal={CreateUomConversionModal}
    />
  );
}

export default function UomConversionDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="UOM Conversion Details"
          message="Loading UOM conversion details…"
        />
      }
    >
      <UomConversionDetailContent />
    </Suspense>
  );
}
