'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { assetMaintenancePlanApi } from '../utils/assetMaintenancePlanApi';
import { ASSET_MAINTENANCE_PLAN_CONFIG } from '../config/module.config';
import { ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_MAINTENANCE_PLAN_FORM_CONFIG } from '../config/form.config';

export default function AssetMaintenancePlanDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-maintenance-plan?${qs}`
        : '/asset-management/asset-maintenance-plan',
    };
  }, [searchParams]);

  return (
    <CrudDetailsPage
      config={ASSET_MAINTENANCE_PLAN_CONFIG}
      detailConfig={detailConfig}
      api={assetMaintenancePlanApi}
      recordId={id}
      formConfig={ASSET_MAINTENANCE_PLAN_FORM_CONFIG}
    />
  );
}
