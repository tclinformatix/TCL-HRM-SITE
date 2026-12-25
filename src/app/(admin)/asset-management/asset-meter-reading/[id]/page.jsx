'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { assetMeterReadingApi } from '../utils/assetMeterReadingApi';
import { ASSET_METER_READING_CONFIG } from '../config/module.config';
import { ASSET_METER_READING_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_METER_READING_FORM_CONFIG } from '../config/form.config';

export default function AssetMeterReadingDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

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

  return (
    <CrudDetailsPage
      config={ASSET_METER_READING_CONFIG}
      detailConfig={detailConfig}
      api={assetMeterReadingApi}
      recordId={id}
      actions={actions}
      formConfig={ASSET_METER_READING_FORM_CONFIG}
    />
  );
}
