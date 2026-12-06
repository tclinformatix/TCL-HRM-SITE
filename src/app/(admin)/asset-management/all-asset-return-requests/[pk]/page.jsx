'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi';
import { ALL_ASSET_RETURN_REQUESTS_CONFIG } from '../config/module.config';
import { ALL_ASSET_RETURN_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';

function AllAssetReturnRequestDetailContent() {
  const { pk } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ALL_ASSET_RETURN_REQUESTS_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/all-asset-return-requests?${qs}`
        : '/asset-management/all-asset-return-requests',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={ALL_ASSET_RETURN_REQUESTS_CONFIG}
      detailConfig={detailConfig}
      api={assetReturnRequestApi}
      recordId={pk}
      actions={actions}
    />
  );
}

export default function AllAssetReturnRequestDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Return Request Details"
          message="Loading return request details..."
        />
      }
    >
      <AllAssetReturnRequestDetailContent />
    </Suspense>
  );
}
