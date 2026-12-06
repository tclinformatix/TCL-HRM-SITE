'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetFuelLogApi } from '../utils/assetFuelLogApi';
import { ASSET_FUEL_LOG_CONFIG } from '../config/module.config';
import { ASSET_FUEL_LOG_DETAIL_CONFIG } from '../config/detail.config';
import AssetFuelLogModal from '../modals/AssetFuelLogModal';

function AssetFuelLogDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_FUEL_LOG_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-fuel-log?${qs}`
        : '/asset-management/asset-fuel-log',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      { key: 'edit' },
      { key: 'delete', visibleWhen: (r) => r?.can_delete === true },
      { key: 'history' },
    ],
    []
  );

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetFuelLogModal {...props} companyId={urlCompany} />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_FUEL_LOG_CONFIG}
      detailConfig={detailConfig}
      api={assetFuelLogApi}
      recordId={id}
      actions={actions}
      EditModal={BoundEditModal}
    />
  );
}

export default function AssetFuelLogDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Fuel Log Details"
          message="Loading fuel log..."
        />
      }
    >
      <AssetFuelLogDetailContent />
    </Suspense>
  );
}
