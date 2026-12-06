'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetRequestApi } from './utils/assetRequestApi';
import { MY_ASSET_REQUESTS_CONFIG } from './config/module.config';
import { useMyAssetRequestTableConfig } from './hooks/useMyAssetRequestTableConfig';
import AssetRequestModal from './modals/AssetRequestModal';

function MyAssetRequestsContent() {
  const crud = useCrudList(MY_ASSET_REQUESTS_CONFIG, assetRequestApi);
  const { columns } = useMyAssetRequestTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => String(row?.status || '').toUpperCase() === 'DRAFT',
      },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudListPage
      config={MY_ASSET_REQUESTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetRequestModal}
      createLabel="New Request"
      titleIcon="solar:document-add-broken"
      tableTitle="My Asset Requests"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Your Asset Requests.',
      }}
    />
  );
}

export default function MyAssetRequestsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="My Asset Requests"
          message="Loading your asset requests..."
        />
      }
    >
      <MyAssetRequestsContent />
    </Suspense>
  );
}
