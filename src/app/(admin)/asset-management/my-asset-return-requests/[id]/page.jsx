'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi';
import { MY_ASSET_RETURN_REQUESTS_CONFIG } from '../config/module.config';
import { MY_ASSET_RETURN_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import AssetReturnRequestModal from '../modals/AssetReturnRequestModal';

export default function MyAssetReturnRequestDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...MY_ASSET_RETURN_REQUESTS_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/my-asset-return-requests?${qs}`
        : '/asset-management/my-asset-return-requests',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      { key: 'edit', visibleWhen: (record) => record?.can_edit === true },
      {
        key: 'delete',
        visibleWhen: (record) => String(record?.status || '').toUpperCase() === 'PENDING',
      },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={MY_ASSET_RETURN_REQUESTS_CONFIG}
      detailConfig={detailConfig}
      api={assetReturnRequestApi}
      recordId={id}
      actions={actions}
      EditModal={AssetReturnRequestModal}
    />
  );
}
