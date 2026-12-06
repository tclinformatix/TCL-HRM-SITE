'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetMeterReadingApi } from '../utils/assetMeterReadingApi';
import { ASSET_METER_READING_CONFIG } from '../config/module.config';
import { ASSET_METER_READING_DETAIL_CONFIG } from '../config/detail.config';
import AssetMeterReadingModal from '../modals/AssetMeterReadingModal';

function AssetMeterReadingDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_METER_READING_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-meter-reading?${qs}`
        : '/asset-management/asset-meter-reading',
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
      <AssetMeterReadingModal {...props} companyId={urlCompany} />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_METER_READING_CONFIG}
      detailConfig={detailConfig}
      api={assetMeterReadingApi}
      recordId={id}
      actions={actions}
      EditModal={BoundEditModal}
    />
  );
}

export default function AssetMeterReadingDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Meter Reading Details"
          message="Loading meter reading..."
        />
      }
    >
      <AssetMeterReadingDetailContent />
    </Suspense>
  );
}
