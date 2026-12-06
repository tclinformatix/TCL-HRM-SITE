'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetMaintenancePlanApi } from '../utils/assetMaintenancePlanApi';
import { ASSET_MAINTENANCE_PLAN_CONFIG } from '../config/module.config';
import { ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG } from '../config/detail.config';
import AssetMaintenancePlanModal from '../modals/AssetMaintenancePlanModal';

function AssetMaintenancePlanDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-maintenance-plan?${qs}`
        : '/asset-management/asset-maintenance-plan',
    };
  }, [searchParams]);

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetMaintenancePlanModal {...props} companyId={urlCompany} />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_MAINTENANCE_PLAN_CONFIG}
      detailConfig={detailConfig}
      api={assetMaintenancePlanApi}
      recordId={id}
      EditModal={BoundEditModal}
    />
  );
}

export default function AssetMaintenancePlanDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Maintenance Plan Details"
          message="Loading maintenance plan..."
        />
      }
    >
      <AssetMaintenancePlanDetailContent />
    </Suspense>
  );
}
