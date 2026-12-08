'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { assetFuelLogApi } from '../utils/assetFuelLogApi';
import { ASSET_FUEL_LOG_CONFIG } from '../config/module.config';
import { ASSET_FUEL_LOG_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_FUEL_LOG_FORM_CONFIG } from '../config/form.config';

export default function AssetFuelLogDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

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

  return (
    <CrudDetailsPage
      config={ASSET_FUEL_LOG_CONFIG}
      detailConfig={detailConfig}
      api={assetFuelLogApi}
      recordId={id}
      actions={actions}
      formConfig={ASSET_FUEL_LOG_FORM_CONFIG}
    />
  );
}
